const CURRENCY_CODE_PATTERN = /^[A-Z0-9]{3,12}$/;

export type CurrencyCode = string & { readonly __brand: "CurrencyCode" };

export function createCurrencyCode(value: string): CurrencyCode {
  const normalized = value.trim().toUpperCase();
  if (!CURRENCY_CODE_PATTERN.test(normalized)) {
    throw new Error(`Invalid currency code: ${value}`);
  }
  return normalized as CurrencyCode;
}

