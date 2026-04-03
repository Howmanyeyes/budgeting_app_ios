import * as XLSX from "xlsx";
import type { Account, Category, Transaction } from "@domain/index";

type ExportRow = Record<string, string | number>;

export function buildTransactionsXlsxFile(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
): File {
  const rows = transactions.map((transaction) => mapTransactionRow(transaction, accounts, categories));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Operations");

  const buffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array"
  });

  const filename = `transactions-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new File([buffer], filename, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
}

function mapTransactionRow(transaction: Transaction, accounts: Account[], categories: Category[]): ExportRow {
  if (transaction.type === "expense" || transaction.type === "income") {
    const account = accounts.find((item) => item.id === transaction.accountId);
    const category = transaction.categoryId ? categories.find((item) => item.id === transaction.categoryId) : undefined;
    return {
      transactionId: transaction.id,
      type: transaction.type,
      occurredAt: transaction.occurredAt,
      accountName: account?.name ?? "Unknown",
      accountCurrency: transaction.accountCurrencyCode,
      amountMinor: transaction.accountCurrencyAmountMinor,
      categoryLabel: category?.name ?? transaction.categoryDisplayNameSnapshot,
      comment: transaction.comment ?? "",
      conversionMode: transaction.conversionMode,
      balanceEffectMinor: transaction.type === "expense" ? -transaction.accountCurrencyAmountMinor : transaction.accountCurrencyAmountMinor
    };
  }

  if (transaction.type === "transfer") {
    const from = accounts.find((item) => item.id === transaction.fromAccountId);
    const to = accounts.find((item) => item.id === transaction.toAccountId);
    return {
      transactionId: transaction.id,
      type: transaction.type,
      occurredAt: transaction.occurredAt,
      fromAccount: from?.name ?? "Unknown",
      toAccount: to?.name ?? "Unknown",
      fromAmountMinor: transaction.fromAmountMinor,
      fromCurrency: transaction.fromCurrencyCode,
      toAmountMinor: transaction.toAmountMinor,
      toCurrency: transaction.toCurrencyCode,
      rateMode: transaction.rateMode,
      comment: transaction.comment ?? "",
      balanceEffectMinor: 0
    };
  }

  const account = accounts.find((item) => item.id === transaction.accountId);
  return {
    transactionId: transaction.id,
    type: transaction.type,
    occurredAt: transaction.occurredAt,
    accountName: account?.name ?? "Unknown",
    accountCurrency: account?.currencyCode ?? "",
    deltaMinor: transaction.deltaMinor,
    resultingBalanceMinor: transaction.resultingBalanceMinor,
    comment: transaction.comment ?? "",
    balanceEffectMinor: transaction.deltaMinor
  };
}

