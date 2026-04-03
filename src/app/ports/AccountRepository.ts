import type { Account } from "@domain/index";

export interface AccountRepository {
  listAll(): Promise<Account[]>;
  getById(id: string): Promise<Account | undefined>;
  save(account: Account): Promise<void>;
  saveMany(accounts: Account[]): Promise<void>;
  delete(id: string): Promise<void>;
  setDefaultAccount(accountId: string): Promise<void>;
}

