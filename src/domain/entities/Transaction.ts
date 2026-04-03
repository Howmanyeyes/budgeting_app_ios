import type { CurrencyCode } from "../valueObjects/CurrencyCode";
import type { ConversionMode, TransactionType, TransferRateMode } from "../valueObjects/TransactionType";

interface TransactionBase {
  id: string;
  type: TransactionType;
  occurredAt: string;
  comment?: string;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CategorySnapshot {
  categoryId?: string;
  categoryDisplayNameSnapshot: string;
  categoryDisplayIconSnapshot: string;
}

export interface ConversionSnapshot {
  rateNumerator: number;
  rateDenominator: number;
}

export interface ExpenseTransaction extends TransactionBase, CategorySnapshot {
  type: "expense";
  accountId: string;
  accountCurrencyAmountMinor: number;
  accountCurrencyCode: CurrencyCode;
  inputCurrencyAmountMinor?: number;
  inputCurrencyCode?: CurrencyCode;
  conversionRateSnapshot?: ConversionSnapshot;
  conversionMode: ConversionMode;
}

export interface IncomeTransaction extends TransactionBase, CategorySnapshot {
  type: "income";
  accountId: string;
  accountCurrencyAmountMinor: number;
  accountCurrencyCode: CurrencyCode;
  inputCurrencyAmountMinor?: number;
  inputCurrencyCode?: CurrencyCode;
  conversionRateSnapshot?: ConversionSnapshot;
  conversionMode: ConversionMode;
}

export interface TransferTransaction extends TransactionBase {
  type: "transfer";
  fromAccountId: string;
  toAccountId: string;
  fromAmountMinor: number;
  fromCurrencyCode: CurrencyCode;
  toAmountMinor: number;
  toCurrencyCode: CurrencyCode;
  rateSnapshot?: ConversionSnapshot;
  rateMode: TransferRateMode;
}

export interface AdjustmentTransaction extends TransactionBase {
  type: "adjustment";
  accountId: string;
  deltaMinor: number;
  resultingBalanceMinor: number;
  reason?: string;
}

export type Transaction =
  | ExpenseTransaction
  | IncomeTransaction
  | TransferTransaction
  | AdjustmentTransaction;

