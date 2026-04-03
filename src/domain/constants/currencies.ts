export const SUPPORTED_CURRENCIES = ["USD", "EUR", "RUB", "GBP", "JPY", "CNY", "KZT", "UAH"] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

