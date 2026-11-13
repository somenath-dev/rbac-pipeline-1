# ScoreFit End-to-End (E2E) Test Suite

End-to-end tests for the ScoreFit application (https://scorefit-dev.web.app/), written in JavaScript with [Playwright](https://playwright.dev/).

## Getting Started

### 1. Installation
```bash
npm install
npx playwright install
```

### 2. Configure credentials
```bash
cp .env.example .env
```
Fill in real values in `.env` (gitignored). See [.env.example](.env.example) for the variables in use.

### 3. Running tests
```bash
npm test                    # run everything
npm run test:members        # run one feature folder
npx playwright test --ui    # interactive UI mode
```
See `package.json` for the full list of per-feature scripts.

---

## Structure

```
tests/
  <feature>/
    positive-flow/    # happy-path spec + config + docs
    negative-flow/    # validation/error-case spec + config + docs
    edge-flow/        # boundary cases (some features, docs only so far)
    *-config.js       # feature test data + URLs
    *.spec.js         # the actual Playwright spec
    *-documentation.md
  support/
    credentials.js    # shared login credentials, overridable via .env
```

Features covered: `attendance`, `members`, `membership-plan`, `service-plan`, `staff`, `orders`, `payments`, `sign-in`, `sign-up`.

`archive/` holds superseded/experimental work kept for reference only — it is outside `playwright.config.js`'s `testDir` and never runs:
- `legacy-poc-tests/` — an earlier Page-Object-Model rewrite attempt of the same flows
- `qa-checklist/` — a separate member-form checklist suite
- `playground/` — early Playwright practice specs, not ScoreFit-specific
- `debug-scripts/` — one-off inspection/manual scripts, no assertions

## Documentation

Full test suite details: [docs/e2e-testing.md](docs/e2e-testing.md)
Business specification the tests are derived from: [docs/business-specification/](docs/business-specification/)
QA checklist: [docs/qa_checklist.md](docs/qa_checklist.md)

QA audit reports: [docs/qa-audit/](docs/qa-audit/) — plain-language findings on structure, test flakiness, doc-vs-code gaps, coverage, and secrets hygiene. Start at [docs/qa-audit/latest/00-summary.md](docs/qa-audit/latest/00-summary.md); `CHANGELOG.md` in the same folder tracks one line per audit run.
