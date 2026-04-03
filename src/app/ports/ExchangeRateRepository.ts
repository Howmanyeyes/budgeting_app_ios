import type { ExchangeRate } from "@domain/index";

export interface ExchangeRateRepository {
  listAll(): Promise<ExchangeRate[]>;
  getPair(fromCurrencyCode: string, toCurrencyCode: string): Promise<ExchangeRate | undefined>;
  upsert(rate: ExchangeRate): Promise<void>;
}

