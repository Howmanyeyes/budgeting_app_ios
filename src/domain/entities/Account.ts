import type { CurrencyCode } from "../valueObjects/CurrencyCode";

export interface Account {
  id: string;
  name: string;
  icon: string;
  currencyCode: CurrencyCode;
  goal?: string;
  currentBalanceMinor: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  isArchived?: boolean;
}

