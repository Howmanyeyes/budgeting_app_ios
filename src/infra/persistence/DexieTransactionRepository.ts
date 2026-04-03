import type { TransactionRepository } from "@app/ports";
import type { Transaction } from "@domain/index";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";

export class DexieTransactionRepository implements TransactionRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async listAll(): Promise<Transaction[]> {
    return this.db.transactions.orderBy("occurredAt").reverse().toArray();
  }

  async listByAccountId(accountId: string): Promise<Transaction[]> {
    const byDirectAccount = await this.db.transactions.where("accountId").equals(accountId).toArray();
    const bySourceAccount = await this.db.transactions.where("fromAccountId").equals(accountId).toArray();
    const byTargetAccount = await this.db.transactions.where("toAccountId").equals(accountId).toArray();

    const combined = [...byDirectAccount, ...bySourceAccount, ...byTargetAccount];
    const deduplicated = new Map(combined.map((transaction) => [transaction.id, transaction]));
    return [...deduplicated.values()].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }

  async getById(id: string): Promise<Transaction | undefined> {
    return this.db.transactions.get(id);
  }

  async save(transaction: Transaction): Promise<void> {
    await this.db.transactions.put(transaction);
  }

  async delete(id: string): Promise<void> {
    await this.db.transactions.delete(id);
  }
}

