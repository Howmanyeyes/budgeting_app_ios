/** Predefined currencies for UI pickers (code + display name + symbol). */
export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
}

export const CURRENCY_CATALOG: CurrencyOption[] = [
  { code: "RUB", name: "Russian ruble", symbol: "₽" },
  { code: "USD", name: "US dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British pound", symbol: "£" },
  { code: "JPY", name: "Japanese yen", symbol: "¥" },
  { code: "CNY", name: "Chinese yuan", symbol: "¥" },
  { code: "KZT", name: "Kazakhstani tenge", symbol: "₸" },
  { code: "UAH", name: "Ukrainian hryvnia", symbol: "₴" }
];

export function findCurrencyOption(code: string): CurrencyOption | undefined {
  return CURRENCY_CATALOG.find((c) => c.code === code);
}

export function filterCurrencyCatalog(query: string): CurrencyOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return CURRENCY_CATALOG;
  return CURRENCY_CATALOG.filter(
    (c) =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.symbol.includes(q)
  );
}
