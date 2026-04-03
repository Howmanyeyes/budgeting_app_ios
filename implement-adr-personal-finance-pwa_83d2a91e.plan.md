---
name: implement-adr-personal-finance-pwa
overview: Turn the ADR for the offline-first personal finance PWA into a concrete, staged implementation plan for the MVP.
todos:
  - id: bootstrap-project
    content: Bootstrap Vite React + TypeScript PWA shell with routing and manifest
    status: pending
  - id: implement-domain-model
    content: Implement domain entities, value objects, and core money/balance rules per ADR
    status: pending
  - id: infra-persistence
    content: Implement IndexedDB/Dexie persistence layer and repositories
    status: pending
  - id: app-use-cases
    content: Implement application-layer use cases for accounts, transactions, categories, settings, export
    status: pending
  - id: ui-core-screens
    content: Implement core UI screens for accounts, transactions, categories, settings, and export with fast entry UX
    status: pending
  - id: currencies-rates
    content: Add currency handling, exchange rate provider, and conversion logic
    status: pending
  - id: export-csv-xlsx
    content: Implement CSV/XLSX export feature with simple report format
    status: pending
  - id: attachments-and-polish
    content: Add attachments support and final PWA performance/offline robustness polish
    status: pending
isProject: false
---

## Goal

Turn the high-level ADR for the offline-first personal finance PWA into a concrete, staged plan for implementing the MVP in this repo, optimized for a backend-oriented developer using AI.

## Overall approach

- **Stack**: Use **React + Vite + TypeScript** for a simple, well-documented SPA-style PWA.
- **Architecture**: Enforce the ADR’s **layered architecture**: `ui` (React), `app` (use cases/services), `domain` (entities + business rules), `infrastructure` (storage, exports, network).
- **Persistence**: Use **IndexedDB via Dexie** (or a similar light wrapper) as the primary local store; wrap it in repository interfaces so it can be swapped later.
- **Offline-first**: Implement as a PWA with service worker, app shell caching, and careful separation between online-only features (rates) and core offline flows.
- **Delivery**: Build incrementally by vertical slices (accounts → basic transactions → categories → currencies → export → settings), keeping domain and storage stable.

## Directory & layering plan

- **Top-level project setup**
  - Initialize Vite React + TypeScript project.
  - Configure TypeScript paths for clean imports (e.g., `@ui`, `@app`, `@domain`, `@infra`).
  - Add ESLint + Prettier with simple, strict-enough rules.
- **Core source layout** (under `src/`):
  - `src/domain/`
    - `entities/` – `Account.ts`, `Category.ts`, `Transaction.ts`, `ExchangeRate.ts`, `Settings.ts`, `Attachment.ts`.
    - `valueObjects/` – `Money.ts` (minor units, no floats), `CurrencyCode.ts`, `TransactionType.ts`, etc.
    - `services/` – pure functions/services for balance updates, category rename snapshotting, rate application.
    - `errors/` – domain-level error types.
  - `src/app/`
    - `useCases/` – `CreateAccount`, `UpdateAccount`, `RecordExpense`, `RecordIncome`, `RecordTransfer`, `RecordAdjustment`, `RenameCategory`, `DeleteCategory`, `ExportOperations`, `UpdateSettings`, etc.
    - `state/` – app-level stores/hooks to expose read models to UI (e.g. React context or Zustand/Redux-like store).
    - `dto/` – DTOs and mappers between domain entities and persistence/transport models.
  - `src/infra/`
    - `persistence/` – IndexedDB/Dexie schema and repositories for each aggregate (accounts, categories, transactions, exchangeRates, settings, attachments).
    - `export/` – CSV + XLSX export implementations.
    - `network/` – currency quote fetcher + adapter for one external API.
    - `pwa/` – service worker registration, app shell caching configuration, manifest.
  - `src/ui/`
    - `components/` – small reusable pieces (buttons, inputs, lists, chips, modals).
    - `screens/` – `AccountsScreen`, `AccountDetailsScreen`, `NewTransactionScreen`, `TransactionsListScreen`, `CategoriesScreen`, `SettingsScreen`, `ExportScreen`.
    - `layout/` – navigation shell and mobile-friendly layout scaffolding.
    - `theme/` – light/dark theme tokens, typography, spacing; basic CSS system (CSS modules or Tailwind, but keep it simple).

## Stage 1 – Project bootstrap & PWA shell

- **Scaffold project**
  - Create Vite React + TypeScript app.
  - Configure mobile-first viewport, base fonts, zero/low global styles.
  - Add basic routing (React Router or simple tabbed navigation) for MVP screens.
- **PWA setup**
  - Configure `manifest.json` with app name, icons, iPhone-friendly display options.
  - Integrate service worker (either Vite plugin PWA or manual SW) for app shell caching.
  - Ensure install prompt works on iOS Safari (home-screen installation).
- **Base UI shell**
  - Implement bottom or top navigation suited for iPhone: Accounts, Transactions, Categories, Settings, Export.
  - Create placeholder screens for each main area.

## Stage 2 – Domain model & money handling

- **Define domain entities as per ADR**
  - Implement `Account`, `Category`, `Transaction` (with subtypes expense/income/transfer/adjustment), `ExchangeRate`, `Settings`, `Attachment` with exact fields and invariants from the ADR.
  - Implement value objects for `Money` (minor units) and `CurrencyCode`, avoiding floats.
- **Business rules**
  - Implement pure functions/services for:
    - Applying transactions to accounts (update explicit `currentBalanceMinor`).
    - Reversing balance effects when editing/deleting transactions.
    - Modeling transfer as single transaction that touches two accounts atomically.
    - Category snapshot handling (store display name/icon, future rename history hooks).
    - Currency conversion rules (rate snapshots, `auto` vs `manual_override`, `conversionMode`).
- **Testing & validation**
  - Add unit tests (or at least Jest/Vitest setup) for domain functions, especially money math and balance updating.

## Stage 3 – Infrastructure: local persistence & repositories

- **IndexedDB schema**
  - Design Dexie/IndexedDB tables mirroring domain entities but optimized for reads:
    - `accounts`, `categories`, `transactions`, `exchangeRates`, `settings`, `attachments`.
  - Define versioned schema to allow future migrations.
- **Repositories**
  - Implement repository interfaces in `domain` or `app` (e.g., `AccountRepository`, `TransactionRepository`, etc.).
  - Implement concrete IndexedDB repositories in `infra/persistence` that satisfy those interfaces.
  - Ensure all writes are transactional where needed (e.g., transfer updates two accounts + one transaction atomically) using Dexie transactions.
- **Bootstrapping default data**
  - On first install, seed default categories, settings, and maybe one example account if ADR allows.

## Stage 4 – Application layer: use cases & state management

- **Use case services**
  - Implement `CreateAccount`, `UpdateAccount`, `ArchiveAccount` (if used), `SetDefaultAccount`.
  - Implement transaction flows: `RecordExpense`, `RecordIncome`, `RecordTransfer`, `RecordAdjustment`, plus `EditTransaction`, `DeleteTransaction` with correct balance reversals.
  - Implement category management: `CreateCategory`, `RenameCategory` (with snapshot/rename history support), `DeleteCategory` (soft delete from lists but keep old snapshot on transactions).
  - Implement `UpdateSettings` and `LoadSettings`.
- **State exposure to UI**
  - Implement app-level store/context exposing:
    - List of accounts + derived total per base currency.
    - List of recent transactions with category/account snapshots.
    - List of categories grouped by kind.
    - Current settings and theme.
  - Keep store as a thin layer over repositories + use cases, not a second source of truth.

## Stage 5 – UI: accounts & basic navigation

- **Accounts screen**
  - Show list of accounts with name, icon, currency, and `currentBalanceMinor` formatted.
  - Support marking one account as default.
  - Provide quick entry to create/edit account (name, icon, currency, initial balance, goal).
- **Account details / transactions entry entry-point**
  - When tapping an account, show recent transactions for that account and a prominent “Add” FAB or toolbar.
- **Visual & UX polish for iPhone**
  - Tune typography and hit targets for thumb use.
  - Respect safe areas (notches, bottom home bar).

## Stage 6 – UI: fast transaction entry (core MVP)

- **Quick-entry transaction form**
  - Single screen or modal with tabs/buttons for `Expense`, `Income`, `Transfer`, `Adjustment`.
  - Design for **low interaction cost**: preselect default account and category when possible, big numeric keypad for amount.
- **Expense & income flows**
  - Amount keypad with currency displayed.
  - Category picker grid with icons; remember last used category.
  - Optional comment and attachment.
  - Optional alternative input currency if needed by ADR.
- **Transfer flow**
  - Two account selectors (from/to), defaulting from current account.
  - User enters outgoing amount; incoming amount auto-calculated from latest rate with override option.
- **Adjustment flow**
  - Option to set new balance or delta; normalize to ADR’s `deltaMinor` + `resultingBalanceMinor` in app layer.
- **Transaction list**
  - Recent transactions list with clear visual differentiation of types and categories, using snapshot names/icons.

## Stage 7 – Categories management UI

- **Categories screen**
  - Show default + user-defined categories grouped by `expense`/`income`/`universal`.
  - Allow creating new categories (name, icon, kind).
  - Support rename and delete, complying with snapshot rules (transactions keep previous labels via stored snapshot fields).
- **Safety UX**
  - Confirmation dialogs for delete.
  - Info text that deleting category doesn’t remove historical transactions.

## Stage 8 – Currencies, exchange rates, and conversion

- **Settings & currency config**
  - In settings, allow choosing base currency and per-account currency on account forms.
  - Show when rate is stale if ADR requires.
- **Exchange rate provider**
  - Implement an `ExchangeRateProvider` in `infra/network` calling a free API when online.
  - Cache latest rates in local store; mark them stale after configured TTL.
- **Application logic**
  - Use stored rates when computing transfers or cross-currency expenses/incomes.
  - Store rate snapshots in transactions when conversion is used.
- **UI indicators**
  - Show last rate update time and “stale” indicator in relevant screens.

## Stage 9 – Export to CSV/XLSX

- **Export infrastructure**
  - Implement CSV export using pure TypeScript (string building + `Blob` download).
  - Implement XLSX using a small library like `xlsx` with a single simple sheet.
- **Export application logic**
  - Implement `ExportOperations` use case that:
    - Loads transactions + necessary account/category snapshots.
    - Maps them to flat rows with all needed fields.
    - Hands data to CSV/XLSX adapters.
- **Export UI**
  - `ExportScreen` with buttons “Export CSV” and “Export XLSX”.
  - Allow choosing basic filters (date range, account) if still within ADR scope; otherwise start with full export.

## Stage 10 – Settings, localization, and theming

- **Settings UI**
  - Implement settings screen with:
    - Language selector (at least English + Russian).
    - Theme selector (light/dark, default dark per ADR).
    - Base currency selector.
    - Default account selector.
    - Update notification preference (local-only for now).
- **Localization**
  - Add simple i18n framework (e.g., `i18next` or a tiny homegrown dictionary system).
  - Externalize all user-facing strings and provide RU/EN translations.
- **Theming**
  - Implement theme tokens and CSS variables for colors, spacing, typography.
  - Ensure dark theme is default and looks good on OLED iPhones (true blacks or near-black, good contrast).

## Stage 11 – Attachments (receipt photos)

- **Storage strategy**
  - Use `File`/`Blob` support and either:
    - store blobs in IndexedDB (if small/rare), or
    - store references and rely on browser-managed object URLs.
  - Implement `AttachmentRepository` with reference from `Transaction`.
- **UI integration**
  - Allow attaching photos from camera/roll on transaction forms.
  - Basic gallery/viewer for attachments within transaction details.

## Stage 12 – PWA polishing, performance, and robustness

- **Startup & performance**
  - Lazy-load non-critical screens.
  - Ensure initial bundle is small (code splitting, minimal dependencies).
- **Error handling**
  - Implement a simple global error boundary in React.
  - Provide user-friendly messages for storage quota issues, unavailability of IndexedDB, or failed rate fetches.
- **Offline behavior checks**
  - Test all core flows offline: open app, view accounts/transactions, add/edit/delete operations, export existing data.

## Stage 13 – Testing, migration, and future-proofing hooks

- **Testing**
  - Add tests for critical domain rules and application use cases (balance updates, transfer math, category rename snapshots, export mapping).
- **Migration hooks**
  - Version IndexedDB schema with clear migration functions.
  - Keep domain models decoupled from storage representations to ease future sync/backup implementations.
- **Extensibility notes**
  - Document extension points for future: RBAC, sync to backend, multi-user accounts, encryption at rest.

## Implementation strategy

- Implement **vertical slices** in order of user value: Accounts + Settings → Transaction entry → Categories → Currencies & rates → Export → Attachments & polish.
- Keep ADR open while working and treat this plan as the concrete, stepwise mapping from ADR sections to code structure and features.
- Regularly verify that new features respect non-functional requirements: offline-first, local persistence, fast startup, and no float-based money math.

