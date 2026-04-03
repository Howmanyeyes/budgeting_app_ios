import { AppUseCases } from "@app/useCases/AppUseCases";
import type { Account, Category, ExchangeRate, Settings, Transaction } from "@domain/index";

export interface AppReadModel {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  exchangeRates: ExchangeRate[];
  settings?: Settings;
}

export class AppStateController {
  private state: AppReadModel = {
    accounts: [],
    categories: [],
    transactions: [],
    exchangeRates: []
  };

  constructor(private readonly useCases: AppUseCases) {}

  async refresh(): Promise<AppReadModel> {
    this.state = await this.useCases.loadReadModel();
    return this.state;
  }

  getSnapshot(): AppReadModel {
    return this.state;
  }
}

