import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { createCurrencyCode, filterCurrencyCatalog, findCurrencyOption } from "@domain/index";
import { useAppContext } from "@ui/app/AppProvider";
import { AppIcon, getIconPalette, iconOptions, THEME_COLOR_OPTIONS } from "@ui/components/AppIcon";
import "./AccountsScreen.css";

interface AccountFormState {
  name: string;
  icon: string;
  color: string;
  currencyCode: string;
  /** Decimal string in major units, digits and at most one "." */
  initialBalanceBase: string;
  goal: string;
}

const EMPTY_FORM: AccountFormState = {
  name: "",
  icon: "wallet",
  color: "blue",
  currencyCode: "RUB",
  initialBalanceBase: "0",
  goal: ""
};
const FORM_ANIMATION_MS = 180;
export function AccountsScreen() {
  const { loading, error, model, useCases, refresh } = useAppContext();
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [formState, setFormState] = useState<AccountFormState>(EMPTY_FORM);
  const [message, setMessage] = useState<string>();
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const [isFormClosing, setIsFormClosing] = useState(false);
  const closeFormTimerRef = useRef<number>();

  const filteredCurrencies = useMemo(() => filterCurrencyCatalog(currencySearch), [currencySearch]);

  const sortedAccounts = useMemo(
    () =>
      [...model.accounts].sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return a.name.localeCompare(b.name);
      }),
    [model.accounts]
  );

  const getGoalProgress = (account: (typeof model.accounts)[number]) => {
    const goalMinor = parseBaseAmountToMinor(account.goal ?? "");
    if (!goalMinor || goalMinor <= 0) return undefined;
    const percent = (account.currentBalanceMinor / goalMinor) * 100;
    const clamped = Math.max(0, Math.min(100, percent));
    return {
      percent: clamped,
      currentLabel: formatMinor(account.currentBalanceMinor, account.currencyCode),
      goalLabel: formatMinor(goalMinor, account.currencyCode)
    };
  };

  const onCreateOpen = () => {
    if (closeFormTimerRef.current) {
      window.clearTimeout(closeFormTimerRef.current);
      closeFormTimerRef.current = undefined;
    }
    setIsFormClosing(false);
    setEditingId(undefined);
    setFormState(EMPTY_FORM);
    setIsCreating(true);
    setShowIconPicker(false);
    setShowColorPicker(false);
    setShowCurrencyPicker(false);
    setCurrencySearch("");
    setMessage(undefined);
  };

  const onEditOpen = (accountId: string) => {
    const account = model.accounts.find((item) => item.id === accountId);
    if (!account) return;
    setEditingId(accountId);
    const [iconName, colorName] = splitIconAndColor(account.icon);
    setFormState({
      name: account.name,
      icon: iconName,
      color: colorName,
      currencyCode: account.currencyCode,
      initialBalanceBase: "0",
      goal: account.goal ?? ""
    });
    setIsCreating(true);
    setShowIconPicker(false);
    setShowColorPicker(false);
    setShowCurrencyPicker(false);
    setCurrencySearch("");
    setMessage(undefined);
  };

  const onSubmit = async () => {
    if (!useCases) return;
    try {
      if (editingId) {
        await useCases.updateAccount({
          id: editingId,
          name: formState.name.trim(),
          icon: `${formState.icon.trim()}|${formState.color}`,
          currencyCode: createCurrencyCode(formState.currencyCode)
        });
        setMessage("Account updated.");
      } else {
        await useCases.createAccount({
          name: formState.name.trim(),
          icon: `${formState.icon.trim()}|${formState.color}`,
          currencyCode: createCurrencyCode(formState.currencyCode),
          initialBalanceMinor: parseBaseAmountToMinor(formState.initialBalanceBase),
          goal: formState.goal.trim() || undefined,
          isDefault: model.accounts.length === 0
        });
        setMessage("Account created.");
      }
      await refresh();
      closeForm();
    } catch (submitError) {
      setMessage(submitError instanceof Error ? submitError.message : "Failed to save account.");
    }
  };

  const closeForm = () => {
    if (!isCreating || isFormClosing) return;
    setIsFormClosing(true);
    closeFormTimerRef.current = window.setTimeout(() => {
      setIsCreating(false);
      setEditingId(undefined);
      setFormState(EMPTY_FORM);
      setShowIconPicker(false);
      setShowColorPicker(false);
      setShowCurrencyPicker(false);
      setCurrencySearch("");
      setIsFormClosing(false);
      closeFormTimerRef.current = undefined;
    }, FORM_ANIMATION_MS);
  };

  useEffect(() => {
    return () => {
      if (closeFormTimerRef.current) {
        window.clearTimeout(closeFormTimerRef.current);
      }
    };
  }, []);

  const onSetDefault = async (accountId: string) => {
    if (!useCases) return;
    await useCases.setDefaultAccount(accountId);
    await refresh();
  };

  const onDeleteAccount = async () => {
    if (!useCases || !editingId) return;
    if (!window.confirm("Delete this account and all transactions that involve it? This cannot be undone.")) return;
    try {
      await useCases.deleteAccount(editingId);
      await refresh();
      setMessage("Account deleted.");
      closeForm();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to delete account.");
    }
  };

  if (loading) {
    return (
      <section>
        <h1>Accounts</h1>
        <p>Loading local data...</p>
      </section>
    );
  }

  return (
    <section className="accounts-screen">
      <header className="accounts-header">
        <h1>Accounts</h1>
        <button type="button" className="secondary-btn" onClick={onCreateOpen}>
          New account
        </button>
      </header>
      {error ? <p className="error-text">{error}</p> : null}
      {message ? <p className="hint-text">{message}</p> : null}

      {sortedAccounts.length === 0 ? (
        <p className="hint-text">No accounts yet. Create one to start tracking.</p>
      ) : (
        <ul className="account-list">
          {sortedAccounts.map((account) => {
            const [iconName, colorToken] = splitIconAndColor(account.icon);
            const iconPalette = getIconPalette(colorToken);
            return (
            <li key={account.id} className="account-card">
              <Link to={`/accounts/${account.id}`} className="account-main-link">
                <div>
                  <p className="account-title">
                    {account.name} {account.isDefault ? <span className="badge">Default</span> : null}
                  </p>
                  <p className="account-meta">
                    <span
                      className="account-icon-wrap"
                      style={{ background: iconPalette.bg, color: iconPalette.fg }}
                      aria-hidden
                    >
                      <AppIcon name={iconName} size={18} />
                    </span>
                    <span className="account-meta-code">{account.currencyCode}</span>
                  </p>
                </div>
                <p className="account-balance">{formatMinor(account.currentBalanceMinor, account.currencyCode)}</p>
              </Link>
              {(() => {
                const progress = getGoalProgress(account);
                if (!progress) return null;
                return (
                  <div className="account-goal-progress" aria-label="Goal progress">
                    <span className="account-goal-progress-label">
                      {progress.currentLabel} / {progress.goalLabel}
                    </span>
                    <div
                      className="account-goal-progress-track"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress.percent)}
                    >
                      <div className="account-goal-progress-bar" style={{ width: `${progress.percent.toFixed(0)}%` }} />
                    </div>
                  </div>
                );
              })()}
              <div className="account-actions">
                <button type="button" className="ghost-btn" onClick={() => onEditOpen(account.id)}>
                  Edit
                </button>
                {!account.isDefault ? (
                  <button type="button" className="ghost-btn" onClick={() => void onSetDefault(account.id)}>
                    Set default
                  </button>
                ) : null}
              </div>
            </li>
            );
          })}
        </ul>
      )}

      {isCreating ? (
        <div className={`account-form-overlay ${isFormClosing ? "is-closing" : ""}`} role="dialog" aria-modal="true" onClick={closeForm}>
          <div className={`account-form-sheet ${isFormClosing ? "is-closing" : ""}`} onClick={(event) => event.stopPropagation()}>
            <div className="account-form-header">
              <h2>{editingId ? "Edit account" : "Create account"}</h2>
              <button type="button" className="primary-btn" onClick={() => void onSubmit()} disabled={!formState.name.trim()}>
                {editingId ? "Save" : "Create"}
              </button>
            </div>
            <label>
              Name
              <input
                value={formState.name}
                onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>
            <button
              type="button"
              className="picker-toggle-btn"
              onClick={() => {
                setShowIconPicker((prev) => !prev);
                setShowColorPicker(false);
              }}
            >
              <span className="picker-toggle-label">
                <span className="preview-dot" style={{ background: getIconPalette(formState.color).bg, color: getIconPalette(formState.color).fg }}>
                  <AppIcon name={formState.icon} size={16} />
                </span>
                <span>Icon</span>
              </span>
              <span className={`picker-chevron ${showIconPicker ? "open" : ""}`}>▾</span>
            </button>
            {showIconPicker ? (
              <div className="picker-options-grid">
                {iconOptions.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    className={`picker-option-btn ${formState.icon === icon ? "selected" : ""}`}
                    onClick={() => setFormState((prev) => ({ ...prev, icon }))}
                  >
                    <span className="preview-dot" style={{ background: getIconPalette(formState.color).bg, color: getIconPalette(formState.color).fg }}>
                      <AppIcon name={icon} size={16} />
                    </span>
                    <span>{icon}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="picker-toggle-btn"
              onClick={() => {
                setShowColorPicker((prev) => !prev);
                setShowIconPicker(false);
              }}
            >
              <span className="picker-toggle-label">
                <span className="preview-dot" style={{ background: getIconPalette(formState.color).bg, color: getIconPalette(formState.color).fg }}>
                  <AppIcon name="other" size={14} />
                </span>
                <span>Color</span>
              </span>
              <span className={`picker-chevron ${showColorPicker ? "open" : ""}`}>▾</span>
            </button>
            {showColorPicker ? (
              <div className="picker-options-grid colors">
                {THEME_COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`picker-option-btn ${formState.color === color ? "selected" : ""}`}
                    onClick={() => setFormState((prev) => ({ ...prev, color }))}
                  >
                    <span className="preview-dot" style={{ background: getIconPalette(color).bg, color: getIconPalette(color).fg }}>
                      <AppIcon name="other" size={14} />
                    </span>
                    <span>{color}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="picker-toggle-btn"
              onClick={() => {
                setShowCurrencyPicker((prev) => !prev);
                setShowIconPicker(false);
                setShowColorPicker(false);
              }}
            >
              <span className="picker-toggle-label">
                <span className="currency-toggle-preview">
                  {findCurrencyOption(formState.currencyCode)?.symbol ?? "¤"}{" "}
                  <strong>{formState.currencyCode}</strong>
                  <span className="currency-toggle-name">
                    {findCurrencyOption(formState.currencyCode)?.name ?? "Currency"}
                  </span>
                </span>
              </span>
              <span className={`picker-chevron ${showCurrencyPicker ? "open" : ""}`}>▾</span>
            </button>
            {showCurrencyPicker ? (
              <div className="currency-picker-panel">
                <input
                  type="search"
                  className="currency-search"
                  placeholder="Search code, name, symbol…"
                  value={currencySearch}
                  onChange={(event) => setCurrencySearch(event.target.value)}
                  autoComplete="off"
                />
                <div className="picker-options-grid currency-list">
                  {filteredCurrencies.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className={`picker-option-btn currency-row ${formState.currencyCode === c.code ? "selected" : ""}`}
                      onClick={() => {
                        setFormState((prev) => ({ ...prev, currencyCode: c.code }));
                        setShowCurrencyPicker(false);
                        setCurrencySearch("");
                      }}
                    >
                      <span className="currency-row-symbol">{c.symbol}</span>
                      <span className="currency-row-meta">
                        <span className="currency-row-code">{c.code}</span>
                        <span className="currency-row-name">{c.name}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {!editingId ? (
              <label>
                Initial balance ({findCurrencyOption(formState.currencyCode)?.symbol ?? ""} major units)
                <input
                  inputMode="decimal"
                  value={formState.initialBalanceBase}
                  onChange={(event) =>
                    setFormState((prev) => ({ ...prev, initialBalanceBase: sanitizeDecimalInput(event.target.value) }))
                  }
                  placeholder="0.00"
                />
              </label>
            ) : null}
            <label>
              Goal (optional)
              <input
                value={formState.goal}
                onChange={(event) => setFormState((prev) => ({ ...prev, goal: event.target.value }))}
              />
            </label>
            {editingId ? (
              <button type="button" className="account-delete-btn" onClick={() => void onDeleteAccount()}>
                Delete account
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function formatMinor(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valueMinor / 100);
}

function splitIconAndColor(iconValue: string) {
  const [icon, color] = iconValue.split("|");
  return [icon || "wallet", color || "blue"] as const;
}

/** Only digits and at most one "."; max 2 digits after "." */
function sanitizeDecimalInput(raw: string): string {
  let out = "";
  let dotSeen = false;
  let fracCount = 0;
  for (const ch of raw) {
    if (ch >= "0" && ch <= "9") {
      if (dotSeen && fracCount >= 2) continue;
      out += ch;
      if (dotSeen) fracCount += 1;
    } else if (ch === "." && !dotSeen) {
      out += ".";
      dotSeen = true;
    }
  }
  return out;
}

function parseBaseAmountToMinor(input: string): number {
  const t = input.trim();
  if (t === "" || t === ".") return 0;
  const [intRaw, fracRaw = ""] = t.split(".");
  const intDigits = intRaw.replace(/\D/g, "") || "0";
  const fracDigits = (fracRaw.replace(/\D/g, "") + "00").slice(0, 2);
  const whole = Number.parseInt(intDigits, 10);
  const frac = Number.parseInt(fracDigits, 10);
  return whole * 100 + frac;
}

