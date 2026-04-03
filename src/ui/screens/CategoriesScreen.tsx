import { arc } from "d3-shape";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { CategoryKind } from "@domain/index";
import { useAppContext } from "@ui/app/AppProvider";
import { AppIcon, getIconPalette, iconOptions, THEME_COLOR_OPTIONS } from "@ui/components/AppIcon";
import "./CategoriesScreen.css";

type Mode = "expense" | "income";

export function CategoriesScreen() {
  const ENTRY_ANIMATION_MS = 180;
  const SWIPE_THRESHOLD_PX = 40;
  const [searchParams] = useSearchParams();
  const preselectedAccountId = searchParams.get("accountId");
  const { loading, model, useCases, refresh } = useAppContext();
  const [mode, setMode] = useState<Mode>("expense");
  const [activeCategoryId, setActiveCategoryId] = useState<string>();
  const [selectedAccountId, setSelectedAccountId] = useState<string>(preselectedAccountId ?? "");
  const [expression, setExpression] = useState("0");
  const [comment, setComment] = useState("");
  const [occurredAt, setOccurredAt] = useState(getNowLocalDateTime());
  const [showCreate, setShowCreate] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("other");
  const [newCategoryColor, setNewCategoryColor] = useState("blue");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [isEntryClosing, setIsEntryClosing] = useState(false);
  const closeEntryTimerRef = useRef<number>();
  const [isCreateClosing, setIsCreateClosing] = useState(false);
  const closeCreateTimerRef = useRef<number>();
  const [viewedMonth, setViewedMonth] = useState(() => startOfMonth(new Date()));
  const [activeSubPage, setActiveSubPage] = useState<0 | 1>(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchDeltaXRef = useRef(0);
  const [editingCategoryId, setEditingCategoryId] = useState<string>();
  const [categoryContextMenuId, setCategoryContextMenuId] = useState<string | null>(null);
  const categoryLongPressTimerRef = useRef<number>();
  const categorySuppressTapRef = useRef(false);

  const cancelPendingCreateClose = () => {
    if (closeCreateTimerRef.current) {
      window.clearTimeout(closeCreateTimerRef.current);
      closeCreateTimerRef.current = undefined;
    }
  };

  const selectedAccount =
    model.accounts.find((item) => item.id === selectedAccountId) ??
    model.accounts.find((item) => item.id === preselectedAccountId) ??
    model.accounts.find((item) => item.isDefault) ??
    model.accounts[0];

  const categories = useMemo(
    () =>
      model.categories.filter((item) => {
        if (mode === "expense") {
          return item.kind === "expense" || item.kind === "universal";
        }
        return item.kind === "income" || item.kind === "universal";
      }),
    [model.categories, mode]
  );

  const totalsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const category of categories) {
      map.set(category.id, 0);
    }
    const selectedMonth = viewedMonth.getMonth();
    const selectedYear = viewedMonth.getFullYear();
    for (const transaction of model.transactions) {
      const date = new Date(transaction.occurredAt);
      if (date.getMonth() !== selectedMonth || date.getFullYear() !== selectedYear) continue;
      if (mode === "expense" && transaction.type === "expense") {
        const key = transaction.categoryId ?? "uncategorized";
        map.set(key, (map.get(key) ?? 0) + transaction.accountCurrencyAmountMinor);
      }
      if (mode === "income" && transaction.type === "income") {
        const key = transaction.categoryId ?? "uncategorized";
        map.set(key, (map.get(key) ?? 0) + transaction.accountCurrencyAmountMinor);
      }
    }
    return map;
  }, [categories, model.transactions, mode, viewedMonth]);
  const monthExpenseMinor = useMemo(() => {
    const selectedMonth = viewedMonth.getMonth();
    const selectedYear = viewedMonth.getFullYear();
    return model.transactions.reduce((acc, transaction) => {
      if (transaction.type !== "expense") return acc;
      const date = new Date(transaction.occurredAt);
      if (date.getMonth() !== selectedMonth || date.getFullYear() !== selectedYear) return acc;
      return acc + transaction.accountCurrencyAmountMinor;
    }, 0);
  }, [model.transactions, viewedMonth]);
  const monthIncomeMinor = useMemo(() => {
    const selectedMonth = viewedMonth.getMonth();
    const selectedYear = viewedMonth.getFullYear();
    return model.transactions.reduce((acc, transaction) => {
      if (transaction.type !== "income") return acc;
      const date = new Date(transaction.occurredAt);
      if (date.getMonth() !== selectedMonth || date.getFullYear() !== selectedYear) return acc;
      return acc + transaction.accountCurrencyAmountMinor;
    }, 0);
  }, [model.transactions, viewedMonth]);

  const computedMinor = useMemo(() => evaluateExpression(expression), [expression]);

  const saveEntry = async () => {
    if (!useCases || !selectedAccount || !activeCategoryId || computedMinor <= 0) return;
    try {
      if (mode === "expense") {
        await useCases.recordExpense({
          accountId: selectedAccount.id,
          amountMinor: computedMinor,
          categoryId: activeCategoryId,
          comment: comment || undefined,
          occurredAt: toIsoFromLocalDateTime(occurredAt)
        });
      } else {
        await useCases.recordIncome({
          accountId: selectedAccount.id,
          amountMinor: computedMinor,
          categoryId: activeCategoryId,
          comment: comment || undefined,
          occurredAt: toIsoFromLocalDateTime(occurredAt)
        });
      }
      await refresh();
      closeEntry();
    } catch {
      // Keep entry open on failure.
    }
  };

  const saveNewCategory = async () => {
    if (!useCases || !newCategoryName.trim()) return;
    const edited = editingCategoryId ? model.categories.find((c) => c.id === editingCategoryId) : undefined;
    const kind: CategoryKind = edited?.kind ?? (mode === "expense" ? "expense" : "income");
    await useCases.upsertCategory({
      id: editingCategoryId,
      name: newCategoryName.trim(),
      icon: `${newCategoryIcon}|${newCategoryColor}`,
      kind
    });
    await refresh();
    setNewCategoryName("");
    setNewCategoryIcon("other");
    setNewCategoryColor("blue");
    setEditingCategoryId(undefined);
    setShowIconPicker(false);
    setShowColorPicker(false);
    closeCreate();
  };

  const startCategoryLongPress = (categoryId: string) => {
    if (categoryLongPressTimerRef.current) {
      window.clearTimeout(categoryLongPressTimerRef.current);
    }
    categoryLongPressTimerRef.current = window.setTimeout(() => {
      categoryLongPressTimerRef.current = undefined;
      categorySuppressTapRef.current = true;
      setCategoryContextMenuId(categoryId);
    }, 550);
  };

  const endCategoryLongPress = () => {
    if (categoryLongPressTimerRef.current) {
      window.clearTimeout(categoryLongPressTimerRef.current);
      categoryLongPressTimerRef.current = undefined;
    }
  };

  const openEditCategoryFromMenu = (categoryId: string) => {
    const cat = model.categories.find((c) => c.id === categoryId);
    if (!cat) return;
    cancelPendingCreateClose();
    setEditingCategoryId(categoryId);
    setNewCategoryName(cat.name);
    setNewCategoryIcon(getCategoryIconName(cat.icon));
    setNewCategoryColor(resolvePickerColorFromCategoryIcon(cat.icon, cat.id));
    setShowIconPicker(false);
    setShowColorPicker(false);
    setCategoryContextMenuId(null);
    setIsCreateClosing(false);
    setShowCreate(true);
  };

  const deleteCategoryFromMenu = async (categoryId: string) => {
    if (!useCases) return;
    if (!window.confirm("Delete this category? Past transactions keep the saved label.")) return;
    setCategoryContextMenuId(null);
    try {
      await useCases.deleteCategory(categoryId);
      await refresh();
    } catch {
      // ignore
    }
  };

  const openEntry = (categoryId: string) => {
    if (closeEntryTimerRef.current) {
      window.clearTimeout(closeEntryTimerRef.current);
      closeEntryTimerRef.current = undefined;
    }
    setIsEntryClosing(false);
    setActiveCategoryId(categoryId);
    setExpression("0");
    setComment("");
    setOccurredAt(getNowLocalDateTime());
  };

  const closeEntry = () => {
    if (!activeCategoryId || isEntryClosing) return;
    setIsEntryClosing(true);
    closeEntryTimerRef.current = window.setTimeout(() => {
      resetEntryDraft();
      setIsEntryClosing(false);
      closeEntryTimerRef.current = undefined;
    }, ENTRY_ANIMATION_MS);
  };

  useEffect(() => {
    return () => {
      if (closeEntryTimerRef.current) {
        window.clearTimeout(closeEntryTimerRef.current);
      }
      if (closeCreateTimerRef.current) {
        window.clearTimeout(closeCreateTimerRef.current);
      }
      if (categoryLongPressTimerRef.current) {
        window.clearTimeout(categoryLongPressTimerRef.current);
      }
    };
  }, []);

  const closeCreate = () => {
    if (!showCreate || isCreateClosing) return;
    setIsCreateClosing(true);
    closeCreateTimerRef.current = window.setTimeout(() => {
      setShowCreate(false);
      setIsCreateClosing(false);
      setEditingCategoryId(undefined);
      setShowIconPicker(false);
      setShowColorPicker(false);
      closeCreateTimerRef.current = undefined;
    }, ENTRY_ANIMATION_MS);
  };

  const resetEntryDraft = () => {
    setActiveCategoryId(undefined);
    setExpression("0");
    setComment("");
  };

  const appendKey = (key: string) => {
    setExpression((prev) => {
      if (prev === "0" && /[0-9]/.test(key)) {
        return key;
      }
      return `${prev}${key}`;
    });
  };

  const backspace = () => {
    setExpression((prev) => {
      if (prev.length <= 1) return "0";
      return prev.slice(0, -1);
    });
  };

  const moveMonth = (diff: number) => {
    setViewedMonth((prev) => shiftMonth(prev, diff));
  };
  const topSpent = getTopPanelAmountMeta(monthExpenseMinor);
  const topIncome = getTopPanelAmountMeta(monthIncomeMinor);
  const createColorPalette = getCreateColorPalette(newCategoryColor);
  const chartTotalMinor = mode === "expense" ? monthExpenseMinor : monthIncomeMinor;
  const chartItems = useMemo(() => {
    return categories
      .map((item) => {
        const token = getCategoryColorToken(item.icon, item.id);
        const palette = getIconPalette(token);
        return {
          id: item.id,
          name: item.name,
          valueMinor: Math.max(0, totalsByCategory.get(item.id) ?? 0),
          color: palette.fg
        };
      })
      .filter((item) => item.valueMinor > 0);
  }, [categories, totalsByCategory]);
  const categoryChart = useMemo(() => buildCategoryArcChart(chartItems), [chartItems]);
  const chartRing = categoryChart.track;
  const chartCenterAmountDisplay = useMemo(
    () => formatMinorForUi(chartTotalMinor, selectedAccount?.currencyCode ?? "RUB"),
    [chartTotalMinor, selectedAccount?.currencyCode]
  );

  if (loading) {
    return (
      <section>
        <h1>Categories</h1>
        <p>Loading...</p>
      </section>
    );
  }

  return (
    <section className="categories-screen">
      <header className="summary-panel">
        <div className="summary-left">
          <button type="button" className="month-nav-btn" onClick={() => moveMonth(-1)} aria-label="Previous month">
            <svg className="month-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7l7 7" />
            </svg>
          </button>
          <p className="month-label">{formatPanelMonthDate(viewedMonth)}</p>
          <button type="button" className="month-nav-btn" onClick={() => moveMonth(1)} aria-label="Next month">
            <svg className="month-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7l-7 7" />
            </svg>
          </button>
        </div>
        <button type="button" className="summary-center" onClick={() => setMode((prev) => (prev === "expense" ? "income" : "expense"))}>
          {mode === "expense" ? (
            <>
              <p className={`spent-total ${topSpent.sizeClass}`}>{topSpent.display}</p>
              <p className={`income-total is-secondary ${topIncome.sizeClass}`}>{topIncome.display}</p>
            </>
          ) : (
            <>
              <p className={`income-total ${topIncome.sizeClass}`}>{topIncome.display}</p>
              <p className={`spent-total is-secondary ${topSpent.sizeClass}`}>{topSpent.display}</p>
            </>
          )}
        </button>
        <button
          type="button"
          className="add-category-btn"
          onClick={() => {
            cancelPendingCreateClose();
            setIsCreateClosing(false);
            setEditingCategoryId(undefined);
            setNewCategoryName("");
            setNewCategoryIcon("other");
            setNewCategoryColor("blue");
            setShowCreate(true);
          }}
          aria-label="Add category"
        >
          <svg className="add-category-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </header>

      <div className="category-row">
        <div
          className="categories-subpages"
          onTouchStart={(event) => {
            touchStartXRef.current = event.touches[0]?.clientX ?? null;
            touchDeltaXRef.current = 0;
          }}
          onTouchMove={(event) => {
            if (touchStartXRef.current == null) return;
            const x = event.touches[0]?.clientX ?? touchStartXRef.current;
            touchDeltaXRef.current = x - touchStartXRef.current;
          }}
          onTouchEnd={() => {
            if (Math.abs(touchDeltaXRef.current) >= SWIPE_THRESHOLD_PX) {
              if (touchDeltaXRef.current < 0) {
                setActiveSubPage(1);
              } else {
                setActiveSubPage(0);
              }
            }
            touchStartXRef.current = null;
            touchDeltaXRef.current = 0;
          }}
        >
          <div className="categories-subpages-track" style={{ transform: activeSubPage === 0 ? "translateX(0%)" : "translateX(-50%)" }}>
            <div className="categories-subpage">
              <div className="category-row">
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="category-pill"
                    onPointerDown={() => startCategoryLongPress(item.id)}
                    onPointerUp={endCategoryLongPress}
                    onPointerLeave={endCategoryLongPress}
                    onPointerCancel={endCategoryLongPress}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setCategoryContextMenuId(item.id);
                    }}
                    onClick={() => {
                      if (categorySuppressTapRef.current) {
                        categorySuppressTapRef.current = false;
                        return;
                      }
                      openEntry(item.id);
                    }}
                  >
                    <span className="pill-name">{item.name}</span>
                    <span
                      className="pill-icon-wrap"
                      style={{
                        background: getIconPalette(getCategoryColorToken(item.icon, item.id)).bg,
                        color: getIconPalette(getCategoryColorToken(item.icon, item.id)).fg
                      }}
                    >
                      <AppIcon name={getCategoryIconName(item.icon)} size={24} />
                    </span>
                    <span className="pill-total">{formatMinorForUi(totalsByCategory.get(item.id) ?? 0, selectedAccount?.currencyCode ?? "RUB")}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="categories-subpage">
              <div className="category-chart-page">
                {categoryChart.arcs.length > 0 && chartRing ? (
                  <>
                    <div className="category-chart-visual">
                      <svg
                        className="category-chart-svg"
                        viewBox="0 0 280 280"
                        aria-hidden="true"
                        style={
                          {
                            ["--category-chart-segment-corner-radius"]: CATEGORY_CHART_SEGMENT_CORNER_RADIUS
                          } as React.CSSProperties
                        }
                      >
                        <g transform={`translate(${chartRing.cx}, ${chartRing.cy})`}>
                          <path d={chartRing.trackPath} className="category-chart-track" />
                          {categoryChart.arcs.map((a) => (
                            <path key={a.id} d={a.d} fill={a.color} className="category-chart-segment" />
                          ))}
                        </g>
                        <text x="140" y="122" textAnchor="middle" className="category-chart-center-label">
                          {mode === "expense" ? "Spent" : "Earned"}
                        </text>
                        <text
                          x="140"
                          y="158"
                          textAnchor="middle"
                          className={`category-chart-center-amount ${mode === "income" ? "is-income" : ""} ${getChartCenterAmountSizeClass(chartCenterAmountDisplay)}`}
                          {...getChartCenterAmountFitAttrs(chartCenterAmountDisplay)}
                        >
                          {chartCenterAmountDisplay}
                        </text>
                      </svg>
                    </div>
                    <ul className="category-chart-legend">
                      {categoryChart.legend.map((row) => (
                        <li key={row.id} className="category-chart-legend-row">
                          <span className="category-chart-swatch" style={{ background: row.color }} aria-hidden />
                          <span className="category-chart-legend-name">{row.name}</span>
                          <span className="category-chart-legend-meta">
                            <span className="category-chart-legend-pct">{row.percent}%</span>
                            <span className="category-chart-legend-amt">
                              {formatMinorForUi(row.valueMinor, selectedAccount?.currencyCode ?? "RUB")}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="category-chart-empty">No data for this month yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="subpage-dots" aria-label="Categories subpages">
        <button type="button" className={`dot ${activeSubPage === 0 ? "active" : ""}`} onClick={() => setActiveSubPage(0)} aria-label="Page 1" />
        <button type="button" className={`dot ${activeSubPage === 1 ? "active" : ""}`} onClick={() => setActiveSubPage(1)} aria-label="Page 2" />
      </div>

      {categoryContextMenuId ? (
        <div className="category-context-overlay" role="presentation" onClick={() => setCategoryContextMenuId(null)}>
          <div className="category-context-sheet" role="menu" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="category-context-item" role="menuitem" onClick={() => openEditCategoryFromMenu(categoryContextMenuId)}>
              Edit
            </button>
            <button
              type="button"
              className="category-context-item danger"
              role="menuitem"
              onClick={() => void deleteCategoryFromMenu(categoryContextMenuId)}
            >
              Delete
            </button>
          </div>
        </div>
      ) : null}

      {activeCategoryId ? (
        <div className={`entry-overlay ${isEntryClosing ? "is-closing" : ""}`} role="dialog" aria-modal="true" onClick={closeEntry}>
          <div className={`entry-sheet ${isEntryClosing ? "is-closing" : ""}`} onClick={(event) => event.stopPropagation()}>
            <div className="entry-header">
              <div>
                <small>From account</small>
                <button type="button" className="entry-category entry-picker-btn" onClick={() => setShowAccountPicker(true)}>
                  <span
                    className="entry-category-icon"
                    style={{
                      background: getIconPalette(selectedAccount?.id ?? "account").bg,
                      color: getIconPalette(selectedAccount?.id ?? "account").fg
                    }}
                  >
                    <AppIcon name={selectedAccount?.icon ?? "wallet"} />
                  </span>
                  <p>{selectedAccount?.name ?? "Account"}</p>
                </button>
              </div>
              <div>
                <small>Category</small>
                {(() => {
                  const activeCategory = categories.find((item) => item.id === activeCategoryId);
                  const activeColorToken = getCategoryColorToken(activeCategory?.icon ?? "", activeCategoryId ?? "active-category");
                  return (
                <div className="entry-category">
                  <span
                    className="entry-category-icon"
                    style={{
                      background: getIconPalette(activeColorToken).bg,
                      color: getIconPalette(activeColorToken).fg
                    }}
                  >
                    <AppIcon name={getCategoryIconName(activeCategory?.icon ?? "other")} />
                  </span>
                  <p>{activeCategory?.name}</p>
                </div>
                  );
                })()}
              </div>
            </div>

            <div className="calc-display-wrap">
              <div className="calc-display">{expression}</div>
            </div>
            <p className="calc-total">Total: {formatMinor(Math.max(0, computedMinor), selectedAccount?.currencyCode ?? "RUB")}</p>

            <div className="calc-grid">
              <button type="button" className="calc-key" onClick={() => appendKey("/")}>
                ÷
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("7")}>
                7
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("8")}>
                8
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("9")}>
                9
              </button>
              <button type="button" className="calc-key" onClick={backspace}>
                ⌫
              </button>

              <button type="button" className="calc-key" onClick={() => appendKey("*")}>
                ×
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("4")}>
                4
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("5")}>
                5
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("6")}>
                6
              </button>
              <button
                type="button"
                className="calc-key"
                onClick={() => {
                  setShowDatePicker(true);
                }}
              >
                📅
              </button>

              <button type="button" className="calc-key" onClick={() => appendKey("-")}>
                −
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("1")}>
                1
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("2")}>
                2
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("3")}>
                3
              </button>
              <button type="button" className="calc-key ok-key" onClick={() => void saveEntry()}>
                ✓
              </button>

              <button type="button" className="calc-key" onClick={() => appendKey("+")}>
                +
              </button>
              <button type="button" className="calc-key" onClick={() => undefined}>
                ₽
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey("0")}>
                0
              </button>
              <button type="button" className="calc-key" onClick={() => appendKey(".")}>
                ,
              </button>
            </div>
            <label>
              <input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Notes..." />
            </label>
            <p className="calendar-date">{formatDateForDisplay(occurredAt)}</p>

            {showDatePicker ? (
              <div className="date-picker-modal" onClick={() => setShowDatePicker(false)}>
                <div className="date-picker-card" onClick={(event) => event.stopPropagation()}>
                  <input
                    type="datetime-local"
                    value={occurredAt}
                    onChange={(event) => setOccurredAt(event.target.value)}
                  />
                  <button type="button" className="primary-btn" onClick={() => setShowDatePicker(false)}>
                    Done
                  </button>
                </div>
              </div>
            ) : null}

            {showAccountPicker ? (
              <div className="date-picker-modal" onClick={() => setShowAccountPicker(false)}>
                <div className="date-picker-card" onClick={(event) => event.stopPropagation()}>
                  {model.accounts.map((account) => (
                    <button
                      key={account.id}
                      type="button"
                      className="entry-picker-item"
                      onClick={() => {
                        setSelectedAccountId(account.id);
                        setShowAccountPicker(false);
                      }}
                    >
                      <span
                        className="entry-category-icon"
                        style={{
                          background: getIconPalette(account.id).bg,
                          color: getIconPalette(account.id).fg
                        }}
                      >
                        <AppIcon name={account.icon} />
                      </span>
                      <span>{account.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showCreate ? (
        <div className={`entry-overlay ${isCreateClosing ? "is-closing" : ""}`} role="dialog" aria-modal="true" onClick={closeCreate}>
          <div className={`entry-sheet ${isCreateClosing ? "is-closing" : ""}`} onClick={(event) => event.stopPropagation()}>
            <div className="create-header">
              <h3>{editingCategoryId ? "Edit category" : "New category"}</h3>
              <button type="button" className="primary-btn" onClick={() => void saveNewCategory()} disabled={!newCategoryName.trim()}>
                {editingCategoryId ? "Save" : "Create"}
              </button>
            </div>
            <label>
              Name
              <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} />
            </label>
            <button
              type="button"
              className="create-picker-toggle"
              onClick={() => {
                setShowIconPicker((prev) => !prev);
                setShowColorPicker(false);
              }}
            >
              <span className="create-picker-label">
                <span className="pill-icon-wrap small" style={{ background: createColorPalette.bg, color: createColorPalette.fg }}>
                  <AppIcon name={newCategoryIcon} size={20} />
                </span>
                <span>Icon</span>
              </span>
              <span className={`create-chevron ${showIconPicker ? "open" : ""}`}>▾</span>
            </button>
            {showIconPicker ? (
              <div className="create-scroll-grid">
                {iconOptions.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    className={`create-option-btn ${newCategoryIcon === icon ? "selected" : ""}`}
                    onClick={() => setNewCategoryIcon(icon)}
                  >
                    <span className="pill-icon-wrap small" style={{ background: createColorPalette.bg, color: createColorPalette.fg }}>
                      <AppIcon name={icon} size={20} />
                    </span>
                    <span>{icon}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="create-picker-toggle"
              onClick={() => {
                setShowColorPicker((prev) => !prev);
                setShowIconPicker(false);
              }}
            >
              <span className="create-picker-label">
                <span className="create-color-dot" style={{ background: createColorPalette.bg, color: createColorPalette.fg }}>
                  <AppIcon name="other" size={14} />
                </span>
                <span>Color</span>
              </span>
              <span className={`create-chevron ${showColorPicker ? "open" : ""}`}>▾</span>
            </button>
            {showColorPicker ? (
              <div className="create-scroll-grid colors">
                {THEME_COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`create-option-btn color ${newCategoryColor === color ? "selected" : ""}`}
                    onClick={() => setNewCategoryColor(color)}
                  >
                    <span className="create-color-dot" style={{ background: getCreateColorPalette(color).bg, color: getCreateColorPalette(color).fg }}>
                      <AppIcon name="other" size={14} />
                    </span>
                    <span>{color}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <div className="create-preview">
              <span className="pill-icon-wrap" style={{ background: createColorPalette.bg, color: createColorPalette.fg }}>
                <AppIcon name={newCategoryIcon} size={24} />
              </span>
              <p>{newCategoryName.trim() || "Preview"}</p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function evaluateExpression(input: string): number {
  const safe = input.replace(",", ".").trim();
  if (!safe) return 0;
  if (!/^[0-9+\-*/().\s]+$/.test(safe)) return 0;
  try {
    const result = Number(Function(`"use strict"; return (${safe});`)());
    if (!Number.isFinite(result)) return 0;
    return Math.round(result * 100);
  } catch {
    return 0;
  }
}

function formatMinor(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valueMinor / 100);
}

function formatMinorForUi(valueMinor: number, currencyCode: string) {
  const maxDisplayMinor = 999_999_999; // 9 999 999,99
  if (Math.abs(valueMinor) > maxDisplayMinor) {
    return `${formatMinor(Math.sign(valueMinor || 1) * maxDisplayMinor, currencyCode)}...`;
  }
  return formatMinor(valueMinor, currencyCode);
}

/** SVG center amount: smaller font when formatted string is long (fits inside donut hole). */
function getChartCenterAmountSizeClass(display: string) {
  const len = display.replace(/\s/g, "").length;
  if (len >= 22) return "chart-center-amt--2xs";
  if (len >= 18) return "chart-center-amt--xs";
  if (len >= 14) return "chart-center-amt--sm";
  if (len >= 11) return "chart-center-amt--md";
  return "";
}

/** Squeeze very long amounts into inner ring width (viewBox user units). */
function getChartCenterAmountFitAttrs(display: string) {
  const len = display.replace(/\s/g, "").length;
  if (len < 17) return {};
  return { textLength: 152, lengthAdjust: "spacingAndGlyphs" as const };
}

function getTopPanelAmountMeta(valueMinor: number): { display: string; sizeClass: string } {
  const abs = Math.abs(valueMinor);
  const integerDigits = Math.floor(abs / 100).toString().length;
  const maxTopMinor = 99_999_999; // 999 999,99
  if (abs > maxTopMinor) {
    return {
      display: `${formatMinor(Math.sign(valueMinor || 1) * maxTopMinor, "RUB")}...`,
      sizeClass: "amount-overflow"
    };
  }
  if (integerDigits <= 4) {
    return { display: formatMinor(valueMinor, "RUB"), sizeClass: "amount-digits-4" };
  }
  if (integerDigits === 5) {
    return { display: formatMinor(valueMinor, "RUB"), sizeClass: "amount-digits-5" };
  }
  return { display: formatMinor(valueMinor, "RUB"), sizeClass: "amount-digits-6" };
}

function getCategoryIconName(value: string) {
  const raw = (value.split("|")[0] ?? "").trim();
  if (!raw) return "other";
  return (iconOptions as readonly string[]).includes(raw) ? raw : "other";
}

function getCategoryColorToken(value: string, fallback: string) {
  const parts = value.split("|");
  return parts[1] || fallback;
}

/** Matches list/chart color logic so edit form shows the same swatch as the category row (legacy icons had no "|color"). */
function resolvePickerColorFromCategoryIcon(icon: string, categoryId: string): string {
  const parts = icon.split("|");
  const rawSecond = parts[1]?.trim() ?? "";
  const lowered = rawSecond.toLowerCase();
  if (lowered && (THEME_COLOR_OPTIONS as readonly string[]).includes(lowered)) {
    return lowered;
  }
  const tokenForPalette = rawSecond || categoryId;
  const current = getIconPalette(tokenForPalette);
  for (const name of THEME_COLOR_OPTIONS) {
    const ref = getIconPalette(name);
    if (ref.fg === current.fg && ref.bg === current.bg) return name;
  }
  return "blue";
}

function getCreateColorPalette(token: string) {
  return getIconPalette(token);
}

interface RingChartItem {
  id: string;
  name: string;
  valueMinor: number;
  color: string;
}

/**
 * Donut ring (SVG viewBox 0 0 280 280).
 * Segments use d3.arc with cornerRadius: each of the four corners of the annular sector is rounded (not just stroke caps).
 * Adjust CATEGORY_CHART_SEGMENT_CORNER_RADIUS — d3 clamps it by ring thickness and sector angle.
 */
const CATEGORY_CHART_CX = 140;
const CATEGORY_CHART_CY = 140;
const CATEGORY_CHART_R_INNER = 86;
const CATEGORY_CHART_R_OUTER = 122;
/** Radius of every rounded corner on a segment (same value for all four corners). SVG user units. */
const CATEGORY_CHART_SEGMENT_CORNER_RADIUS = 6;

interface SegmentAngleDatum {
  startDeg: number;
  endDeg: number;
}

function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

/** d3.arc angles: accessor returns radians such that (accessor − π/2) matches our degrees from −90° = top. */
function segmentArcGenerator(rInner: number, rOuter: number, cornerRadius: number) {
  return arc<SegmentAngleDatum>()
    .innerRadius(rInner)
    .outerRadius(rOuter)
    .cornerRadius(cornerRadius)
    .startAngle((d: SegmentAngleDatum) => degToRad(d.startDeg + 90))
    .endAngle((d: SegmentAngleDatum) => degToRad(d.endDeg + 90));
}

function buildCategoryArcChart(items: RingChartItem[]) {
  const cx = CATEGORY_CHART_CX;
  const cy = CATEGORY_CHART_CY;
  const rInner = CATEGORY_CHART_R_INNER;
  const rOuter = CATEGORY_CHART_R_OUTER;
  const cornerRadius = CATEGORY_CHART_SEGMENT_CORNER_RADIUS;
  const GAP_DEG = 1.5;
  const total = items.reduce((sum, item) => sum + item.valueMinor, 0);
  if (!total) {
    return {
      arcs: [] as Array<{ id: string; d: string; color: string }>,
      track: null as null | { cx: number; cy: number; trackPath: string },
      legend: [] as Array<{ id: string; name: string; percent: string; valueMinor: number; color: string }>
    };
  }
  const MIN_VISIBLE_RATIO = 0.02;
  let visibleItems = items.filter((item) => item.valueMinor / total >= MIN_VISIBLE_RATIO);
  if (visibleItems.length === 0 && items.length > 0) {
    visibleItems = [items.reduce((max, item) => (item.valueMinor > max.valueMinor ? item : max), items[0]!)];
  }
  const visibleTotal = visibleItems.reduce((sum, item) => sum + item.valueMinor, 0);
  const n = visibleItems.length;
  const availableDeg = n <= 1 ? 360 : 360 - n * GAP_DEG;

  const gen = segmentArcGenerator(rInner, rOuter, cornerRadius);
  const trackGen = arc<SegmentAngleDatum>()
    .innerRadius(rInner)
    .outerRadius(rOuter)
    .cornerRadius(0)
    .startAngle(() => 0)
    .endAngle(() => 2 * Math.PI);

  const trackPath = trackGen({ startDeg: 0, endDeg: 0 }) ?? "";
  const track = { cx, cy, trackPath };

  const arcs: Array<{ id: string; d: string; color: string }> = [];
  let cursor = -90;
  for (let i = 0; i < visibleItems.length; i++) {
    const item = visibleItems[i]!;
    const ratio = item.valueMinor / visibleTotal;
    const segDeg = ratio * availableDeg;
    const startDeg = cursor + (i > 0 ? GAP_DEG : 0);
    const endDeg = startDeg + segDeg;
    cursor = endDeg;
    const datum: SegmentAngleDatum = { startDeg, endDeg };
    const d = gen(datum) ?? "";
    arcs.push({ id: item.id, color: item.color, d });
  }

  const legend = [...visibleItems]
    .sort((a, b) => b.valueMinor - a.valueMinor)
    .map((item) => ({
      id: item.id,
      name: item.name,
      percent: ((item.valueMinor / total) * 100).toFixed(0),
      valueMinor: item.valueMinor,
      color: item.color
    }));

  return { arcs, track, legend };
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date: Date, diff: number) {
  return new Date(date.getFullYear(), date.getMonth() + diff, 1);
}

function formatPanelMonthDate(date: Date) {
  const now = new Date();
  const day = isSameMonth(date, now) ? now.getDate() : "";
  const month = new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(date).toUpperCase();
  return day ? `${day} ${month} ${date.getFullYear()}` : `${month} ${date.getFullYear()}`;
}

function isSameMonth(first: Date, second: Date) {
  return first.getMonth() === second.getMonth() && first.getFullYear() === second.getFullYear();
}

function getNowLocalDateTime() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function toIsoFromLocalDateTime(localDateTime: string) {
  return new Date(localDateTime).toISOString();
}

function formatDateForDisplay(localDateTime: string) {
  const date = new Date(localDateTime);
  return date.toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

