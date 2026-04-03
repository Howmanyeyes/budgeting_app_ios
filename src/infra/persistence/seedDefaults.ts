import type { Category, Settings } from "@domain/index";
import { createCurrencyCode } from "@domain/index";
import type { PersistenceGateway } from "./DexiePersistenceGateway";

function nowIso() {
  return new Date().toISOString();
}

export async function seedDefaultsIfNeeded(gateway: PersistenceGateway): Promise<void> {
  const [settings, categories, accounts] = await Promise.all([
    gateway.settings.get(),
    gateway.categories.listAll(),
    gateway.accounts.listAll()
  ]);

  await gateway.runInTransaction(async () => {
    if (!settings) {
      const defaultSettings: Settings = {
        language: "ru",
        theme: "dark",
        baseCurrencyCode: createCurrencyCode("RUB"),
        updateNotificationsEnabled: true,
        numberFormat: "2f",
        dateFormat: "DD.MM.YYYY"
      };
      await gateway.settings.save(defaultSettings);
    }

    if (categories.length === 0) {
      const createdAt = nowIso();
      const defaultCategories: Category[] = [
        { id: "cat-food", name: "Food", icon: "food", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-cafe", name: "Cafe", icon: "cafe", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-leisure", name: "Leisure", icon: "leisure", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-transport", name: "Transport", icon: "transport", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-health", name: "Health", icon: "health", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-gifts", name: "Gifts", icon: "gifts", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-shopping", name: "Shopping", icon: "shopping", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-family", name: "Family", icon: "family", kind: "expense", createdAt, updatedAt: createdAt },
        { id: "cat-salary", name: "Salary", icon: "salary", kind: "income", createdAt, updatedAt: createdAt },
        { id: "cat-other", name: "Other", icon: "other", kind: "universal", createdAt, updatedAt: createdAt }
      ];
      for (const category of defaultCategories) {
        await gateway.categories.save(category);
      }
    }

    if (accounts.length === 0) {
      const createdAt = nowIso();
      await gateway.accounts.save({
        id: "acc-card",
        name: "Card",
        icon: "card",
        currencyCode: createCurrencyCode("RUB"),
        currentBalanceMinor: 0,
        isDefault: true,
        createdAt,
        updatedAt: createdAt
      });
      await gateway.accounts.save({
        id: "acc-cash",
        name: "Cash",
        icon: "cash",
        currencyCode: createCurrencyCode("RUB"),
        currentBalanceMinor: 0,
        isDefault: false,
        createdAt,
        updatedAt: createdAt
      });
    }
  });
}

