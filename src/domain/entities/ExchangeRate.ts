import type { CurrencyCode } from "../valueObjects/CurrencyCode";

export interface ExchangeRate {
  fromCurrencyCode: CurrencyCode;
  toCurrencyCode: CurrencyCode;
  rateNumerator: number;
  rateDenominator: number;
  fetchedAt: string;
  source: string;
  isStale: boolean;
}

