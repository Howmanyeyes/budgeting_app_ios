import type { PersistenceGateway } from "@infra/persistence";
import type { ExchangeRateProvider } from "@infra/network";
import { buildTransactionsXlsxFile } from "@infra/export";
import {
  DomainError,
  applyTransactionToAccounts,
  createCurrencyCode,
  reverseTransactionFromAccounts,
  type Account,
  type Category,
  type Settings,
  type Transaction
} from "@domain/index";
import type {
  CategoryUpsertInput,
  CreateAccountInput,
  EditTransactionInput,
  RecordAdjustmentInput,
  RecordExpenseInput,
  RecordIncomeInput,
  RecordTransferInput,
  UpdateAccountInput,
  UpdateSettingsInput
} from "./commands";

function nowIso() {
  return new Date().toISOString();
}

function generateId() {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) {
    return c.randomUUID();
  }
  const random = Math.random().toString(36).slice(2, 10);
  return `id-${Date.now()}-${random}`;
}

export class AppUseCases {
  constructor(
    private readonly gateway: PersistenceGateway,
    private readonly exchangeRateProvider?: ExchangeRateProvider
  ) {}

  async createAccount(input: CreateAccountInput): Promise<Account> {
    const timestamp = nowIso();
    const account: Account = {
      id: generateId(),
      name: input.name,
      icon: input.icon,
      currencyCode: input.currencyCode,
      goal: input.goal,
      currentBalanceMinor: input.initialBalanceMinor,
      isDefault: Boolean(input.isDefault),
      createdAt: timestamp,
      updatedAt: timestamp
    };
    await this.gateway.runInTransaction(async () => {
      await this.gateway.accounts.save(account);
      if (account.isDefault) {
        await this.gateway.accounts.setDefaultAccount(account.id);
      }
    });
    return account;
  }

  async updateAccount(input: UpdateAccountInput): Promise<Account> {
    const existing = await this.gateway.accounts.getById(input.id);
    if (!existing) {
      throw new DomainError("Account not found.");
    }
    const updated: Account = {
      ...existing,
      ...input,
      updatedAt: nowIso()
    };
    await this.gateway.accounts.save(updated);
    return updated;
  }

  /**
   * Deletes all transactions that touch this account (reversing balances), reassigns default if needed, then removes the account.
   */
  async deleteAccount(accountId: string): Promise<void> {
    const allAccounts = await this.gateway.accounts.listAll();
    if (allAccounts.length <= 1) {
      throw new DomainError("Cannot delete the only account.");
    }
    const account = await this.gateway.accounts.getById(accountId);
    if (!account) {
      throw new DomainError("Account not found.");
    }
    const txs = await this.gateway.transactions.listAll();
    const touching = txs.filter((tx) => transactionTouchesAccount(tx, accountId));
    for (const tx of touching) {
      await this.deleteTransaction(tx.id);
    }
    if (account.isDefault) {
      const remaining = (await this.gateway.accounts.listAll()).filter((a) => a.id !== accountId);
      if (remaining.length > 0) {
        await this.gateway.accounts.setDefaultAccount(remaining[0]!.id);
      }
    }
    await this.gateway.accounts.delete(accountId);
  }

  async setDefaultAccount(accountId: string): Promise<void> {
    await this.gateway.accounts.setDefaultAccount(accountId);
  }

  async recordExpense(input: RecordExpenseInput): Promise<Transaction> {
    const account = await this.requireAccount(input.accountId);
    const category = input.categoryId ? await this.gateway.categories.getById(input.categoryId) : undefined;
    const transaction: Transaction = {
      id: generateId(),
      type: "expense",
      accountId: account.id,
      accountCurrencyAmountMinor: input.amountMinor,
      accountCurrencyCode: account.currencyCode,
      conversionMode: "not_needed",
      categoryId: category?.id,
      categoryDisplayNameSnapshot: category?.name ?? "Uncategorized",
      categoryDisplayIconSnapshot: category?.icon ?? "other",
      occurredAt: input.occurredAt ?? nowIso(),
      comment: input.comment,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    await this.persistTransactionWithBalanceApply(transaction);
    return transaction;
  }

  async recordIncome(input: RecordIncomeInput): Promise<Transaction> {
    const account = await this.requireAccount(input.accountId);
    const category = input.categoryId ? await this.gateway.categories.getById(input.categoryId) : undefined;
    const transaction: Transaction = {
      id: generateId(),
      type: "income",
      accountId: account.id,
      accountCurrencyAmountMinor: input.amountMinor,
      accountCurrencyCode: account.currencyCode,
      conversionMode: "not_needed",
      categoryId: category?.id,
      categoryDisplayNameSnapshot: category?.name ?? "Uncategorized",
      categoryDisplayIconSnapshot: category?.icon ?? "other",
      occurredAt: input.occurredAt ?? nowIso(),
      comment: input.comment,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    await this.persistTransactionWithBalanceApply(transaction);
    return transaction;
  }

  async recordTransfer(input: RecordTransferInput): Promise<Transaction> {
    const fromAccount = await this.requireAccount(input.fromAccountId);
    const toAccount = await this.requireAccount(input.toAccountId);
    const transaction: Transaction = {
      id: generateId(),
      type: "transfer",
      fromAccountId: fromAccount.id,
      toAccountId: toAccount.id,
      fromAmountMinor: input.fromAmountMinor,
      fromCurrencyCode: fromAccount.currencyCode,
      toAmountMinor: input.toAmountMinor,
      toCurrencyCode: toAccount.currencyCode,
      rateMode: "manual_override",
      occurredAt: input.occurredAt ?? nowIso(),
      comment: input.comment,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    await this.persistTransactionWithBalanceApply(transaction);
    return transaction;
  }

  async recordAdjustment(input: RecordAdjustmentInput): Promise<Transaction> {
    await this.requireAccount(input.accountId);
    const transaction: Transaction = {
      id: generateId(),
      type: "adjustment",
      accountId: input.accountId,
      deltaMinor: input.deltaMinor,
      resultingBalanceMinor: input.resultingBalanceMinor,
      occurredAt: input.occurredAt ?? nowIso(),
      comment: input.comment,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    await this.persistTransactionWithBalanceApply(transaction);
    return transaction;
  }

  async editTransaction(input: EditTransactionInput): Promise<void> {
    await this.gateway.runInTransaction(async () => {
      const original = await this.gateway.transactions.getById(input.originalTransactionId);
      if (!original) {
        throw new DomainError("Original transaction not found.");
      }
      const accounts = await this.gateway.accounts.listAll();
      const reversed = reverseTransactionFromAccounts(accounts, original);
      const reapplied = applyTransactionToAccounts(reversed, input.replacementTransaction);
      await this.gateway.accounts.saveMany(reapplied);
      await this.gateway.transactions.save({
        ...input.replacementTransaction,
        updatedAt: nowIso()
      });
    });
  }

  async deleteTransaction(transactionId: string): Promise<void> {
    await this.gateway.runInTransaction(async () => {
      const original = await this.gateway.transactions.getById(transactionId);
      if (!original) {
        return;
      }
      const accounts = await this.gateway.accounts.listAll();
      const reversed = reverseTransactionFromAccounts(accounts, original);
      await this.gateway.accounts.saveMany(reversed);
      await this.gateway.transactions.delete(transactionId);
    });
  }

  async upsertCategory(input: CategoryUpsertInput): Promise<Category> {
    const timestamp = nowIso();
    const existing = input.id ? await this.gateway.categories.getById(input.id) : undefined;
    const category: Category = existing
      ? { ...existing, ...input, updatedAt: timestamp }
      : {
          id: generateId(),
          name: input.name,
          icon: input.icon,
          kind: input.kind,
          createdAt: timestamp,
          updatedAt: timestamp
        };
    await this.gateway.categories.save(category);
    return category;
  }

  async deleteCategory(categoryId: string): Promise<void> {
    await this.gateway.categories.delete(categoryId);
  }

  async updateSettings(input: UpdateSettingsInput): Promise<void> {
    const current = await this.ensureSettings();
    await this.gateway.settings.save({ ...current, ...input });
  }

  async loadReadModel() {
    const [accounts, categories, transactions, settings, exchangeRates] = await Promise.all([
      this.gateway.accounts.listAll(),
      this.gateway.categories.listAll(),
      this.gateway.transactions.listAll(),
      this.gateway.settings.get(),
      this.gateway.exchangeRates.listAll()
    ]);

    const staleThresholdMs = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const normalizedRates = exchangeRates.map((rate) => ({
      ...rate,
      isStale: now - new Date(rate.fetchedAt).getTime() > staleThresholdMs
    }));

    await Promise.all(
      normalizedRates.map(async (rate) => {
        await this.gateway.exchangeRates.upsert(rate);
      })
    );

    return { accounts, categories, transactions, settings, exchangeRates: normalizedRates };
  }

  async refreshExchangeRates(targetCurrencyCodes: string[]): Promise<number> {
    if (!this.exchangeRateProvider) {
      throw new DomainError("Exchange rate provider is not configured.");
    }
    const settings = await this.gateway.settings.get();
    if (!settings) {
      throw new DomainError("Settings must exist before refreshing rates.");
    }

    const fetched = await this.exchangeRateProvider.fetchLatest(settings.baseCurrencyCode, targetCurrencyCodes);
    for (const rate of fetched) {
      await this.gateway.exchangeRates.upsert(rate);
    }
    return fetched.length;
  }

  async getDerivedRate(fromCurrencyCode: string, toCurrencyCode: string): Promise<number | undefined> {
    if (fromCurrencyCode === toCurrencyCode) {
      return 1;
    }

    const direct = await this.gateway.exchangeRates.getPair(fromCurrencyCode, toCurrencyCode);
    if (direct) {
      return direct.rateNumerator / direct.rateDenominator;
    }

    const settings = await this.gateway.settings.get();
    if (!settings) {
      return undefined;
    }
    const base = settings.baseCurrencyCode;
    const fromToBase = fromCurrencyCode === base ? 1 : await this.gateway.exchangeRates.getPair(base, fromCurrencyCode);
    const toToBase = toCurrencyCode === base ? 1 : await this.gateway.exchangeRates.getPair(base, toCurrencyCode);

    const fromRate = typeof fromToBase === "number" ? fromToBase : fromToBase ? fromToBase.rateNumerator / fromToBase.rateDenominator : undefined;
    const toRate = typeof toToBase === "number" ? toToBase : toToBase ? toToBase.rateNumerator / toToBase.rateDenominator : undefined;
    if (!fromRate || !toRate) {
      return undefined;
    }
    return toRate / fromRate;
  }

  async ensureBaseCurrency(baseCurrencyCode: string): Promise<void> {
    const code = createCurrencyCode(baseCurrencyCode);
    await this.updateSettings({ baseCurrencyCode: code });
  }

  async exportTransactionsXlsx(): Promise<File> {
    const [transactions, accounts, categories] = await Promise.all([
      this.gateway.transactions.listAll(),
      this.gateway.accounts.listAll(),
      this.gateway.categories.listAll()
    ]);
    return buildTransactionsXlsxFile(transactions, accounts, categories);
  }

  private async persistTransactionWithBalanceApply(transaction: Transaction): Promise<void> {
    await this.gateway.runInTransaction(async () => {
      const accounts = await this.gateway.accounts.listAll();
      const updatedAccounts = applyTransactionToAccounts(accounts, transaction);
      await this.gateway.transactions.save(transaction);
      await this.gateway.accounts.saveMany(updatedAccounts);
    });
  }

  private async requireAccount(accountId: string): Promise<Account> {
    const account = await this.gateway.accounts.getById(accountId);
    if (!account) {
      throw new DomainError("Account not found.");
    }
    return account;
  }

  private async ensureSettings(): Promise<Settings> {
    const existing = await this.gateway.settings.get();
    if (existing) {
      return existing;
    }
    const defaults: Settings = {
      language: "ru",
      theme: "dark",
      baseCurrencyCode: createCurrencyCode("RUB"),
      updateNotificationsEnabled: true,
      numberFormat: "2f",
      dateFormat: "DD.MM.YYYY"
    };
    await this.gateway.settings.save(defaults);
    return defaults;
  }
}

function transactionTouchesAccount(tx: Transaction, accountId: string): boolean {
  if (tx.type === "expense" || tx.type === "income" || tx.type === "adjustment") {
    return tx.accountId === accountId;
  }
  if (tx.type === "transfer") {
    return tx.fromAccountId === accountId || tx.toAccountId === accountId;
  }
  return false;
}

