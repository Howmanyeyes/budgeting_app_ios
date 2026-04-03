import type { ExchangeRate } from "@domain/index";
import { createCurrencyCode } from "@domain/index";

interface OpenExchangeResponse {
  result: string;
  base_code: string;
  rates: Record<string, number>;
}

export interface ExchangeRateProvider {
  fetchLatest(baseCurrencyCode: string, targets: string[]): Promise<ExchangeRate[]>;
}

export class OpenExchangeRateProvider implements ExchangeRateProvider {
  async fetchLatest(baseCurrencyCode: string, targets: string[]): Promise<ExchangeRate[]> {
    const response = await fetch(`https://open.er-api.com/v6/latest/${baseCurrencyCode}`);
    if (!response.ok) {
      throw new Error(`Rate fetch failed: ${response.status}`);
    }

    const payload = (await response.json()) as OpenExchangeResponse;
    if (payload.result !== "success") {
      throw new Error("Rate provider returned non-success response.");
    }

    const fetchedAt = new Date().toISOString();
    const list: ExchangeRate[] = [];
    for (const target of targets) {
      if (target === baseCurrencyCode) {
        continue;
      }
      const numericRate = payload.rates[target];
      if (!numericRate || numericRate <= 0) {
        continue;
      }
      const scaled = Math.round(numericRate * 1_000_000);
      list.push({
        fromCurrencyCode: createCurrencyCode(baseCurrencyCode),
        toCurrencyCode: createCurrencyCode(target),
        rateNumerator: scaled,
        rateDenominator: 1_000_000,
        fetchedAt,
        source: "open.er-api.com",
        isStale: false
      });
    }
    return list;
  }
}

