import type { CurrencyCode } from "../valueObjects/CurrencyCode";

export interface Settings {
  language: string;
  theme: "light" | "dark" | "system";
  baseCurrencyCode: CurrencyCode;
  defaultAccountId?: string;
  updateNotificationsEnabled: boolean;
  numberFormat: string;
  dateFormat: string;
}

