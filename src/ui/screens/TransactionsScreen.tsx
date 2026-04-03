import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { Account, Transaction } from "@domain/index";
import { useAppContext } from "@ui/app/AppProvider";
import "./TransactionsScreen.css";

type EntryMode = "expense" | "income" | "transfer" | "adjustment";

export function TransactionsScreen() {
  const [searchParams] = useSearchParams();
  const accountId = searchParams.get("accountId");
  const { loading, model, useCases, refresh } = useAppContext();

  const [entryMode, setEntryMode] = useState<EntryMode>("expense");
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accountId ?? "");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [amountMinor, setAmountMinor] = useState("0");
  const [fromAccountId, setFromAccountId] = useState<string>("");
  const [toAccountId, setToAccountId] = useState<string>("");
  const [toAmountMinor, setToAmountMinor] = useState("0");
  const [adjustmentMode, setAdjustmentMode] = useState<"delta" | "absolute">("delta");
  const [absoluteBalanceMinor, setAbsoluteBalanceMinor] = useState("0");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string>();
  const [rateHint, setRateHint] = useState<string>();

  const defaultAccount = useMemo(() => model.accounts.find((account) => account.isDefault) ?? model.accounts[0], [model.accounts]);
  const effectiveAccountId = selectedAccountId || accountId || defaultAccount?.id || "";
  const selectedAccount = model.accounts.find((account) => account.id === effectiveAccountId);

  const categoriesForMode = useMemo(
    () =>
      model.categories.filter((category) => {
        if (entryMode === "expense") return category.kind === "expense" || category.kind === "universal";
        if (entryMode === "income") return category.kind === "income" || category.kind === "universal";
        return false;
      }),
    [entryMode, model.categories]
  );

  const saveQuickEntry = async () => {
    if (!useCases || !selectedAccount) return;

    const parsedAmount = Number.parseInt(amountMinor, 10) || 0;
    try {
      if (entryMode === "expense") {
        await useCases.recordExpense({
          accountId: selectedAccount.id,
          amountMinor: parsedAmount,
          categoryId: selectedCategoryId || undefined,
          comment: note || undefined
        });
      } else if (entryMode === "income") {
        await useCases.recordIncome({
          accountId: selectedAccount.id,
          amountMinor: parsedAmount,
          categoryId: selectedCategoryId || undefined,
          comment: note || undefined
        });
      } else if (entryMode === "transfer") {
        const transferFromId = fromAccountId || selectedAccount.id;
        const transferToId = toAccountId || model.accounts.find((account) => account.id !== transferFromId)?.id || "";
        if (!transferToId) {
          throw new Error("Choose source and destination accounts.");
        }
        const fromAccount = model.accounts.find((account) => account.id === transferFromId);
        const toAccount = model.accounts.find((account) => account.id === transferToId);
        if (!fromAccount || !toAccount) {
          throw new Error("Transfer accounts are invalid.");
        }
        const derivedRate = await useCases.getDerivedRate(fromAccount.currencyCode, toAccount.currencyCode);
        const parsedToAmount = Number.parseInt(toAmountMinor, 10);
        const computedIncoming =
          Number.isInteger(parsedToAmount) && parsedToAmount > 0
            ? parsedToAmount
            : derivedRate
              ? Math.round(parsedAmount * derivedRate)
              : parsedAmount;
        await useCases.recordTransfer({
          fromAccountId: transferFromId,
          toAccountId: transferToId,
          fromAmountMinor: parsedAmount,
          toAmountMinor: computedIncoming,
          comment: note || undefined
        });
      } else {
        const absolute = Number.parseInt(absoluteBalanceMinor, 10) || 0;
        const deltaMinor = adjustmentMode === "delta" ? parsedAmount : absolute - selectedAccount.currentBalanceMinor;
        const resultingBalanceMinor = adjustmentMode === "delta" ? selectedAccount.currentBalanceMinor + deltaMinor : absolute;
        await useCases.recordAdjustment({
          accountId: selectedAccount.id,
          deltaMinor,
          resultingBalanceMinor,
          comment: note || undefined
        });
      }

      await refresh();
      setAmountMinor("0");
      setToAmountMinor("0");
      setAbsoluteBalanceMinor("0");
      setNote("");
      setMessage("Saved.");
    } catch (submitError) {
      setMessage(submitError instanceof Error ? submitError.message : "Failed to save transaction.");
    }
  };

  const updateRateHint = async (nextFromAccountId: string, nextToAccountId: string) => {
    if (!useCases) return;
    const fromAccount = model.accounts.find((account) => account.id === nextFromAccountId);
    const toAccount = model.accounts.find((account) => account.id === nextToAccountId);
    if (!fromAccount || !toAccount) {
      setRateHint(undefined);
      return;
    }
    const rate = await useCases.getDerivedRate(fromAccount.currencyCode, toAccount.currencyCode);
    if (!rate) {
      setRateHint("No saved rate for this pair.");
      return;
    }
    const baseToFrom = model.exchangeRates.find(
      (item) => item.fromCurrencyCode === (model.settings?.baseCurrencyCode ?? "RUB") && item.toCurrencyCode === fromAccount.currencyCode
    );
    const baseToTo = model.exchangeRates.find(
      (item) => item.fromCurrencyCode === (model.settings?.baseCurrencyCode ?? "RUB") && item.toCurrencyCode === toAccount.currencyCode
    );
    const stale = (baseToFrom?.isStale ?? false) || (baseToTo?.isStale ?? false);
    setRateHint(`Rate: 1 ${fromAccount.currencyCode} = ${rate.toFixed(6)} ${toAccount.currencyCode}${stale ? " (stale)" : ""}`);
  };

  if (loading) {
    return (
      <section>
        <h1>Transactions</h1>
        <p>Loading...</p>
      </section>
    );
  }

  return (
    <section className="transactions-screen">
      <h1>Transactions</h1>
      <p>{selectedAccount ? `Fast entry for ${selectedAccount.name}` : "Create an account first."}</p>

      {selectedAccount ? (
        <div className="tx-form">
          <div className="tx-mode-tabs">
            {(["expense", "income", "transfer", "adjustment"] as EntryMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={mode === entryMode ? "tab-btn active" : "tab-btn"}
                onClick={() => setEntryMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>

          <label>
            Account
            <select value={effectiveAccountId} onChange={(event) => setSelectedAccountId(event.target.value)}>
              {model.accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.currencyCode})
                </option>
              ))}
            </select>
          </label>

          {(entryMode === "expense" || entryMode === "income") && categoriesForMode.length > 0 ? (
            <label>
              Category
              <select value={selectedCategoryId} onChange={(event) => setSelectedCategoryId(event.target.value)}>
                <option value="">Uncategorized</option>
                {categoriesForMode.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {entryMode === "transfer" ? (
            <>
              <label>
                From account
                <select value={fromAccountId || effectiveAccountId} onChange={(event) => setFromAccountId(event.target.value)}>
                  {model.accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                To account
                <select value={toAccountId} onChange={(event) => setToAccountId(event.target.value)}>
                  <option value="">Choose destination</option>
                  {model.accounts
                    .filter((account) => account.id !== (fromAccountId || effectiveAccountId))
                    .map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                className="tab-btn"
                onClick={() => void updateRateHint(fromAccountId || effectiveAccountId, toAccountId)}
              >
                Show conversion rate
              </button>
              {rateHint ? <p className="hint">{rateHint}</p> : null}
            </>
          ) : null}

          {entryMode === "adjustment" ? (
            <label>
              Adjustment mode
              <select value={adjustmentMode} onChange={(event) => setAdjustmentMode(event.target.value as "delta" | "absolute")}>
                <option value="delta">Delta</option>
                <option value="absolute">Set absolute balance</option>
              </select>
            </label>
          ) : null}

          <label>
            {entryMode === "adjustment" && adjustmentMode === "delta" ? "Delta (minor units)" : "Amount (minor units)"}
            <input inputMode="numeric" value={amountMinor} onChange={(event) => setAmountMinor(event.target.value)} />
          </label>

          {entryMode === "transfer" ? (
            <label>
              Incoming amount (minor units)
              <input inputMode="numeric" value={toAmountMinor} onChange={(event) => setToAmountMinor(event.target.value)} />
            </label>
          ) : null}

          {entryMode === "adjustment" && adjustmentMode === "absolute" ? (
            <label>
              New absolute balance (minor units)
              <input
                inputMode="numeric"
                value={absoluteBalanceMinor}
                onChange={(event) => setAbsoluteBalanceMinor(event.target.value)}
              />
            </label>
          ) : null}

          <label>
            Note (optional)
            <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Comment" />
          </label>

          <div className="tx-submit-row">
            <button type="button" className="save-btn" onClick={() => void saveQuickEntry()}>
              Save
            </button>
            {message ? <span className="hint">{message}</span> : null}
          </div>
        </div>
      ) : null}

      <h2>Recent</h2>
      {model.transactions.length === 0 ? <p>No transactions yet.</p> : null}
      <ul className="tx-list">
        {model.transactions.slice(0, 25).map((transaction) => (
          <li key={transaction.id} className="tx-item">
            <span className="tx-type">{transaction.type}</span>
            <span className="tx-time">{new Date(transaction.occurredAt).toLocaleString()}</span>
            <span className="tx-amount">{renderTransactionAmount(transaction, model.accounts)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function renderTransactionAmount(transaction: Transaction, accounts: Account[]) {
  if (transaction.type === "expense") {
    return `-${formatMinor(transaction.accountCurrencyAmountMinor, transaction.accountCurrencyCode)}`;
  }
  if (transaction.type === "income") {
    return `+${formatMinor(transaction.accountCurrencyAmountMinor, transaction.accountCurrencyCode)}`;
  }
  if (transaction.type === "transfer") {
    return `${formatMinor(transaction.fromAmountMinor, transaction.fromCurrencyCode)} -> ${formatMinor(
      transaction.toAmountMinor,
      transaction.toCurrencyCode
    )}`;
  }
  const account = accounts.find((item) => item.id === transaction.accountId);
  return `${transaction.deltaMinor >= 0 ? "+" : ""}${formatMinor(transaction.deltaMinor, account?.currencyCode ?? "USD")}`;
}

function formatMinor(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valueMinor / 100);
}

