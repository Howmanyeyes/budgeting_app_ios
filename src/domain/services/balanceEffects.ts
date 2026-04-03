import type { Account } from "../entities/Account";
import type { Transaction } from "../entities/Transaction";
import { DomainError } from "../errors/DomainError";

export interface BalanceEffect {
  accountId: string;
  deltaMinor: number;
}

export function getTransactionBalanceEffects(transaction: Transaction): BalanceEffect[] {
  switch (transaction.type) {
    case "expense":
      return [{ accountId: transaction.accountId, deltaMinor: -transaction.accountCurrencyAmountMinor }];
    case "income":
      return [{ accountId: transaction.accountId, deltaMinor: transaction.accountCurrencyAmountMinor }];
    case "adjustment":
      return [{ accountId: transaction.accountId, deltaMinor: transaction.deltaMinor }];
    case "transfer":
      if (transaction.fromAccountId === transaction.toAccountId) {
        throw new DomainError("Transfer source and target accounts must be different.");
      }
      return [
        { accountId: transaction.fromAccountId, deltaMinor: -transaction.fromAmountMinor },
        { accountId: transaction.toAccountId, deltaMinor: transaction.toAmountMinor }
      ];
    default:
      return assertNever(transaction);
  }
}

export function applyEffectsToAccounts(accounts: Account[], effects: BalanceEffect[]): Account[] {
  const byId = new Map(accounts.map((account) => [account.id, account]));
  for (const effect of effects) {
    const account = byId.get(effect.accountId);
    if (!account) {
      throw new DomainError(`Account not found for effect: ${effect.accountId}`);
    }
    byId.set(effect.accountId, {
      ...account,
      currentBalanceMinor: account.currentBalanceMinor + effect.deltaMinor
    });
  }
  return accounts.map((account) => byId.get(account.id) ?? account);
}

export function applyTransactionToAccounts(accounts: Account[], transaction: Transaction): Account[] {
  return applyEffectsToAccounts(accounts, getTransactionBalanceEffects(transaction));
}

export function reverseTransactionFromAccounts(accounts: Account[], transaction: Transaction): Account[] {
  const inverseEffects = getTransactionBalanceEffects(transaction).map((effect) => ({
    accountId: effect.accountId,
    deltaMinor: -effect.deltaMinor
  }));
  return applyEffectsToAccounts(accounts, inverseEffects);
}

function assertNever(value: never): never {
  throw new DomainError(`Unsupported transaction type: ${String(value)}`);
}

