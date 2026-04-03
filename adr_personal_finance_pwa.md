# ADR-001: Architecture for an Offline-First Personal Finance PWA for iPhone

- **Status:** Accepted for MVP
- **Date:** 2026-03-31
- **Owners:** Project author
- **Decision scope:** End-to-end architecture for the first production-ready version of a personal finance application implemented as an installable offline-first web application

---

## 1. Title

Adopt an **offline-first layered PWA architecture** for an **iPhone-first personal finance application** with **local-first persistence**, **fast transaction entry**, **currency-aware accounts**, **manual report export**, and **future extensibility toward multi-user synchronization and RBAC**.

---

## 2. Context

The product is a personal finance tracking application intended primarily for one user in the MVP, but with a deliberate long-term path toward collaborative household usage, shared accounts, synchronization over the internet, and role-based access control.

The application is expected to be:

- installable once and then usable like an app,
- fully functional for core operations without internet access,
- fast to open and fast to use,
- simple enough to implement with heavy assistance from an AI coding tool,
- suitable for public publication on GitHub so other people can use it for free,
- optimized for **iPhone** only,
- initially implemented **without a custom backend**, except for fetching currency exchange rates from a free external API when internet is available.

The user is a backend developer with limited frontend experience. This strongly affects architectural priorities:

- favor **clarity over frontend cleverness**,
- favor **predictable data flow**,
- favor **simple, explicit modeling**,
- avoid advanced frontend patterns unless they clearly reduce risk,
- ensure the architecture remains understandable to an engineer coming from backend systems.

The product is also intended to feel as close as practical to a native iPhone application while still being distributed as a web application and installed by the user.

---

## 3. Business Goals

### 3.1 Primary goals

1. Allow the user to manage multiple accounts, each with its own currency.
2. Allow the user to record expenses, income, transfers, and balance corrections quickly.
3. Preserve all meaningful business data locally so that lack of internet never blocks financial tracking.
4. Support manual export of reports in `.csv` and `.xlsx`.
5. Keep the app simple to install, simple to update, and simple to remove.
6. Keep the MVP implementation lightweight enough to ship quickly.

### 3.2 Secondary goals

1. Support multiple languages and themes via settings, with Russian and dark theme as defaults.
2. Support attachments such as receipt photos.
3. Support currency conversion for accounts and cross-currency operations.
4. Enable future synchronization and collaborative access without forcing a redesign of the whole product.

---

## 4. Non-Functional Requirements

The following non-functional requirements are considered architectural constraints:

1. **Offline-first behavior**: absence of internet must not prevent the user from opening the app, viewing data, recording transactions, editing entities, deleting entities, or exporting available local data.
2. **Local persistence**: all operational data must be saved locally on the device.
3. **Fast startup**: application startup should feel near-instant and should avoid blocking screens where possible.
4. **Low interaction cost**: the UX for recording an expense must prioritize speed and simplicity over form richness.
5. **Human-readable reports**: report export must produce data that the user can read and use directly.
6. **AI-friendly codebase**: architecture should be simple enough for iterative implementation by an AI assistant without a large probability of framework-level mistakes.
7. **Extensibility**: the chosen model must not block future RBAC, sync, encryption, and multi-user sharing.
8. **No float-based money math**: money values must not be stored or processed as floating-point values.

---

## 5. Functional Scope

### 5.1 MVP scope (must exist in the first usable version)

The MVP includes:

1. **Accounts**
   - multiple accounts,
   - each account has a name, icon, currency, optional goal,
   - an initial balance is set by the user,
   - a current balance is stored explicitly and updated on each relevant operation,
   - one account can be designated as the default account.

2. **Operations**
   - expense,
   - income,
   - transfer between accounts,
   - manual account balance correction.

3. **Categories**
   - default categories,
   - user-defined categories,
   - category rename,
   - category deletion,
   - category icons and labels,
   - categories are global, not per-account.

4. **Currencies**
   - predefined list of supported currencies for quote fetching,
   - support for custom currencies,
   - base currency configured in settings,
   - online quote refresh in background when internet is available,
   - stale-rate indication when the last known quote is used.

5. **Persistence**
   - all core data saved locally on the device immediately after user actions,
   - no dependency on a server for basic functionality.

6. **Export**
   - manual export of all operations to `.csv`,
   - manual export of all operations to `.xlsx`,
   - single-sheet/simple tabular report in MVP.

7. **Settings**
   - language,
   - theme,
   - base currency,
   - default account,
   - update notification preference,
   - relevant display/format preferences.

### 5.2 Post-MVP / future scope

The following are explicitly deferred:

- import from backup,
- RBAC,
- shared accounts and synchronized household budgeting,
- authentication,
- encryption at rest,
- biometric protection such as Face ID,
- advanced reports with multiple sheets, category splits, trend charts, custom analytics,
- subcategories,
- search by comment,
- server-side sync,
- push or backend-driven notifications.

---

## 6. Architectural Drivers

The key decisions are driven by the following practical realities:

1. The application must work without network access.
2. The author wants to avoid Apple-native development complexity and recurring friction.
3. The application must remain usable for years of small daily transaction volume.
4. The application will be written largely with AI assistance, so architecture must minimize hidden state and implicit behavior.
5. The product must be installable and removable with minimal user friction.
6. Currency data is helpful but not mission-critical; local financial operations are mission-critical.
7. The system must remain evolvable toward future sync, but the MVP must not over-engineer for it.

---

## 7. Considered Architectural Options

### 7.1 Distribution model

#### Option A: Native iOS app
- Pros:
  - better native integration,
  - strongest platform fidelity,
  - better control over platform APIs.
- Cons:
  - significantly higher development barrier,
  - requires Apple-specific tooling and workflows,
  - directly conflicts with the goal of fast delivery by a backend developer using AI.

#### Option B: Installable web application (PWA / home-screen web app)
- Pros:
  - simplest path to cross-device web delivery,
  - works well with a frontend stack on Windows,
  - no custom App Store release process needed for the MVP,
  - supports offline-first architecture with local storage.
- Cons:
  - less native control,
  - platform-specific limitations may exist,
  - update lifecycle is browser-driven rather than store-driven.

**Decision:** choose **Option B**.

### 7.2 Data source of truth

#### Option A: Server-backed source of truth
- Pros:
  - easier multi-device sync,
  - easier account sharing,
  - easier remote backup.
- Cons:
  - contradicts offline-first requirement,
  - introduces infrastructure too early,
  - makes private usage and GitHub-based sharing harder.

#### Option B: Local-first source of truth
- Pros:
  - perfect fit for offline-first behavior,
  - simpler MVP architecture,
  - user remains functional without any account or backend.
- Cons:
  - sync must be designed later,
  - backup/import become more important.

**Decision:** choose **Option B**.

### 7.3 Balance derivation

#### Option A: Compute balances on the fly from all transactions
- Pros:
  - canonical accounting model,
  - fewer risks of stored balance drift.
- Cons:
  - more expensive reads,
  - more complicated recovery logic in the UI,
  - does not match explicit user preference.

#### Option B: Store current balance as a first-class field and update it during operations
- Pros:
  - fast reads,
  - simpler UX,
  - easier to display account summaries instantly,
  - explicitly matches user preference.
- Cons:
  - requires disciplined write logic,
  - balance drift is possible if updates are buggy.

**Decision:** choose **Option B** for MVP.

### 7.4 Export model

#### Option A: One export mechanism for both reporting and backup
- Pros:
  - less code initially.
- Cons:
  - report format and backup format have different goals,
  - human-readable spreadsheets are not ideal technical backups.

#### Option B: Separate report export from backup export
- Pros:
  - clearer product semantics,
  - avoids forcing spreadsheet compromises into recovery workflows,
  - preserves future flexibility.
- Cons:
  - two concepts to explain.

**Decision:** choose **Option B** conceptually, even though MVP will implement only report export and defer backup import/export evolution.

### 7.5 Architectural style

#### Option A: Feature-only frontend structure
- Pros:
  - very easy for frontend teams,
  - often fast to start.
- Cons:
  - can become ad hoc,
  - less comfortable for a backend-oriented author,
  - easier to mix domain logic into UI logic.

#### Option B: Layered architecture
- Pros:
  - maps well to backend mental models,
  - isolates domain logic from UI,
  - makes AI-generated code easier to validate,
  - better foundation for future sync and RBAC.
- Cons:
  - more structure up front,
  - may feel heavier for a tiny UI.

**Decision:** choose **Option B**.

---

## 8. Decision Summary

We will implement the product as an **offline-first installable web application** with a **layered architecture**, **local-first persistence**, and **explicit current balances on accounts**.

The MVP will:

- run without a backend,
- persist all business data locally,
- fetch currency quotes opportunistically when online,
- allow fast expense/income/transfer/correction entry,
- support multiple accounts and currencies,
- export human-readable reports to CSV and XLSX,
- keep the design open for future sync, collaborative access, RBAC, and stronger security.

---

## 9. System Overview

At a high level, the system is divided into the following layers:

1. **UI Layer**
   - screens,
   - forms,
   - modal dialogs,
   - category grid,
   - settings and export controls.

2. **Application Layer**
   - orchestrates use cases,
   - validates commands,
   - handles transaction save flows,
   - updates balances,
   - coordinates quote usage and export generation.

3. **Domain Layer**
   - core business entities,
   - money invariants,
   - transaction types,
   - account update rules,
   - category rename snapshot rules,
   - currency conversion rules.

4. **Infrastructure Layer**
   - local persistence adapters,
   - quote provider adapter,
   - export adapters (CSV/XLSX),
   - file/attachment storage adapter,
   - install/update support and app shell caching.

This separation is intentionally conservative. It allows the UI to stay thin and prevents business rules from being scattered through components.

---

## 10. Recommended Technology Direction

The exact library set may be adjusted during implementation, but the architecture assumes the following style:

- **Frontend style:** modern component-based web app
- **Language:** **TypeScript preferred**
- **Reasoning for TypeScript:**
  - the user stated that JS vs TS is acceptable either way,
  - money, currencies, accounts, transaction variants, and export rows benefit from explicit typing,
  - AI-generated code tends to make fewer structural mistakes when typed contracts are present,
  - layered architecture is easier to maintain when DTOs and domain models are explicitly typed.

Even though the user did not require TypeScript, this ADR recommends TypeScript because it reduces long-term risk without adding conceptual complexity comparable to its value.

The implementation should still avoid over-engineered frontend patterns. The stack should remain simple and pragmatic.

---

## 11. Core Domain Model

### 11.1 Entities

#### Account
Represents a money container such as a card, cash wallet, savings account, credit account, or custom store of value.

Fields:

- `id`
- `name`
- `icon`
- `currencyCode`
- `goal` (optional)
- `currentBalanceMinor`
- `isDefault`
- `createdAt`
- `updatedAt`
- `isArchived` (optional future-safe field)

Notes:

- One account has exactly one currency.
- Current balance is stored explicitly.
- Negative balance is not forbidden by the ADR unless later product rules choose otherwise.

#### Category
Represents a global user-visible classification for transactions.

Fields:

- `id`
- `name`
- `icon`
- `kind` (`expense` / `income` / `universal`, depending on implementation choice)
- `createdAt`
- `updatedAt`

Notes:

- Categories are global, not per-account.
- Default categories are seeded, but after creation they behave like normal user-editable data.
- A deleted category must not erase transactions that previously used it.

#### Transaction
Represents an atomic business operation recorded by the user.

Supported transaction types:

- `expense`
- `income`
- `transfer`
- `adjustment`

Common fields:

- `id`
- `type`
- `occurredAt`
- `comment` (optional, max 500 chars)
- `attachments` (optional)
- `createdAt`
- `updatedAt`

Transaction details vary by type.

#### ExchangeRate
Represents the latest known quote used for display and optionally for transaction capture.

Fields:

- `fromCurrencyCode`
- `toCurrencyCode`
- `rateNumerator`
- `rateDenominator`
- `fetchedAt`
- `source`
- `isStale`

Note:

- The system stores only the latest quote for general display purposes.
- If a transaction uses a quote at the time of entry, a snapshot of that rate may also be stored with the transaction if relevant.

#### Settings
Represents per-device app behavior.

Fields:

- `language`
- `theme`
- `baseCurrencyCode`
- `defaultAccountId`
- `updateNotificationsEnabled`
- `numberFormat`
- `dateFormat`
- other display/export preferences as needed

#### Attachment
Represents a locally stored receipt photo or file attached to a transaction.

Fields:

- `id`
- `transactionId`
- `kind`
- `filename`
- `mimeType`
- `sizeBytes`
- `blobRef` or embedded storage reference
- `createdAt`

---

## 12. Transaction Modeling Decisions

### 12.1 Expense

An expense records money leaving an account.

Required:

- amount,
- category.

Also supported:

- account,
- date/time,
- comment,
- attachments,
- optional currency conversion details if the expense is entered in a currency different from the account currency.

Recommended fields:

- `accountId`
- `accountCurrencyAmountMinor`
- `accountCurrencyCode`
- `inputCurrencyAmountMinor` (optional if entered in a different currency)
- `inputCurrencyCode` (optional)
- `conversionRateSnapshot` (optional)
- `conversionMode` (`auto`, `manual`, `not_needed`)
- `categoryId` (optional if deleted later)
- `categoryDisplayNameSnapshot`
- `categoryDisplayIconSnapshot`

### 12.2 Income

An income records money entering an account.

Recommended fields are analogous to expense.

### 12.3 Transfer

A transfer moves value between two accounts.

Required behavior defined by user:

- user enters the outgoing amount,
- incoming amount is calculated from the available rate,
- user may override the incoming amount if a different real-world rate was used.

Recommended fields:

- `fromAccountId`
- `toAccountId`
- `fromAmountMinor`
- `fromCurrencyCode`
- `toAmountMinor`
- `toCurrencyCode`
- `rateSnapshot` (optional but recommended)
- `rateMode` (`auto` or `manual_override`)

This ADR models transfer as **one logical transaction of type `transfer`**, not as two independent visible records. That keeps the business representation clear and simplifies export semantics. Internally, the balance update operation touches both accounts atomically within the local persistence workflow.

### 12.4 Adjustment

An adjustment is a manual correction to align the app with reality.

It should support at least one of these behaviors:

- set the new absolute account balance,
- or apply a delta.

For MVP simplicity, the application layer may normalize both UI paths into a single stored representation containing:

- `accountId`
- `deltaMinor`
- `resultingBalanceMinor`
- `reason/comment` (optional)

---

## 13. Balance Management Strategy

### 13.1 Decision

The application stores **current account balance as a first-class field** and updates it on each transaction.

### 13.2 Rationale

This decision was made because:

1. the user explicitly requested it,
2. it makes account lists and summaries extremely fast,
3. it is simpler for an MVP,
4. it suits an offline-first app where fast local reads matter,
5. it avoids frequent full-history recomputation in the UI.

### 13.3 Consequences

Positive:

- faster reads,
- simpler display model,
- excellent fit for quick-launch UX.

Negative:

- write logic must be disciplined,
- editing or deleting transactions must correctly reverse and reapply balance changes,
- bugs in mutation workflows can create drift.

### 13.4 Mitigation

Even though current balance is primary, the implementation should keep transaction data sufficiently complete so that a future maintenance tool or migration can reconstruct balances if required. This is not mandated as a user-facing MVP feature, but it is a valuable engineering safeguard.

---

## 14. Category Snapshot Strategy

### 14.1 Problem

Transactions must remain understandable even if a category is renamed or deleted later.

The user specifically wants old transactions to display values such as:

`Products (old: Food)`

### 14.2 Decision

Each transaction will store a **category display snapshot** at the time of creation and may additionally preserve rename history information needed to render the requested text form.

Recommended minimum stored data on each transaction:

- `categoryId` at creation time,
- `categoryDisplayNameSnapshot`,
- `categoryDisplayIconSnapshot`.

If category rename history is tracked, rendering may produce the requested label style. If rename history is not tracked, the simplest acceptable MVP fallback is to preserve the original name in the transaction snapshot and render that stable historical value.

### 14.3 Rationale

This prevents old transactions from becoming semantically ambiguous after category edits or deletion.

### 14.4 Simplicity note

Because the user said “whatever is simpler” regarding hidden technical traces, the MVP does **not require** a dedicated audit subsystem just to support category rename display. The simplest implementation is:

- keep the original category snapshot in transactions,
- optionally append human-readable rename information when category metadata still exists.

---

## 15. Deletion Strategy

### 15.1 User-facing requirement

Deleted transactions must disappear from user-visible history.

### 15.2 Decision

The MVP will use **physical deletion from the user-visible dataset**.

### 15.3 Internal trace policy

The user explicitly allowed either leaving or not leaving a hidden technical trace, whichever is simpler. Therefore the ADR does **not require** a hidden audit log for deletion in the MVP.

### 15.4 Consequences

- simpler implementation,
- aligns with user expectation that deleted data no longer appears,
- weaker future support for undo/history/sync conflict resolution.

### 15.5 Future evolution

If synchronization or collaborative editing is added later, the deletion strategy may evolve toward tombstones or logical deletion in the sync layer while still preserving physical disappearance in the UI.

---

## 16. Offline-First Data Strategy

### 16.1 Decision

The application is **local-first** and **offline-first**. Local persistence is the source of truth for the MVP.

### 16.2 Required offline behaviors

The following must work without internet:

- app launch,
- browsing accounts,
- browsing existing transactions,
- creating expenses,
- creating income,
- creating transfers,
- creating adjustments,
- editing transactions,
- deleting transactions,
- editing categories,
- editing settings,
- exporting locally available reports.

### 16.3 Quote handling offline

When internet is unavailable or quote refresh fails:

- the app uses the last known exchange rate if available,
- the UI shows that the rate is stale or outdated,
- transaction entry remains available,
- the user may manually override values in cross-currency cases where needed.

### 16.4 Save timing

The app must persist user actions **immediately when the user confirms save**, not later on exit, on timer, or on background flush.

This is crucial because the user explicitly wants no dependency on deferred writes.

---

## 17. Persistence Architecture

### 17.1 Decision

Use a browser-supported local persistence mechanism suitable for structured data, immediate writes, and moderate long-term growth.

For the implementation, this implies:

- **structured object storage** for accounts, categories, settings, transactions, exchange rates,
- **local blob/file support** for attachments.

### 17.2 Why not minimal key-value storage only

A trivial key-value storage approach is too weak for:

- large transaction collections,
- structured export preparation,
- attachment references,
- future schema evolution.

### 17.3 Data classes to persist

Persist at least:

- accounts,
- categories,
- transactions,
- settings,
- exchange rates,
- attachment metadata,
- attachment content or stable local references.

### 17.4 Schema evolution

The persistence layer must be version-aware from the beginning. Even if migrations are simple in MVP, schema versioning should exist from the first release so future changes can be introduced safely.

---

## 18. Money and Currency Handling

### 18.1 Money representation

Money must be stored in **minor units** or another precise integer/rational representation.

Examples:

- cents for USD,
- kopecks for RUB,
- fen for CNY.

Never use floating-point types for stored money values or business calculations.

### 18.2 Base currency

The application has a configurable base currency defined in settings.

It is used for:

- account summary display,
- optional report interpretation,
- unified financial overview.

When generating reports, the app should ask or confirm which base currency context to use.

### 18.3 Standard and custom currencies

The app supports:

- a predefined list of currencies with online quote refresh capability,
- custom currencies created by the user.

For custom currencies, online quote support may be absent. In that case conversion must rely on manual values or be unavailable depending on the scenario.

### 18.4 Quote lifecycle

Online quote refresh should occur opportunistically in the background when the app launches with internet access.

Only the **latest** general quote needs to be stored for display purposes.

If a cross-currency operation is performed, the conversion details actually used for that transaction should be persisted with the transaction where relevant.

### 18.5 Cross-currency input behavior

When the user records an operation on an account with another currency:

- the app may assist with conversion using the latest rate,
- the user can manually override the resulting amount where needed,
- the transaction should preserve enough data to explain what was entered and what was applied.

---

## 19. Attachment Strategy

### 19.1 Decision

Attachments such as receipt photos are stored **locally on the device**.

### 19.2 Scope

Attachments are optional.

### 19.3 Architectural expectation

The system should store:

- attachment metadata in structured storage,
- attachment content in a browser-supported local blob strategy.

### 19.4 Report export interaction

MVP report export does **not need** to embed attachments into CSV/XLSX.

The spreadsheet export is for human-readable financial data, not for complete binary backup.

### 19.5 Future backup interaction

If backup export/import is added later, attachments should be considered a separate backup concern and likely bundled in a backup archive rather than flattened into report files.

---

## 20. Report Export Strategy

### 20.1 Decision

MVP supports **manual report export** in two user-facing formats:

- `.csv`
- `.xlsx`

### 20.2 Scope of MVP export

Export includes **all operations**, in a human-readable tabular form, on a **single sheet** for XLSX.

### 20.3 Report columns

The exact final list can evolve, but the exported dataset should aim to include fields such as:

- transaction id,
- type,
- occurred at,
- account name,
- account currency,
- amount in account currency,
- base currency amount if derivable and relevant,
- input/original amount if different,
- category label,
- comment,
- rate used if relevant,
- manual conversion marker if relevant,
- balance effect.

### 20.4 CSV encoding

CSV should be generated in a way that is friendly to spreadsheet tools and preserves Russian text correctly.

### 20.5 Separation from backup

This ADR explicitly separates **report export** from **technical backup/export for restore purposes**.

MVP implements only report export.

---

## 21. Backup and Restore Strategy

### 21.1 Decision

Backup and restore are recognized as distinct concerns from reporting, but **restore is deferred** from the MVP.

### 21.2 Rationale

The user said import is future scope and human-readable reporting is the current priority.

### 21.3 Future direction

A future restore-capable backup mechanism should likely use a structured technical format such as JSON or an archive format, not CSV/XLSX alone.

That future mechanism should include:

- accounts,
- categories,
- transactions,
- settings,
- possibly quote snapshots,
- optionally attachments.

---

## 22. Update Strategy

### 22.1 Requirement

The app should notify the user when an update is available, and the user must be able to disable such notifications in settings.

### 22.2 Decision

The application should use a **user-visible update notification flow** rather than silently forcing visual changes mid-session.

### 22.3 UX expectation

A lightweight in-app notice is preferred over disruptive blocking UI.

### 22.4 Reasoning

This aligns with the requirement that the app should not “annoy the user”, while still allowing new versions to be discovered.

---

## 23. Settings and Onboarding

### 23.1 Defaults

Initial defaults:

- language: Russian,
- theme: dark.

### 23.2 First-run flow

The first-run experience should capture at least:

- language,
- theme,
- base currency,
- first account creation.

Without at least one account, the core app experience is incomplete, so onboarding should guide the user to create one early.

### 23.3 Settings included in MVP

- language,
- theme,
- base currency,
- default account,
- update notification toggle,
- display/format preferences as needed.

---

## 24. UI/UX Direction

### 24.1 Principle

The highest-priority UX property is **speed of transaction entry**.

### 24.2 Expense-first home screen

The home screen should prioritize quick expense capture.

The user already expressed a desire for:

- a main menu with category buttons,
- icon-based category actions,
- minimal friction,
- amount prompt after category selection.

Therefore the design should favor an **expense-first dashboard** rather than an accounting-first dashboard.

### 24.3 Fast path

The ideal fast path for an expense is:

1. open app,
2. tap category,
3. enter amount,
4. optionally add comment/attachment/change account/date,
5. save.

### 24.4 Advanced operations

Income, transfer, and adjustment may use slightly richer forms, but they should still remain compact and predictable.

### 24.5 Loading behavior

Avoid full-screen loading states wherever possible.

Because the app is local-first, most screens should render immediately from local data.

---

## 25. Security and Privacy Position for MVP

### 25.1 Privacy boundary

Financial data is sensitive.

### 25.2 MVP decision

The MVP does **not** include encryption at rest, built-in authentication, or biometric protection.

### 25.3 Implication

The security model for MVP relies largely on device-level protection provided by the phone and operating system.

### 25.4 Network privacy

The application should not send financial transaction data to a custom backend in the MVP. External network access should be limited to non-core features such as exchange rate fetching.

### 25.5 Future work

Potential future enhancements:

- device unlock gating,
- local encryption,
- privacy mode / hide amounts,
- authenticated sync.

---

## 26. Recommended Project Structure

A layered structure is recommended because it matches the author’s mental model and supports AI-assisted implementation.

Example:

```text
src/
  app/
    bootstrap/
    routing/
    providers/
  ui/
    screens/
    components/
    modals/
    styles/
  application/
    usecases/
    commands/
    queries/
    services/
    dto/
  domain/
    accounts/
    transactions/
    categories/
    currency/
    settings/
    common/
  infrastructure/
    persistence/
    quotes/
    export/
    attachments/
    pwa/
  shared/
    types/
    utils/
    constants/
```

### Layer responsibilities

- `ui`: rendering and user interaction only.
- `application`: orchestration and workflow logic.
- `domain`: business rules and invariants.
- `infrastructure`: storage, file handling, quote adapters, export adapters.
- `shared`: generic helpers that are truly cross-cutting and non-domain-specific.

---

## 27. Write Workflow Expectations

Because current balance is stored, write workflows must be explicit.

### 27.1 Create expense

1. validate input,
2. resolve account,
3. resolve category snapshot,
4. derive currency data,
5. persist transaction,
6. subtract from account balance,
7. commit both changes as one local logical unit.

### 27.2 Edit expense

1. load original transaction,
2. reverse original balance effect,
3. apply new values,
4. update account balance accordingly,
5. persist updated transaction.

### 27.3 Delete expense

1. load original transaction,
2. reverse original balance effect,
3. delete transaction from user-visible store.

### 27.4 Create transfer

1. validate accounts and currencies,
2. determine outgoing amount,
3. derive incoming amount from rate or user override,
4. persist transfer,
5. subtract from source account,
6. add to target account.

These flows are a major reason to keep balance logic out of UI components.

---

## 28. Failure Handling Principles

### 28.1 Core principle

Failure of online helpers must not block local bookkeeping.

### 28.2 Examples

- quote fetch failure must not block transaction entry,
- stale quote must be visible but acceptable,
- export failure should provide a clear retry path,
- missing category due to later deletion should not make old transactions unreadable.

### 28.3 Local durability expectation

Once the user presses Save and the UI confirms success, the transaction must already be stored locally.

---

## 29. Testing Strategy

The user stated that tests are not a priority. Therefore the architecture does not depend on a large test suite.

However, because money and balances are involved, the most valuable minimal tests would be around domain/application rules, specifically:

- expense balance update,
- income balance update,
- transfer across same/different currencies,
- edit/delete reversal correctness,
- export row generation.

This is a recommendation, not an MVP blocker.

---

## 30. Consequences of the Chosen Architecture

### 30.1 Positive consequences

- strong fit for offline use,
- minimal infrastructure burden,
- fast MVP path,
- understandable structure for a backend-oriented developer,
- low-friction installation model,
- clear path to human-readable exports,
- good long-term foundation for richer features.

### 30.2 Negative consequences

- no built-in multi-device sync in MVP,
- stored balances can drift if mutation logic is wrong,
- local-only storage increases importance of future backup/import,
- security relies mostly on device protection in MVP,
- installable web apps may still feel slightly less native than fully native apps.

---

## 31. Main Risks and Mitigations

### Risk 1: Balance drift
**Cause:** explicit current balances updated by mutation logic.

**Mitigation:**
- keep transaction semantics explicit,
- centralize write use cases,
- avoid balance edits in UI code,
- keep enough transaction detail to reconstruct if needed.

### Risk 2: Local data loss due to user/device/browser issues
**Cause:** all data is local in MVP.

**Mitigation:**
- provide manual export,
- plan technical backup/export later,
- save immediately on user action.

### Risk 3: Over-complex frontend generated by AI
**Cause:** frontend ecosystem complexity.

**Mitigation:**
- use layered architecture,
- prefer typed contracts,
- keep UI components thin,
- avoid unnecessary libraries.

### Risk 4: Currency ambiguity in cross-currency transactions
**Cause:** real-world rates may differ from quote provider values.

**Mitigation:**
- allow manual override,
- persist both relevant amounts,
- preserve rate metadata when applicable.

### Risk 5: Future sync requirements may conflict with physical deletion
**Cause:** sync systems usually need tombstones.

**Mitigation:**
- accept simple physical deletion in MVP,
- reintroduce tombstones later in the sync layer if sync is added.

---

## 32. Future Evolution Path

This architecture intentionally preserves a path toward:

1. **Multi-user collaboration**
   - shared household budgets,
   - role-based permissions,
   - delegated access to finances.

2. **Synchronization**
   - device-to-cloud replication,
   - conflict handling,
   - eventual consistency models.

3. **Security hardening**
   - authentication,
   - device lock integration,
   - encryption at rest,
   - private mode for hidden balances.

4. **Analytics expansion**
   - multiple report sheets,
   - category analytics,
   - charts,
   - period filters,
   - trend summaries.

5. **Technical backup and restore**
   - structured backup archives,
   - full-device migration path,
   - attachment-inclusive restore.

The layered architecture and local-first domain model support these additions without forcing the MVP to implement them now.

---

## 33. Explicitly Rejected for MVP

The following approaches are intentionally not chosen for the first version:

- backend-first architecture,
- mandatory authentication,
- float-based money values,
- server-dependent save flows,
- advanced event-sourced storage as a mandatory complexity layer,
- report export as the only backup mechanism,
- over-optimized frontend abstractions before the product exists.

---

## 34. Final Decision Statement

We will build the application as an **iPhone-first, offline-first, installable web application** using a **layered architecture** with **local persistence as the MVP source of truth**.

The product will prioritize **fast transaction entry**, **stored account balances**, **multi-currency accounts**, **manual CSV/XLSX report export**, and **minimal user friction**.

The architecture deliberately favors **simplicity, clarity, and AI-assisted implementation speed** over backend complexity, while still leaving room for future synchronization, RBAC, stronger privacy, and household collaboration.

---

## 35. Implementation Notes for the First Iteration

To keep the first implementation realistic, the first build should aim for this order:

1. onboarding + settings defaults,
2. account creation,
3. category seed and management,
4. expense flow,
5. income flow,
6. transfer flow,
7. adjustment flow,
8. local persistence hardening,
9. exchange rate refresh,
10. CSV export,
11. XLSX export,
12. attachments.

This sequence reduces project risk and gets the main user value into a working state quickly.

---

## 36. Short Engineering Summary

If the entire ADR is reduced to one sentence:

> Build a simple but disciplined local-first finance app where the browser app is the product, local storage is the database, account balances are stored and updated explicitly, spreadsheets are for reporting, and everything internet-related is optional rather than required.

