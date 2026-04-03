import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAppContext } from "@ui/app/AppProvider";
import { AppIcon, getIconPalette } from "@ui/components/AppIcon";
import type { Transaction } from "@domain/index";
import { getTransactionBalanceEffects } from "@domain/index";
import "./AccountDetailsScreen.css";

type MonthNav = -1 | 1;

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date: Date, diff: number) {
  return new Date(date.getFullYear(), date.getMonth() + diff, 1);
}

function formatMinor(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valueMinor / 100);
}

function parseBaseAmountToMinor(input: string): number {
  const t = input.trim();
  if (t === "" || t === ".") return 0;
  const [intRaw, fracRaw = ""] = t.split(".");
  const intDigits = intRaw.replace(/\D/g, "") || "0";
  const fracDigits = (fracRaw.replace(/\D/g, "") + "00").slice(0, 2);
  const whole = Number.parseInt(intDigits, 10);
  const frac = Number.parseInt(fracDigits, 10);
  return whole * 100 + frac;
}

function splitIconAndColor(iconValue: string) {
  const [icon, color] = iconValue.split("|");
  return { icon: icon || "other", color: color || "blue" };
}

function isInMonth(occurredAtIso: string, month: Date) {
  const d = new Date(occurredAtIso);
  return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear();
}

function formatDayShort(d: Date) {
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
}

function formatTimeShort(d: Date) {
  return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function AccountDetailsScreen() {
  const { accountId } = useParams();
  const navigate = useNavigate();
  const { loading, model, useCases, refresh } = useAppContext();
  const [viewedMonth, setViewedMonth] = useState(() => startOfMonth(new Date()));

  const [showAdjust, setShowAdjust] = useState(false);
  const [isAdjustClosing, setIsAdjustClosing] = useState(false);
  const closeAdjustTimerRef = useRef<number>();
  const [adjustSign, setAdjustSign] = useState<1 | -1>(1);
  const [amountBase, setAmountBase] = useState("0");
  const [note, setNote] = useState("");

  if (loading) return <p>Loading...</p>;

  const account = model.accounts.find((item) => item.id === accountId);
  if (!account) {
    return (
      <section>
        <h1>Account not found</h1>
      </section>
    );
  }

  const accountTransactionsAll = useMemo(() => {
    return model.transactions
      .filter((transaction) => {
        if ("accountId" in transaction) {
          return transaction.accountId === account.id;
        }
        if ("fromAccountId" in transaction && "toAccountId" in transaction) {
          return transaction.fromAccountId === account.id || transaction.toAccountId === account.id;
        }
        return false;
      })
      .slice()
      .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  }, [model.transactions, account.id]);

  const goalMinor = useMemo(() => parseBaseAmountToMinor(account.goal ?? ""), [account.goal]);
  const goalProgress = useMemo(() => {
    if (!goalMinor || goalMinor <= 0) return undefined;
    const percent = (account.currentBalanceMinor / goalMinor) * 100;
    const clamped = Math.max(0, Math.min(100, percent));
    return {
      percent: clamped,
      currentLabel: formatMinor(account.currentBalanceMinor, account.currencyCode),
      goalLabel: formatMinor(goalMinor, account.currencyCode)
    };
  }, [account.currentBalanceMinor, account.currencyCode, goalMinor]);

  const monthBalanceSeries = useMemo(() => {
    const monthStart = new Date(viewedMonth.getFullYear(), viewedMonth.getMonth(), 1, 0, 0, 0, 0);
    const monthEnd = new Date(viewedMonth.getFullYear(), viewedMonth.getMonth() + 1, 0, 23, 59, 59, 999);
    const startMs = monthStart.getTime();
    const endMs = monthEnd.getTime();
    const daysInMonth = monthEnd.getDate();

    // Baseline = current balance, reversed by all effects from monthStart to now.
    let deltaAfterStart = 0;
    const dayDeltaMinor = new Map<number, number>();

    for (const tx of accountTransactionsAll) {
      const tMs = new Date(tx.occurredAt).getTime();
      const effects = getTransactionBalanceEffects(tx as Transaction);
      const effectForAccount = effects.find((e) => e.accountId === account.id)?.deltaMinor ?? 0;
      if (!effectForAccount) continue;

      if (tMs >= startMs) {
        deltaAfterStart += effectForAccount;
      }

      if (tMs >= startMs && tMs <= endMs) {
        const day = new Date(tx.occurredAt).getDate();
        dayDeltaMinor.set(day, (dayDeltaMinor.get(day) ?? 0) + effectForAccount);
      }
    }

    const baselineMinor = account.currentBalanceMinor - deltaAfterStart;

    const points: { day: number; balanceMinor: number }[] = [];
    let running = baselineMinor;
    for (let day = 1; day <= daysInMonth; day += 1) {
      running += dayDeltaMinor.get(day) ?? 0;
      points.push({ day, balanceMinor: running });
    }

    const values = points.map((p) => p.balanceMinor);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { points, min, max };
  }, [account.currentBalanceMinor, account.id, accountTransactionsAll, viewedMonth]);

  const saveAdjustment = async () => {
    if (!useCases) return;
    const deltaMinor = adjustSign * parseBaseAmountToMinor(amountBase);
    if (!deltaMinor) return;
    const resultingBalanceMinor = account.currentBalanceMinor + deltaMinor;
    await useCases.recordAdjustment({
      accountId: account.id,
      deltaMinor,
      resultingBalanceMinor,
      comment: note.trim() || undefined
    });
    await refresh();
    closeAdjust();
  };

  const openAdjust = (sign: 1 | -1) => {
    setAdjustSign(sign);
    setAmountBase("0");
    setNote("");
    setIsAdjustClosing(false);
    setShowAdjust(true);
  };

  const closeAdjust = () => {
    if (!showAdjust || isAdjustClosing) return;
    setIsAdjustClosing(true);
    closeAdjustTimerRef.current = window.setTimeout(() => {
      setShowAdjust(false);
      setIsAdjustClosing(false);
      setAmountBase("0");
      setNote("");
      closeAdjustTimerRef.current = undefined;
    }, 180);
  };

  const keypadAddDigit = (d: string) => {
    setAmountBase((prev) => {
      if (prev === "0") return d;
      return `${prev}${d}`;
    });
  };

  const keypadAddDot = () => {
    setAmountBase((prev) => {
      if (prev.includes(".")) return prev;
      return prev === "" ? "0." : `${prev}.`;
    });
  };

  const keypadBackspace = () => {
    setAmountBase((prev) => {
      if (prev.length <= 1) return "0";
      const next = prev.slice(0, -1);
      return next === "" ? "0" : next;
    });
  };

  const monthLabel = new Intl.DateTimeFormat("ru-RU", { month: "long" })
    .format(viewedMonth)
    .toUpperCase();

  const days = monthBalanceSeries.points.length;
  const graphW = 320;
  const graphH = 120;
  const padTop = 10;
  const padBottom = 18;
  const padX = 12;
  const range = monthBalanceSeries.max - monthBalanceSeries.min || 1;
  const polyPoints = monthBalanceSeries.points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, days - 1)) * (graphW - padX * 2);
    const y = padTop + (1 - (p.balanceMinor - monthBalanceSeries.min) / range) * (graphH - padTop - padBottom);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const recentTx = accountTransactionsAll.slice(0, 12);
  const { icon: headerIconName, color: headerColorToken } = splitIconAndColor(account.icon);
  const headerIconPalette = getIconPalette(headerColorToken);

  const onDeleteThisAccount = async () => {
    if (!useCases) return;
    if (!window.confirm("Delete this account and all transactions that involve it? This cannot be undone.")) return;
    try {
      await useCases.deleteAccount(account.id);
      await refresh();
      navigate("/accounts");
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to delete account.");
    }
  };

  return (
    <section className="account-details-screen">
      <div className="account-details-back-row">
        <Link to="/accounts" className="account-back-link">
          ← Back
        </Link>
      </div>
      <header className="account-details-header">
        <div className="account-details-heading">
          <span
            className="account-details-icon-wrap"
            style={{ background: headerIconPalette.bg, color: headerIconPalette.fg }}
            aria-hidden
          >
            <AppIcon name={headerIconName} size={24} />
          </span>
          <div className="account-details-title">
            <h1 className="account-name">{account.name}</h1>
            <p className="account-balance-normal">{formatMinor(account.currentBalanceMinor, account.currencyCode)}</p>
            {goalProgress ? (
              <div className="account-goal-progress-inline">
                <p className="account-goal-amounts">
                  {goalProgress.currentLabel} / {goalProgress.goalLabel}
                </p>
                <div
                  className="account-goal-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(goalProgress.percent)}
                >
                  <div className="account-goal-bar" style={{ width: `${goalProgress.percent.toFixed(0)}%` }} />
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="account-details-actions">
          <button type="button" className="tx-adjust-btn" onClick={() => openAdjust(1)}>
            +
          </button>
          <button type="button" className="tx-adjust-btn" onClick={() => openAdjust(-1)}>
            -
          </button>
        </div>
      </header>

      <div className="account-details-danger-zone">
        <button type="button" className="account-delete-details-btn" onClick={() => void onDeleteThisAccount()}>
          Delete account
        </button>
      </div>

      <section className="account-details-graph-section">
        <div className="month-nav-inline">
          <button type="button" className="month-nav-btn small" onClick={() => setViewedMonth((p) => shiftMonth(p, -1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7l7 7" />
            </svg>
          </button>
          <p className="month-nav-label">
            {monthLabel} {viewedMonth.getFullYear()}
          </p>
          <button type="button" className="month-nav-btn small" onClick={() => setViewedMonth((p) => shiftMonth(p, 1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7l-7 7" />
            </svg>
          </button>
        </div>

        <div className="balance-graph">
          <svg width="100%" viewBox={`0 0 ${graphW} ${graphH}`} aria-hidden="true">
            <polyline points={polyPoints.join(" ")} fill="none" stroke="rgba(56,189,248,0.9)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
      </section>

      <section className="account-details-tx-section">
        <h2 className="account-details-tx-title">Transactions</h2>
        {recentTx.length === 0 ? (
          <p className="muted">No transactions for this account yet.</p>
        ) : (
          <ul className="tx-pretty-list">
            {recentTx.map((tx) => (
              <li key={tx.id} className="tx-pretty-item">
                <div className="tx-left">
                  {tx.type === "expense" || tx.type === "income" ? (
                    (() => {
                      const { icon, color } = splitIconAndColor(tx.categoryDisplayIconSnapshot);
                      const palette = getIconPalette(color);
                      return (
                        <span className="tx-icon" style={{ background: palette.bg, color: palette.fg }}>
                          <AppIcon name={icon} size={20} />
                        </span>
                      );
                    })()
                  ) : (
                    <span className="tx-icon" style={{ background: "rgba(148,163,184,0.18)", color: "#a3a3a3" }}>
                      <AppIcon name="tag" size={20} />
                    </span>
                  )}
                </div>
                <div className="tx-middle">
                  <div className="tx-title">
                    {tx.type === "expense" ? tx.categoryDisplayNameSnapshot : null}
                    {tx.type === "income" ? tx.categoryDisplayNameSnapshot : null}
                    {tx.type === "transfer" ? "Transfer" : null}
                    {tx.type === "adjustment" ? "Adjustment" : null}
                  </div>
                  <div className="tx-subtitle">
                    {formatDayShort(new Date(tx.occurredAt))} · {formatTimeShort(new Date(tx.occurredAt))}
                  </div>
                  {tx.comment ? <div className="tx-comment">{tx.comment}</div> : null}
                </div>
                <div className="tx-right">
                  {(() => {
                    if (tx.type === "expense") {
                      return <div className="tx-amount tx-amount-expense">-{formatMinor(tx.accountCurrencyAmountMinor, tx.accountCurrencyCode)}</div>;
                    }
                    if (tx.type === "income") {
                      return <div className="tx-amount tx-amount-income">+{formatMinor(tx.accountCurrencyAmountMinor, tx.accountCurrencyCode)}</div>;
                    }
                    if (tx.type === "transfer") {
                      const incoming = tx.toAccountId === account.id;
                      const amountMinor = incoming ? tx.toAmountMinor : tx.fromAmountMinor;
                      const code = incoming ? tx.toCurrencyCode : tx.fromCurrencyCode;
                      const sign = incoming ? "+" : "-";
                      return <div className={`tx-amount ${incoming ? "tx-amount-income" : "tx-amount-expense"}`}>{sign}{formatMinor(amountMinor, code)}</div>;
                    }
                    const sign = tx.deltaMinor >= 0 ? "+" : "-";
                    return <div className={`tx-amount ${tx.deltaMinor >= 0 ? "tx-amount-income" : "tx-amount-expense"}`}>{sign}{formatMinor(Math.abs(tx.deltaMinor), account.currencyCode)}</div>;
                  })()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showAdjust ? (
        <div className={`adjust-overlay ${isAdjustClosing ? "is-closing" : ""}`} onClick={closeAdjust} role="dialog" aria-modal="true">
          <div className={`adjust-sheet ${isAdjustClosing ? "is-closing" : ""}`} onClick={(e) => e.stopPropagation()}>
            <div className="adjust-header">
              <h2 className="adjust-title">Balance adjust</h2>
            </div>
            <div className="adjust-sign-row">
              <button type="button" className={`adjust-sign ${adjustSign === 1 ? "active" : ""}`} onClick={() => setAdjustSign(1)}>
                + Add
              </button>
              <button type="button" className={`adjust-sign ${adjustSign === -1 ? "active" : ""}`} onClick={() => setAdjustSign(-1)}>
                - Subtract
              </button>
            </div>

            <div className="adjust-amount-display">
              {adjustSign === 1 ? "+" : "-"}
              {amountBase}
            </div>

            <div className="adjust-keypad">
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("7")}>7</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("8")}>8</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("9")}>9</button>
              <button type="button" className="adj-key" onClick={keypadBackspace}>⌫</button>

              <button type="button" className="adj-key" onClick={() => keypadAddDigit("4")}>4</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("5")}>5</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("6")}>6</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDot()}>.</button>

              <button type="button" className="adj-key" onClick={() => keypadAddDigit("1")}>1</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("2")}>2</button>
              <button type="button" className="adj-key" onClick={() => keypadAddDigit("3")}>3</button>
              <button type="button" className="adj-key adj-ok" onClick={() => void saveAdjustment()}>
                OK
              </button>

              <button type="button" className="adj-key" onClick={() => keypadAddDigit("0")}>0</button>
            </div>

            <label className="adjust-note">
              <span className="adjust-note-label">Comment (optional)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Notes..." />
            </label>
          </div>
        </div>
      ) : null}
    </section>
  );
}

