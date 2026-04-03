import type {
  AccountRepository,
  AttachmentRepository,
  CategoryRepository,
  ExchangeRateRepository,
  PersistenceUnitOfWork,
  SettingsRepository,
  TransactionRepository
} from "@app/ports";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";
import { DexieAccountRepository } from "./DexieAccountRepository";
import { DexieAttachmentRepository } from "./DexieAttachmentRepository";
import { DexieCategoryRepository } from "./DexieCategoryRepository";
import { DexieExchangeRateRepository } from "./DexieExchangeRateRepository";
import { DexieSettingsRepository } from "./DexieSettingsRepository";
import { DexieTransactionRepository } from "./DexieTransactionRepository";

export interface PersistenceGateway extends PersistenceUnitOfWork {
  accounts: AccountRepository;
  categories: CategoryRepository;
  transactions: TransactionRepository;
  settings: SettingsRepository;
  exchangeRates: ExchangeRateRepository;
  attachments: AttachmentRepository;
}

export class DexiePersistenceGateway implements PersistenceGateway {
  readonly accounts: AccountRepository;
  readonly categories: CategoryRepository;
  readonly transactions: TransactionRepository;
  readonly settings: SettingsRepository;
  readonly exchangeRates: ExchangeRateRepository;
  readonly attachments: AttachmentRepository;

  constructor(private readonly db: BudgetingAppDatabase = new BudgetingAppDatabase()) {
    this.accounts = new DexieAccountRepository(db);
    this.categories = new DexieCategoryRepository(db);
    this.transactions = new DexieTransactionRepository(db);
    this.settings = new DexieSettingsRepository(db);
    this.exchangeRates = new DexieExchangeRateRepository(db);
    this.attachments = new DexieAttachmentRepository(db);
  }

  runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    return this.db.transaction(
      "rw",
      this.db.accounts,
      this.db.categories,
      this.db.transactions,
      this.db.settings,
      this.db.exchangeRates,
      this.db.attachments,
      work
    );
  }
}

