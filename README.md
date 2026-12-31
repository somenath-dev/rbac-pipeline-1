# ScoreFit End-to-End (E2E) Test Suite

End-to-end tests for the ScoreFit application (https://scorefit-dev.web.app/), written in JavaScript with [Playwright](https://playwright.dev/). The tests check key features and role access for Admin, Manager, Receptionist, and Trainer across three branches: Main, Max, and Basic.

> **⚠️ These tests change data in the shared test workspace.** They create, edit, and delete members, leads, and plans, and they create real sales and refunds. Some act on existing records. Read the [safety warning](final-checklist/README.md#automated-testing) before running them.

## Getting Started

### 1. Install
```bash
npm install
npx playwright install
```

### 2. Configure credentials
```bash
cp .env.example .env
```
Fill in the real values in `.env`, which is ignored by git. Ask the team for them. Keep real logins only in `.env`, never in `.env.example` or the code.

| Variable | Purpose |
| :--- | :--- |
| `BASE_URL` | App address. Defaults to `https://scorefit-dev.web.app`. |
| `MEMBER_COUNT` | Number of members the member creation test adds. |
| `SCOREFIT_ADMIN_EMAIL`, `SCOREFIT_ADMIN_PASSWORD` | Admin login, shared by all branches. |
| `SCOREFIT_<BRANCH>_<ROLE>_EMAIL`, `SCOREFIT_<BRANCH>_<ROLE>_PASSWORD` | Staff logins. `<BRANCH>` is `MAIN`, `MAX`, or `BASIC`. `<ROLE>` is `MANAGER`, `RECEPTIONIST`, or `TRAINER`. |

### 3. Save sign-in sessions
```bash
npm run test:setup
```
This signs in once per role and saves the sessions in `playwright/.auth/`, which is ignored by git. Roles with a saved session are skipped. If a session stops working, delete its file and run the command again.

### 4. Run tests
```bash
npm run test:list       # list all tests without running them
npm run test:members    # run one feature
npm test                # run everything
npm run report          # open the last HTML report
```

| Script | Runs |
| :--- | :--- |
| `npm test` | All tests, once each |
| `npm run test:list` | Lists all tests without running them |
| `npm run test:ui` | Playwright interactive UI mode |
| `npm run test:setup` | Sign-in for every role |
| `npm run test:api` | API access checks |
| `npm run test:rbac` | Tests tagged `@rbac-restriction` (blocked role access) |
| `npm run test:members` | Create, edit, and delete members |
| `npm run test:training` | Assign training to members |
| `npm run test:attendance` | Attendance check-in and check-out |
| `npm run test:leads` | Create, edit, and delete leads |
| `npm run test:membership-plan` | Membership plans |
| `npm run test:service-plan` | Service plans |
| `npm run test:facility-plan` | Facility plans |
| `npm run test:products` | Products, categories, brands, and suppliers |
| `npm run test:invoices` | Invoice preview, settings, and billing access (read-only) |
| `npm run test:sales` | Membership and service sales |
| `npm run test:refunds` | Refunds |
| `npm run test:staff` | Staff permissions and leave requests |
| `npm run report` | Opens the last HTML report |

To run one role or branch, add a tag filter after `--`:
```bash
npm run test:members -- --grep "@manager"
npm run test:members -- --grep "@branch-main"
```

Product and invoice tests also have a priority tag: `@critical`, `@high`, `@medium`, `@low`, or `@boundary`.
```bash
npm run test:products -- --grep "@critical"
```

When calling Playwright directly, include `--project=all-branches`. Without it, tests tagged with a role run a second time.

There are no dedicated tests yet for sign-in, sign-up, inventory, marketing, settings, notifications, or integrations.

---

## Structure

```text
├── docs/business-specification/   # Business rules for each module
├── final-checklist/               # QA checklists for all 20 modules
├── test-cases/                    # Step-by-step manual test cases with RBAC matrix (modules 09 and 11)
├── pages/                         # Page objects: locators and actions for each screen
├── tests/
│   ├── auth.setup.js              # Signs in and saves a session for each role
│   ├── api/                       # API access checks
│   ├── membermanagement/          # Members, training, attendance, leads
│   ├── planandsetupmanagement/    # Membership, service, and facility plans
│   ├── productmanagement/         # Products, categories, brands, suppliers
│   ├── invoicemanagement/         # Invoice preview, settings, billing access
│   ├── posmanagement/             # Membership and service sales
│   ├── refundpermit/              # Refunds
│   ├── staffleave/                # Staff leave requests
│   ├── staffpermission/           # Staff management permissions
│   ├── data/                      # Role and permission data
│   └── support/                   # Sign-in helpers, fixtures, and credentials loader
└── playwright.config.js           # Projects, reporters, and base URL
```

Tests run one at a time because branches share the same Admin account.

## Documentation

- **Business specifications:** [docs/business-specification/](docs/business-specification/), starting with [SUMMARY.md](docs/business-specification/SUMMARY.md)
- **QA checklists and test coverage:** [final-checklist/README.md](final-checklist/README.md)
- **Manual test cases:** [Products](test-cases/11_products_test_cases.md) and [Invoices](test-cases/09_invoices_test_cases.md)
