# Code quality

How Dessein writes and structures code, in any stack. Examples are TypeScript and web; in another stack, apply the same intent with that language's conventions and tools.

- **Read by:** `ui-builder`, `backend` (to write), `reviewer` (to judge). **Checked by:** `run_checks` (formatter, linter, type checker, tests, build), import-boundary and dead-code tools, `reviewer`.
- **Overrides:** in an existing codebase, its established conventions win over every rule here except those marked `Floor: yes` (PRIN-01).
- **Severity for the reviewer:** a failed `Floor: yes` rule is **critical**. A failed DONE-01 check makes the verdict REVISE. Otherwise **major** if it will cause a bug, a data error or a security risk, or makes the next change hard; **minor** if it only affects readability.

Format: see `FORMAT.md`. Cite as `code TYPS-02`.

---

## Principles

### PRIN-01 · Follow the project
In an existing codebase, its conventions win. A second way of doing something that already has one is not introduced.
- **Check:** reviewer — new libraries, patterns or folder layouts that duplicate an existing one.
- **Pass:** the project fetches with TanStack Query, the new feature does too
- **Fail:** a second data-fetching library, a second date library, a second styling approach

### PRIN-02 · Simple over clever
The obvious solution a colleague understands in one read wins over a clever one.
- **Check:** reviewer; lint — cyclomatic complexity above 10 as a signal.
- **Pass:** an early return per case
- **Fail:** nested ternaries three levels deep, metaprogramming where a plain function works

### PRIN-03 · Build what is needed now
No speculative abstraction, no option nobody asked for. Abstract at the third real repetition, not before.
- **Check:** reviewer.
- **Pass:** two similar functions left as they are
- **Fail:** a generic plugin system for a single implementation

### PRIN-04 · Stay in scope
A change touches only what its task needs. Improvements noticed elsewhere are suggested, not made.
- **Check:** reviewer — files in the diff unrelated to the task.
- **Pass:** a fix to the invoice total changes the total and its test
- **Fail:** the same fix also renames variables across twelve files

### PRIN-05 · No debris
No dead code, commented-out code, unused exports or stray logs.
- **Check:** lint — `no-unused-vars`, `no-console`; a dead-code tool (for example knip); reviewer — commented-out blocks.
- **Pass:** logging through the project's logger only
- **Fail:** `console.log(data)` and a commented-out old implementation

---

## Structure

### STRC-01 · Organise by feature
New code is grouped by feature, with shared code in named shared layers. In an existing project, its layout wins (PRIN-01).
- **Check:** reviewer — new feature code location.

```
src/
  app/                 # routes, layouts, entry points (thin)
  features/<feature>/  # components/, hooks/, api/, schema.ts, tests
  components/ui/       # design-system primitives, built only from tokens
  lib/                 # framework-agnostic helpers
  styles/tokens.*      # generated from dessein/tokens.json
server/
  routes/              # parse input, call a service, shape output
  services/            # business rules
  data/                # database access only
  config/              # environment, read and validated once
```

- **Pass:** `features/invoices/` holds the invoice list, its hooks, its API calls and its schema
- **Fail:** invoice code spread across `components/`, `utils/` and `helpers/`

### STRC-02 · Layers call downward
UI → state → API client → server routes → services → data. No layer imports from a layer above it or skips one.
- **Check:** lint — import-boundary rules (for example eslint-plugin-boundaries or dependency-cruiser); reviewer.
- **Pass:** a route calls `invoiceService.send()`, which calls `invoiceRepo.update()`
- **Fail:** a component imports the database client; SQL inside a route

### STRC-03 · Thin routes
Routes parse input, call a service and shape the output. Business rules live in services.
- **Check:** reviewer.
- **Pass:** the late-fee rule is in `invoiceService`
- **Fail:** the late-fee calculation inside the HTTP handler

### STRC-04 · One schema per shape
Each data shape is defined once, and client and server types are derived from it.
- **Check:** reviewer — the same entity typed twice.
- **Pass:** `type Invoice = z.infer<typeof InvoiceSchema>`, imported by client and server
- **Fail:** an `Invoice` interface in the client and another in the server

### STRC-05 · Primitives hold the styling
Design-system primitives in `components/ui/` hold the styling decisions. Feature components compose them through their props and do not restyle them.
- **Check:** lint — style overrides (colour, radius, shadow, typography) passed to primitives; reviewer.
- **Pass:** `<Button variant="danger">`
- **Fail:** `<Button className="bg-red-600 rounded-none">`

### STRC-06 · Size as a signal
A file past ~300 lines, a component past ~150 or a function past ~40 usually has two jobs: it is split by responsibility, or the reason is stated.
- **Check:** lint — `max-lines` and `max-lines-per-function` as warnings; reviewer (minor).
- **Pass:** a 400-line generated file, excluded with a reason
- **Fail:** a 600-line component that fetches, formats, validates and renders

### STRC-07 · Configuration in one place
The environment is read in one configuration module, validated at startup, and imported from there.
- **Check:** lint — `process.env` (or equivalent) outside the configuration module.
- **Pass:** `config.stripe.secretKey`, validated when the server starts
- **Fail:** `process.env.STRIPE_KEY` read in five files, undefined at runtime

---

## Naming

### NAME-01 · Domain vocabulary
Names use the words of the brief and the domain.
- **Check:** reviewer — against `BRIEF.md` and `SCREENS.md`.
- **Pass:** `invoice`, `booking`, `client`
- **Fail:** `item`, `data`, `thing`, `obj`

### NAME-02 · Names say what
Booleans read as questions, functions as actions, hooks start with `use`.
- **Check:** lint — naming-convention rules for booleans and hooks; reviewer.
- **Pass:** `isOverdue`, `hasAccess`, `formatPrice()`, `useBookingSlots()`
- **Fail:** `flag`, `check()`, `slots()` as a hook

### NAME-03 · No abbreviations, one casing
No abbreviations except universal ones (`id`, `url`, `api`); one casing convention per language, everywhere.
- **Check:** lint — naming-convention.
- **Pass:** `customerAddress`
- **Fail:** `custAddr`, and `customer_address` in the same TypeScript file

---

## Types and data

### TYPS-01 · Strict types
Strict mode is on. No `any`, no unchecked casts, no suppressed type errors without a written reason.
- **Check:** run_checks — type checker with `strict: true` (or the language's strict settings); lint — `no-explicit-any`, `ban-ts-comment`.
- **Pass:** `unknown` narrowed by a schema
- **Fail:** `as any`, `// @ts-ignore` added to make the build pass

### TYPS-02 · Parse at the boundaries
Every input from outside is validated by its schema before use: request body, query, params, forms, files, third-party responses, environment, local storage. Inside, the types are trusted.
- **Check:** reviewer — each entry point parses before use; lint — handlers reading `req.body` without a schema call.
- **Floor:** yes (see `security A05`)
- **Pass:** `const input = CreateInvoiceSchema.parse(await req.json())`
- **Fail:** `const { amount } = await req.json()` used directly

### TYPS-03 · Invalid states unrepresentable
Unions and enums replace combinations of loose booleans and strings.
- **Check:** reviewer.
- **Pass:** `{ status: 'loading' } | { status: 'error', error } | { status: 'success', data }`
- **Fail:** `isLoading`, `isError` and `data` that can all be set at once

### TYPS-04 · Money and dates
Money is an integer in minor units with a currency; dates are ISO strings or real date types, with an explicit time zone where it matters.
- **Check:** reviewer; lint — floating-point types on fields named like prices or amounts.
- **Pass:** `{ amountCents: 1999, currency: 'EUR' }`, `'2026-11-26T09:00:00+01:00'`
- **Fail:** `price: 19.99`, `'26/11/2026'` stored as a string

---

## State

### STATE-01 · Minimal state
State holds only what cannot be derived; everything else is computed.
- **Check:** reviewer.
- **Pass:** `const total = items.reduce(...)` during render
- **Fail:** `total` kept in state and synced with an effect

### STATE-02 · One data layer
Server data goes through one fetching layer with caching and invalidation; it is not copied into a global store. URL state: `craft STAT-04`.
- **Check:** reviewer.
- **Pass:** invoices read through the query cache and invalidated after a mutation
- **Fail:** invoices fetched, then copied into a global store that goes stale

---

## Errors

### ERRS-01 · Never swallow an error
Every `catch` handles the case, rethrows with added context, or reports it.
- **Check:** lint — empty catch blocks; reviewer.
- **Pass:** `catch (e) { throw new InvoiceSendError('Mail provider rejected', { cause: e }) }`
- **Fail:** `catch (e) {}`

### ERRS-02 · Two audiences
The user receives a stable error code and a plain message; the logs keep the full context. No stack trace, query or internal path reaches the client.
- **Check:** reviewer; integration tests — error responses contain only `code` and `message`.
- **Floor:** yes (see `security A10`)
- **Pass:** `{ "code": "SLOT_TAKEN", "message": "This time was just booked." }`
- **Fail:** a response body with a stack trace and the SQL query

### ERRS-03 · Every async path can fail
Rejections, timeouts, offline and empty responses are handled on every async path.
- **Check:** lint — `no-floating-promises`; reviewer — timeouts on external calls.
- **Pass:** a fetch with a timeout and an error state
- **Fail:** an unawaited promise whose rejection crashes the process

### ERRS-04 · Error boundaries
The interface has error boundaries at page and feature level, each with a way to recover.
- **Check:** reviewer; render — the error state of each screen.
- **Pass:** a failing chart shows "Couldn't load this chart · Retry" while the page keeps working
- **Fail:** one failing widget blanks the whole page

---

## Dependencies

### DEPS-01 · Platform first, justified additions
The platform and the standard library come first. Each new dependency is justified in one line in the change report: what it saves, its size, its maintenance, its licence.
- **Check:** reviewer — every new entry in the manifest has its line.
- **Pass:** "date-fns: locale-aware formatting we would otherwise rewrite; tree-shakable; maintained; MIT"
- **Fail:** a package added to pad a string

### DEPS-02 · Verified packages
Every new package is checked with `verify_package` before installation: it exists on the official registry and is the real project.
- **Check:** reviewer — a `verify_package` result for every new dependency. See `security A03`.
- **Floor:** yes
- **Pass:** a verified package with a known repository and history
- **Fail:** a package name the model suggested that nobody verified

### DEPS-03 · Locked and pinned
Versions are pinned by a committed lockfile. Nothing is installed from a URL or through a piped script.
- **Check:** run_checks — the lockfile changes with the manifest; reviewer.
- **Floor:** yes
- **Pass:** `package.json` and `bun.lock` updated together
- **Fail:** `curl https://… | sh` in a setup script

---

## Documentation

### DOCS-01 · Comments say why
Comments explain why, never what. Code that needs a "what" comment is renamed or split.
- **Check:** reviewer.
- **Pass:** `// The bank rejects amounts with more than 2 decimals, so we round here.`
- **Fail:** `// increment i`

### DOCS-02 · Shared functions described
Exported functions and components of shared layers (`lib/`, `components/ui/`, services) have a one-line description.
- **Check:** lint — missing doc comment on exports of shared layers.
- **Pass:** `/** Formats an amount in minor units for the user's locale. */`
- **Fail:** an exported helper with no description and a vague name

### DOCS-03 · A complete README
The README says what the product is, how to run it, the scripts, the environment variables, the architecture in five lines and how to deploy. `.env.example` lists every variable the configuration reads.
- **Check:** reviewer at the final review; run_checks — variables read by the configuration module vs `.env.example`.
- **Pass:** a newcomer runs the project from the README alone
- **Fail:** a README that is still the framework template

---

## Tests

### TEST-01 · Test behaviour
Tests assert what a user or a caller can observe, not internal details.
- **Check:** reviewer.
- **Pass:** "shows the late badge when the due date has passed"
- **Fail:** asserting that an internal function was called twice

### TEST-02 · Coverage by level
Unit tests for business rules and helpers; an integration test per API route, including each permission rule; an end-to-end test per main flow in `SCREENS.md`, with accessibility checks; visual regression on screens marked done.
- **Check:** reviewer — routes without integration tests, main flows without an end-to-end test (matched by name); run_checks.
- **Pass:** `send-invoice.e2e.ts` for the "Invoice a client" flow
- **Fail:** a new route with no test of who may call it

### TEST-03 · A test with every fix
A bug fix comes with the test that fails before the fix and passes after.
- **Check:** reviewer.
- **Pass:** a fix for rounding errors plus a test with 0.1 + 0.2 cents
- **Fail:** a fix with no test

### TEST-04 · Never fake green
No skipped or focused tests, empty assertions, lowered thresholds, new lint disables or new type suppressions to make a check pass. If something cannot pass, it is reported.
- **Check:** lint — `no-skipped-tests`, `no-focused-tests`; reviewer — new `eslint-disable`, `@ts-ignore`, `.skip`, lowered thresholds in the diff.
- **Floor:** yes
- **Pass:** "The payment test fails: the sandbox key is missing. Not fixed."
- **Fail:** `it.skip('pays the invoice')` added to get a green run

### TEST-05 · Deterministic tests
Tests use no real network, a fixed clock and fixed randomness, and do not depend on their order.
- **Check:** reviewer; run_checks — suite run in random order where the runner supports it.
- **Pass:** the clock is frozen at `2026-11-26T09:00Z` in the overdue test
- **Fail:** a test that fails after midnight

---

## Git

### GIT-01 · Small, clear commits
One purpose per commit, with a conventional message (`feat:`, `fix:`, `refactor:`…).
- **Check:** reviewer.
- **Pass:** `fix: round invoice totals to the cent`
- **Fail:** `wip` touching forty files

### GIT-02 · Nothing that should not be there
Secrets, `.env` files, build output and dependency folders are never committed.
- **Check:** secret scanner; run_checks — `.gitignore` covers them and none is tracked. See `security SECR`.
- **Floor:** yes
- **Pass:** `.env` ignored, `.env.example` committed
- **Fail:** `.env` with a live API key in the history

### GIT-03 · Generated files are regenerated
Generated files (token exports, types from schemas, API clients) are regenerated, never edited by hand.
- **Check:** run_checks — regenerate, then the diff is empty.
- **Pass:** `tokens.css` rebuilt from `tokens.json`
- **Fail:** a colour hand-edited in `tokens.css`, lost at the next export

---

## Definition of done

### DONE-01 · Code is done when the checks pass for real
A screen or feature is done when all of these ran and passed: formatter; linter with no new disabled rules; type checker with no new `any` or suppression; tests, including the new ones; production build; `reviewer` PASS.
- **Check:** run_checks and reviewer (gate G3).
- **Floor:** yes
- **Pass:** every check green in the reviewer report, each one actually run
- **Fail:** "tests should pass" with no test run in the report

---

## Condensed

**Floor:** TYPS-02 parse at the boundaries · ERRS-02 plain errors to users, context to logs · DEPS-02 verified packages · DEPS-03 lockfile, no URL installs · TEST-04 never fake green · GIT-02 no secrets or build output committed · DONE-01 all checks run and pass.

**Rest:** PRIN-01 follow the project · PRIN-02 simple over clever · PRIN-03 build what is needed now · PRIN-04 stay in scope · PRIN-05 no debris · STRC-01 organise by feature · STRC-02 layers call downward · STRC-03 thin routes · STRC-04 one schema per shape · STRC-05 primitives hold the styling · STRC-06 size as a signal · STRC-07 configuration in one place · NAME-01 domain vocabulary · NAME-02 names say what · NAME-03 no abbreviations, one casing · TYPS-01 strict types · TYPS-03 invalid states unrepresentable · TYPS-04 money in minor units, explicit dates · STATE-01 minimal state · STATE-02 one data layer · ERRS-01 never swallow · ERRS-03 every async path can fail · ERRS-04 error boundaries · DEPS-01 platform first, justified additions · DOCS-01 comments say why · DOCS-02 shared functions described · DOCS-03 complete README and `.env.example` · TEST-01 test behaviour · TEST-02 coverage by level · TEST-03 a test with every fix · TEST-05 deterministic tests · GIT-01 small clear commits · GIT-03 generated files regenerated.
