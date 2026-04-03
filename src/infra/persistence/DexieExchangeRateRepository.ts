import type { ExchangeRateRepository } from "@app/ports";
import type { ExchangeRate } from "@domain/index";
import { BudgetingAppDatabase, toPairKey } from "./BudgetingAppDatabase";

export class DexieExchangeRateRepository implements ExchangeRateRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async listAll(): Promise<ExchangeRate[]> {
    const rows = await this.db.exchangeRates.toArray();
    return rows.map(({ pairKey: _pairKey, ...rate }) => rate);
  }

  async getPair(fromCurrencyCode: string, toCurrencyCode: string): Promise<ExchangeRate | undefined> {
    const row = await this.db.exchangeRates.get(toPairKey(fromCurrencyCode, toCurrencyCode));
    if (!row) {
      return undefined;
    }
    const { pairKey: _pairKey, ...rate } = row;
    return rate;
  }

  async upsert(rate: ExchangeRate): Promise<void> {
    await this.db.exchangeRates.put({
      ...rate,
      pairKey: toPairKey(rate.fromCurrencyCode, rate.toCurrencyCode)
    });
  }
}

