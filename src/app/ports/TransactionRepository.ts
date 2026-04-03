import type { Transaction } from "@domain/index";

export interface TransactionRepository {
  listAll(): Promise<Transaction[]>;
  listByAccountId(accountId: string): Promise<Transaction[]>;
  getById(id: string): Promise<Transaction | undefined>;
  save(transaction: Transaction): Promise<void>;
  delete(id: string): Promise<void>;
}

