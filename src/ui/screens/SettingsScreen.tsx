import { useMemo, useState } from "react";
import { SUPPORTED_CURRENCIES, createCurrencyCode } from "@domain/index";
import { useAppContext } from "@ui/app/AppProvider";
import "./SettingsScreen.css";

export function SettingsScreen() {
  const { loading, model, useCases, refresh } = useAppContext();
  const [message, setMessage] = useState<string>();

  const allCurrencies = useMemo(() => {
    const accountCurrencies = model.accounts.map((account) => account.currencyCode);
    return Array.from(new Set([...SUPPORTED_CURRENCIES, ...accountCurrencies])).sort();
  }, [model.accounts]);

  const defaultAccountId = model.settings?.defaultAccountId ?? model.accounts.find((account) => account.isDefault)?.id ?? "";

  const onSave = async (
    field: "language" | "theme" | "baseCurrencyCode" | "defaultAccountId" | "numberFormat",
    value: string
  ) => {
    if (!useCases) return;
    try {
      if (field === "baseCurrencyCode") {
        await useCases.ensureBaseCurrency(value);
      } else {
        await useCases.updateSettings({ [field]: value });
        if (field === "defaultAccountId" && value) {
          await useCases.setDefaultAccount(value);
        }
      }
      await refresh();
      setMessage("Settings updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to update settings.");
    }
  };

  const onRefreshRates = async () => {
    if (!useCases) return;
    try {
      const count = await useCases.refreshExchangeRates(allCurrencies);
      await refresh();
      setMessage(`Rates refreshed: ${count}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to refresh rates.");
    }
  };

  if (loading) {
    return (
      <section>
        <h1>Settings</h1>
        <p>Loading...</p>
      </section>
    );
  }

  const baseCurrency = model.settings?.baseCurrencyCode ?? createCurrencyCode("RUB");
  const numberFormat = model.settings?.numberFormat ?? "2f";

  return (
    <section className="settings-screen">
      <h1>Settings</h1>
      {message ? <p className="settings-note">{message}</p> : null}

      <label>
        Language
        <select value={model.settings?.language ?? "ru"} onChange={(event) => void onSave("language", event.target.value)}>
          <option value="ru">Russian</option>
          <option value="en">English</option>
        </select>
      </label>

      <label>
        Theme
        <select value={model.settings?.theme ?? "dark"} onChange={(event) => void onSave("theme", event.target.value)}>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
          <option value="system">System</option>
        </select>
      </label>

      <label>
        Base currency
        <select value={baseCurrency} onChange={(event) => void onSave("baseCurrencyCode", event.target.value)}>
          {allCurrencies.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </label>

      <label>
        Money format
        <select value={numberFormat} onChange={(event) => void onSave("numberFormat", event.target.value)}>
          <option value="2f">2.f (two digits after dot)</option>
        </select>
      </label>

      <label>
        Default account
        <select value={defaultAccountId} onChange={(event) => void onSave("defaultAccountId", event.target.value)}>
          <option value="">None</option>
          {model.accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </label>

      <button type="button" className="settings-btn" onClick={() => void onRefreshRates()}>
        Refresh exchange rates
      </button>

      <p className="settings-note">Stored rates: {model.exchangeRates.length}</p>
      <ul className="rate-list">
        {model.exchangeRates.slice(0, 10).map((rate) => (
          <li key={`${rate.fromCurrencyCode}-${rate.toCurrencyCode}`}>
            {rate.fromCurrencyCode} -&gt; {rate.toCurrencyCode}: {(rate.rateNumerator / rate.rateDenominator).toFixed(6)}{" "}
            ({rate.isStale ? "stale" : "fresh"})
          </li>
        ))}
      </ul>
    </section>
  );
}

