import Dexie, { type Table } from "dexie";
import type { Account, Attachment, Category, ExchangeRate, Settings, Transaction } from "@domain/index";

interface ExchangeRateRecord extends ExchangeRate {
  pairKey: string;
}

export class BudgetingAppDatabase extends Dexie {
  accounts!: Table<Account, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;
  exchangeRates!: Table<ExchangeRateRecord, string>;
  settings!: Table<Settings, string>;
  attachments!: Table<Attachment, string>;

  constructor() {
    super("budgeting_app_ios_db");

    this.version(1).stores({
      accounts: "id, name, isDefault, currencyCode",
      categories: "id, name, kind",
      transactions: "id, type, occurredAt, accountId, fromAccountId, toAccountId",
      exchangeRates: "pairKey, fetchedAt",
      settings: "baseCurrencyCode, theme",
      attachments: "id, transactionId, createdAt"
    });
  }
}

export function toPairKey(fromCurrencyCode: string, toCurrencyCode: string): string {
  return `${fromCurrencyCode}->${toCurrencyCode}`;
}

export type { ExchangeRateRecord };

