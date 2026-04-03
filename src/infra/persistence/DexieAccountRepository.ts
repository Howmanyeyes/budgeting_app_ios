import type { AccountRepository } from "@app/ports";
import type { Account } from "@domain/index";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";

export class DexieAccountRepository implements AccountRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async listAll(): Promise<Account[]> {
    return this.db.accounts.toArray();
  }

  async getById(id: string): Promise<Account | undefined> {
    return this.db.accounts.get(id);
  }

  async save(account: Account): Promise<void> {
    await this.db.accounts.put(account);
  }

  async saveMany(accounts: Account[]): Promise<void> {
    await this.db.accounts.bulkPut(accounts);
  }

  async delete(id: string): Promise<void> {
    await this.db.accounts.delete(id);
  }

  async setDefaultAccount(accountId: string): Promise<void> {
    await this.db.transaction("rw", this.db.accounts, async () => {
      const accounts = await this.db.accounts.toArray();
      const updated = accounts.map((account) => ({
        ...account,
        isDefault: account.id === accountId
      }));
      await this.db.accounts.bulkPut(updated);
    });
  }
}

