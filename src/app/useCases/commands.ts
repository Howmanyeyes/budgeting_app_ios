import type { Account, Category, Settings, Transaction } from "@domain/index";

export interface CreateAccountInput {
  name: string;
  icon: string;
  currencyCode: Account["currencyCode"];
  initialBalanceMinor: number;
  goal?: string;
  isDefault?: boolean;
}

export interface UpdateAccountInput {
  id: string;
  name?: string;
  icon?: string;
  currencyCode?: Account["currencyCode"];
  goal?: string;
  isArchived?: boolean;
}

export interface RecordExpenseInput {
  accountId: string;
  categoryId?: string;
  amountMinor: number;
  occurredAt?: string;
  comment?: string;
}

export interface RecordIncomeInput {
  accountId: string;
  categoryId?: string;
  amountMinor: number;
  occurredAt?: string;
  comment?: string;
}

export interface RecordTransferInput {
  fromAccountId: string;
  toAccountId: string;
  fromAmountMinor: number;
  toAmountMinor: number;
  occurredAt?: string;
  comment?: string;
}

export interface RecordAdjustmentInput {
  accountId: string;
  deltaMinor: number;
  resultingBalanceMinor: number;
  occurredAt?: string;
  comment?: string;
}

export interface EditTransactionInput {
  originalTransactionId: string;
  replacementTransaction: Transaction;
}

export interface CategoryUpsertInput {
  id?: string;
  name: string;
  icon: string;
  kind: Category["kind"];
}

export type UpdateSettingsInput = Partial<Settings>;

