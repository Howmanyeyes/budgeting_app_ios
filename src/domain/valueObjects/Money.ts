export type MoneyMinor = number & { readonly __brand: "MoneyMinor" };

export function toMoneyMinor(value: number): MoneyMinor {
  if (!Number.isInteger(value)) {
    throw new Error("Money values must be integer minor units.");
  }
  return value as MoneyMinor;
}

export function addMoneyMinor(a: MoneyMinor, b: MoneyMinor): MoneyMinor {
  return toMoneyMinor(a + b);
}

export function subtractMoneyMinor(a: MoneyMinor, b: MoneyMinor): MoneyMinor {
  return toMoneyMinor(a - b);
}

