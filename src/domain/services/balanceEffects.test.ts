import { describe, expect, it } from "vitest";
import type { Account } from "../entities/Account";
import type { Transaction } from "../entities/Transaction";
import { applyTransactionToAccounts, reverseTransactionFromAccounts } from "./balanceEffects";

const accountA: Account = {
  id: "a",
  name: "Cash",
  icon: "wallet",
  currencyCode: "USD" as Account["currencyCode"],
  currentBalanceMinor: 10000,
  isDefault: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const accountB: Account = {
  id: "b",
  name: "Card",
  icon: "card",
  currencyCode: "EUR" as Account["currencyCode"],
  currentBalanceMinor: 20000,
  isDefault: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

function nowIso() {
  return new Date().toISOString();
}

describe("balance effects", () => {
  it("applies and reverses expense", () => {
    const expense: Transaction = {
      id: "t1",
      type: "expense",
      accountId: "a",
      accountCurrencyAmountMinor: 1500,
      accountCurrencyCode: "USD" as Account["currencyCode"],
      conversionMode: "not_needed",
      categoryDisplayNameSnapshot: "Food",
      categoryDisplayIconSnapshot: "fork",
      occurredAt: nowIso(),
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const applied = applyTransactionToAccounts([accountA], expense);
    expect(applied[0]?.currentBalanceMinor).toBe(8500);

    const reversed = reverseTransactionFromAccounts(applied, expense);
    expect(reversed[0]?.currentBalanceMinor).toBe(10000);
  });

  it("applies income", () => {
    const income: Transaction = {
      id: "t2",
      type: "income",
      accountId: "a",
      accountCurrencyAmountMinor: 2500,
      accountCurrencyCode: "USD" as Account["currencyCode"],
      conversionMode: "not_needed",
      categoryDisplayNameSnapshot: "Salary",
      categoryDisplayIconSnapshot: "briefcase",
      occurredAt: nowIso(),
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const applied = applyTransactionToAccounts([accountA], income);
    expect(applied[0]?.currentBalanceMinor).toBe(12500);
  });

  it("applies transfer as two account effects", () => {
    const transfer: Transaction = {
      id: "t3",
      type: "transfer",
      fromAccountId: "a",
      toAccountId: "b",
      fromAmountMinor: 500,
      fromCurrencyCode: "USD" as Account["currencyCode"],
      toAmountMinor: 460,
      toCurrencyCode: "EUR" as Account["currencyCode"],
      rateMode: "auto",
      occurredAt: nowIso(),
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const applied = applyTransactionToAccounts([accountA, accountB], transfer);
    expect(applied.find((item) => item.id === "a")?.currentBalanceMinor).toBe(9500);
    expect(applied.find((item) => item.id === "b")?.currentBalanceMinor).toBe(20460);
  });

  it("applies adjustment using deltaMinor", () => {
    const adjustment: Transaction = {
      id: "t4",
      type: "adjustment",
      accountId: "a",
      deltaMinor: -300,
      resultingBalanceMinor: 9700,
      occurredAt: nowIso(),
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const applied = applyTransactionToAccounts([accountA], adjustment);
    expect(applied[0]?.currentBalanceMinor).toBe(9700);
  });
});

