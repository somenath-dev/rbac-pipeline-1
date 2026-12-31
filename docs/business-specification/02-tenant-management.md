# 02 — Tenant Management

> **Live UI Audit:** Verified on `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, Security Rules, and source-file references below are retained as *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Tenant Management defines the **workspace** (a gym/studio business), its **branches** (physical locations), per-branch **subscription billing**, and **departments** *(legacy route — returns 404 live)*. It establishes the multi-tenant boundary that scopes every other module's data and the **subscription tier** (`Free`, `Basic`, `Growth`, `Max`) that gates which features a workspace/branch may use.

### Scope

- Tenant (workspace) creation, identity, status, and configuration (`Add a workspace` in account menu; `/onboarding?tier=free` linked from public `/pricing`; `/create-business` in legacy code).
- Per-branch billing and plan management at `/billing-invoice` plus public `/pricing` plan comparison (`Free`, `Basic`, `Growth`, `Max`).
- Branch creation/management within a tenant (`/branches` and `/branches/new` wizard).
- Departments within a branch *(legacy code reference — `/departments` returns 404 Not Found in live UI)*.
- Super-admin tenant administration (`/tenants` redirects non-superadmin `Admin` to `/unauthorized`).
- Workspace Danger Zone notice on `/settings`.

Detailed gym-settings form fields are specified in `16-settings.md`; owner-bootstrap authentication mechanics are in `01-authentication.md`.

### Business Objectives

- Enforce strict data isolation: every branch-scoped collection lives under `tenants/{tenantId}/branches/{branchId}/...` *(legacy code reference — not directly observable in browser UI)*.
- Bind each user session to one active tenant + active branch.
- Monetize via per-branch tiers: features and quantitative limits scale across `Free`, `Basic`, `Growth`, and `Max`.

### Responsibilities

- Own tenant creation (server-only, transactional) *(legacy code reference — not directly observable in browser UI)*.
- Maintain the canonical `branches` array and `defaultBranchId` on the tenant *(legacy code reference — not directly observable in browser UI)*.
- Provide tier definitions, module gating (`useWorkspaceGate`), and limit enforcement.

---

## 2. Business Concepts

| Concept                   | Definition                                                                                                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Tenant / Workspace**    | A business account (`tenants/{tenantId}`). Observed workspace: `Demogym`. The root of all tenant-scoped data. `id` is a human-chosen slug (e.g. `demogym`, URL preview `score.fit/demogym/<input>`).               |
| **Branch**                | A location within a tenant (`tenants/{tenantId}/branches/{branchId}`). Default observed branch: `Main Branch` (ID `main`). Branch scopes most operational data and holds its own subscription plan at `/billing-invoice`. |
| **Department**            | An organizational unit within a branch for grouping staff (`.../departments/{id}`) *(legacy code reference — `/departments` returns 404 Not Found in live UI)*.                                                    |
| **Workspace Plan / Tier** | Live UI tiers: **`Free`** (public `/pricing` only), **`Basic`**, **`Growth`**, **`Max`**. *(Legacy code reference `workspaceTiers.ts` listed `free, basic, growth, business, enterprise` — renamed in live UI.)* |
| **Tier Module**           | An `AppFeature` enabled for a tier. Permissions for non-included features are stripped from `pMask` *(legacy code reference — not directly observable in browser UI)*.                                             |
| **Tier Limit**            | A numeric cap (`maxMembers`, `maxStaff`, `maxBranches`, `maxPlans`, `smsQuota`, `dataRetentionMonths`); `-1` = unlimited *(legacy code reference — not directly observable in browser UI)*.                        |
| **Owner**                 | The user who created the tenant (`tenant.ownerUid`), seeded with the `admin` role (`Admin`) *(legacy code reference — not directly observable in browser UI)*.                                                     |
| **Active Tenant/Branch**  | `users.activeTenantId` / `users.activeBranchId`, mirrored into claims and used by the data layer for scoping *(legacy code reference — not directly observable in browser UI)*.                                    |

### Live Tier Pricing & Limits (`/pricing` + `/billing-invoice`, verified `2026-12-30`)

| Tier | Availability | Monthly (excl. / incl. 18% GST) | 6 Months (per mo / total incl. GST) | Yearly (per mo / total incl. GST) | Members & Staff Seats | Key Features & History |
| --- | --- | --- | --- | --- | --- | --- |
| **`Free`** | Public `/pricing` only; **NOT** in in-app plan picker (`Get started` → `/onboarding?tier=free`) | ₹0 | ₹0 | ₹0 | 50 members · 1 staff | SMS add-on ready *(legacy code reference also notes 1 branch, 3 plans, 0 SMS, 6mo retention)* |
| **`Basic`** | Public `/pricing` (`Contact us`) & in-app `/billing-invoice` | `₹999/mo` (`₹1,179` incl. 18% GST) | `₹899/mo` (save 10%, `₹6,365/6m` incl. GST) | `₹699/mo` (save 30%, `₹9,898/yr` incl. GST) | Up to **500 members · 5 staff seats** | Scorefit AI included · 12 months data history · 100 SMS/period (per `/pricing`) |
| **`Growth`** | Public `/pricing` (`Contact us`) & in-app `/billing-invoice` | `₹1,499/mo` (`₹1,769` incl. GST) | `₹1,299/mo` (save 13%, `₹9,197/6m` incl. GST) | `₹1,059/mo` (save 30%, `₹14,995/yr` incl. GST) | Up to **2,000 members · 10 staff seats** | Scorefit AI included · 24 months data history · 500 SMS/period (per `/pricing`) |
| **`Max`** | Public `/pricing` (`Contact us`) & in-app `/billing-invoice` | `₹2,999/mo` (`₹3,539` incl. GST) | `₹2,599/mo` (save 13%, `₹18,401/6m` incl. GST) | `₹2,099/mo` (save 30%, `₹29,722/yr` incl. GST) | **Unlimited members · Unlimited staff seats** | Scorefit AI included · Marketing campaigns & SMS (`unlimited` per `/pricing`) · Unlimited data history · Unlocks `Coupons` |

> Note: Per-branch billing is live at `/billing-invoice` with `Resume plan`, `Cancel plan`, `Change plan`, and `Invoice history` linking to `https://rzp.io/rzp/...`. Public `/pricing` only shows `Contact us` for paid tiers (`Basic`, `Growth`, `Max`) and `Get started` → `/onboarding?tier=free` for `Free`.

---

## 3. Actors

| Actor                          | Responsibilities / Permissions                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workspace Owner (`Admin`)**  | Observed on `Demogym`. Manages branches (`/branches`) and per-branch billing (`/billing-invoice`). Redirected to `/unauthorized` on `/tenants`. Danger Zone on `/settings` shows no action buttons. |
| **Staff with `branches:*`**    | May create/update/delete branches within their active tenant (subject to tier branch limit) *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `departments:*`** | May manage departments within their active branch *(legacy code reference — `/departments` returns 404 in live UI)*.                           |
| **Staff with `tenants:write`** | May update the tenant document (settings) *(legacy code reference — not directly observable in browser UI)*.                                    |
| **Super Admin**                | May create/update/delete any tenant; bypasses tier gates; administers all workspaces via `/tenants` *(legacy code reference — not directly observable in browser UI)*. |
| **Authenticated user (any)**   | May `get` a single tenant doc (e.g., business-ID availability check) but not list all tenants *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                                     | Type                          | Trigger / Live UI Behavior                                                                                               |
| ----------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `/pricing`                                      | Public route (live UI)        | Compares `Free` (`Get started` → `/onboarding?tier=free`), `Basic`, `Growth`, `Max` (`Contact us` for paid tiers).       |
| `/billing-invoice`                              | Route (live UI)               | Per-branch billing: `Resume plan`, `Cancel plan`, `Change plan`, `Invoice history` (`https://rzp.io/rzp/...`).           |
| `/branches`                                     | Route (live UI)               | Branch directory (`BRANCH NAME`, `PHONE`, `PLAN`, `NEXT RENEWAL`, `STATUS`, `ACTIONS`: `Edit`, `Delete`).                |
| `/branches/new`                                 | Route (live UI)               | Add Branch wizard (`Branch Name *`, `Branch ID`, expected members, staff & trainers). Breadcrumb bug — see §18.          |
| `/settings`                                     | Route (live UI)               | Contains owner Danger Zone notice (no buttons rendered). Account menu also has `Add a workspace`.                        |
| `/departments`                                  | Route (live UI: **404**)      | Returns 404 Not Found in live UI (`DepartmentsPage` retained as *legacy code reference — not directly observable in browser UI*). |
| `/tenants`                                      | Route (live UI: guarded)      | Redirects non-superadmin `Admin` to `/unauthorized` (`TenantsPage`, `SuperAdminGuard` *legacy code reference*).          |
| `/onboarding?tier=free`                         | Route (linked from `/pricing`) | Linked by public `/pricing` `Free` card `Get started`. *(Legacy code reference lists `/create-business` / `TenantOnboardingPage`.)* |
| `/tenant-settings` (`TenantSettingsPage`)       | Route                         | Edit tenant configuration (see `16-settings.md`) *(legacy code reference — not directly observable in browser UI)*.      |
| `createTenantAndBootstrapOwner`                 | Cloud Function (callable)     | Server-side tenant + owner bootstrap *(legacy code reference — not directly observable in browser UI)*.                  |
| `setupBusinessClaims`                           | Cloud Function (legacy)       | Bootstrap claims for an already-owned tenant *(legacy code reference — not directly observable in browser UI)*.          |
| `tenantsApi` / `branchesApi` / `departmentsApi` | Client services               | CRUD via `createResource` *(legacy code reference — not directly observable in browser UI)*.                             |
| `onTenantUpdated`                               | Firestore trigger             | Recompute user claims on tier change *(legacy code reference — not directly observable in browser UI)*.                  |

---

## 5. Features

### 5.1 Workspace Creation (Owner Onboarding)

- **Purpose:** Stand up a new tenant with a default branch and an owner admin.
- **Live entry points:** `Add a workspace` in the authenticated Account menu; `Get started` on the `Free` tier card of public `/pricing` navigates to `/onboarding?tier=free`.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `TenantOnboardingPage` (`/create-business`) collects business details, validates a unique business id, and calls `createTenantAndBootstrapOwner`. The server transactionally creates `tenants/{id}`, `branches/main`, the owner `users` doc, seeds the `admin` role if missing, and sets owner claims.
- **Preconditions:** Authenticated Firebase user; business id matches `^[a-z0-9-]{3,40}$` and is unused; required fields present.
- **Postconditions:** Tenant `Active` on `free` plan; owner is `admin` with `activeTenantId`/`activeBranchId = main`; client refreshes token and enters `/`.

### 5.2 Business-ID Availability Check *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Prevent collisions and reserve a workspace slug.
- **Description:** On blur, `tenantsApi.api.get('', id)` checks existence; UI shows available/taken. Auto-slug from business name unless manually edited.
- **Preconditions:** Id length ≥ 3.
- **Postconditions:** Visual availability indicator; final uniqueness enforced server-side in the create transaction.

### 5.3 Branch Management (`/branches` & `/branches/new`)

- **Purpose:** Support multiple physical locations with independent plans.
- **Live directory (`/branches`):**
  - Columns: `BRANCH NAME`, `PHONE`, `PLAN`, `NEXT RENEWAL`, `STATUS`, `ACTIONS` (`Edit`, `Delete`).
  - Observed rows: **5** Active/paid branches (`basic branch`, `Main Branch`, `max branch`, `jhvbhjjhhjh`, `newtown gym`), while the **sidebar branch switcher shows only 3** (`basic branch`, `Main Branch`, `max branch`) — see live discrepancy #1 in §18.
  - All 5 rows display `Autopay on` with `—` next renewal, contradicting `/billing-invoice` — see live discrepancy #2 in §18.
- **Live Add Branch wizard (`/branches/new`):**
  - Breadcrumb bug: displays `Workspace settings > Settings` instead of `Branches > Add Branch`.
  - Fields:
    - `Branch Name *`
    - `Branch ID` (preview `score.fit/demogym/<input>`)
    - Expected members radio: `Under 50`, `50–500`, `500–2000`, `2000+`
    - Staff & trainers radio: `Under 3`, `3–10`, `10–25`, `25+`
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** Create/update/delete branches via `branchesApi`. Creation blocked when branch count ≥ tier `maxBranches`.

### 5.4 Per-Branch Billing (`/billing-invoice` & Public `/pricing`)

- **Purpose:** View and manage subscription plans, auto-renew state, and invoices per branch.
- **Live `/billing-invoice` features:**
  - Lists all **5** branches (matching `/branches`).
  - Shows `Auto-renew off · access until ...` for `basic branch`, `jhvbhjjhhjh`, and `newtown gym` (contradicting `/branches`).
  - Actions: `Resume plan`, `Cancel plan`, `Change plan` (offers `Basic`, `Growth`, `Max`; `Free` is not in the in-app picker).
  - `Invoice history` links externally to Razorpay invoice pages (`https://rzp.io/rzp/...`).
- **Feature gating note:** `Coupons` requires the **`Max`** plan.
- **Public `/pricing`:** Displays `Free` (`Get started` → `/onboarding?tier=free`) and `Basic` / `Growth` / `Max` (monthly / 6 months / yearly pricing with 18% GST totals, `Contact us` CTA only for paid tiers).

### 5.5 Department Management *(legacy code reference — `/departments` returns 404 live)*

- **Purpose:** Organize staff by department within a branch.
- **Live status:** `/departments` returns **404 Not Found**.
- **Legacy description *(legacy code reference — not directly observable in browser UI)*:** CRUD via `departmentsApi`; `active` flag toggles availability.

### 5.6 Tier Gating & Limits

- **Purpose:** Enforce plan-based feature and quantity limits.
- **Description *(legacy code reference — not directly observable in browser UI)*:** `useWorkspaceGate` exposes `hasModule`, `isWithinLimit`, `getLimit` based on `tenant.workspacePlan`. Gates are inactive for super admins and when no plan is set.
- **Observed live gating:** `Coupons` requires **`Max`** plan.

### 5.7 Super-Admin Tenant Administration

- **Purpose:** Platform-level workspace oversight.
- **Live UI behavior:** Navigating to `/tenants` as `Admin` redirects to `/unauthorized`.
- **Legacy description *(legacy code reference — not directly observable in browser UI)*:** `TenantsPage` (guarded) lists/edits tenants. Claims recompute for all tenant users when the plan changes.

---

## 6. Business Workflows

### 6.1 Create Workspace (primary)

1. Owner clicks `Get started` on `/pricing` (`Free` → `/onboarding?tier=free`) or `Add a workspace` in Account menu. *(Legacy code path: `/create-business`.)*
2. Enters name → id auto-slugged; availability checked on blur *(legacy code reference — not directly observable in browser UI)*.
3. Submits → `createTenantAndBootstrapOwner` callable *(legacy code reference — not directly observable in browser UI)*.
4. Server `ensureAdminRoleExists`; transaction creates tenant + `main` branch + owner user doc (rejects if id exists) *(legacy code reference — not directly observable in browser UI)*.
5. Server builds & sets owner claims (`role: admin`, `activeTenantId`, `activeBranchId: main`, `tier: free`); bumps `claimsUpdatedAt` *(legacy code reference — not directly observable in browser UI)*.
6. Client force-refreshes token, `refreshSession()`, navigates to `/` *(legacy code reference — not directly observable in browser UI)*.

### 6.2 Add Branch (alternate)

1. User opens `/branches`, clicks `Add Branch` → navigates to `/branches/new`.
2. Completes wizard fields (`Branch Name *`, `Branch ID`, expected members radio, staff & trainers radio).
3. Legacy check *(legacy code reference — not directly observable in browser UI)*: if branch count ≥ `maxBranches`, action blocked with upgrade message (client) and rejected by Rules (`getMaxBranches()` check).

### 6.3 Manage / Change Branch Plan (alternate)

1. User opens `/billing-invoice` (via Account menu `Billing`).
2. Uses `Change plan` (`Basic` / `Growth` / `Max`), `Cancel plan`, or `Resume plan` per branch, or opens `Invoice history` (`https://rzp.io/rzp/...`).
3. Legacy server trigger *(legacy code reference — not directly observable in browser UI)*: plan changes on `tenants/{id}.workspacePlan` trigger `onTenantUpdated`, which recomputes claims for all users with that `activeTenantId` (batches of 10), refreshing each `pMask`/`tier`.

### 6.4 Exceptional Flows

- **Duplicate business id:** transaction throws `already-exists` → surfaced as error *(legacy code reference — not directly observable in browser UI)*.
- **Invalid id/name/capacity:** `invalid-argument` from `normalizeCreateTenantPayload` *(legacy code reference — not directly observable in browser UI)*.
- **Branch limit reached:** client notification + Rules denial *(legacy code reference — not directly observable in browser UI)*.
- **Inactive/Suspended tenant:** session denied at auth validation (`01-authentication.md`) *(legacy code reference — not directly observable in browser UI)*.
- **Non-superadmin visiting `/tenants`:** redirected to `/unauthorized` (live UI verified).
- **Visiting `/departments`:** returns 404 Not Found (live UI verified).

### 6.5 State Diagram — Tenant Status *(legacy code reference — not directly observable in browser UI)*

```
[Active] <-> [Inactive]
[Active] -> [Suspended]
[Pending] -> [Active]
```

(`status` ∈ {Active, Inactive, Suspended, Pending}; bootstrap sets `Active`.)

---

## 7. Business Rules

| #     | Rule                                                                                                                                    | Source                                                        |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| BR-1  | Tenant id must match `^[a-z0-9-]{3,40}$`, lowercased, and be globally unique.                                                           | `createTenantAndBootstrapOwner.ts`, `tenants/model/schema.ts` *(legacy code reference)* |
| BR-2  | Workspace creation is server-owned; clients cannot create `tenants` directly (Rules allow create only for super admin).                 | `firestore.rules` *(legacy code reference)* |
| BR-3  | New tenants start `status: Active`, `workspacePlan: free`, `defaultBranchId: main`, `branches: ['main']`.                               | `createTenantAndBootstrapOwner.ts` *(legacy code reference)* |
| BR-4  | Owner is recorded as `ownerUid`/`createdByUid` and assigned the `admin` role with every feature `full`.                                 | `createTenantAndBootstrapOwner.ts` *(legacy code reference)* |
| BR-5  | Every tenant has a `main` branch created at bootstrap.                                                                                  | `createTenantAndBootstrapOwner.ts` *(legacy code reference)* |
| BR-6  | Branch creation is blocked when `branches.size() >= maxBranches` (unless unlimited `-1`).                                               | `firestore.rules`, `BranchesPage.tsx`, `useWorkspaceGate` *(legacy code reference)* |
| BR-7  | Tier modules hard-gate feature permissions; legacy `enterprise` tier = `['*']` (all). Live top tier is **`Max`**.                       | `workspaceTiers.ts`, `permissionClaims.filterByTier` *(legacy code reference)*; live UI |
| BR-8  | Core resources (settings, files, branches, users, roles, tenants, reports) are never tier-gated.                                        | `permissionClaims.ts` *(legacy code reference)* |
| BR-9  | Live tier caps: `Free` (50 members / 1 staff), `Basic` (500 / 5 / 12mo / 100 SMS), `Growth` (2,000 / 10 / 24mo / 500 SMS), `Max` (unlimited / marketing & SMS unlimited). `Coupons` requires `Max`. | `/pricing` & `/billing-invoice` live UI (`2026-12-30`) |
| BR-10 | GST tax invoicing requires a valid 15-char GSTIN before it can be enabled.                                                              | `tenants/model/schema.ts refineTenantGstin` *(legacy code reference)* |
| BR-11 | Tenant updates require `tenants:write` and active-tenant match (or super admin).                                                        | `firestore.rules` *(legacy code reference)* |
| BR-12 | Any signed-in user may `get` a single tenant doc (availability), but listing is restricted.                                             | `firestore.rules` *(legacy code reference)* |
| BR-13 | Plan change recomputes claims for all affected users automatically.                                                                     | `userSync.ts onTenantUpdated` *(legacy code reference)* |
| BR-14 | Branches/departments are scoped by `activeTenantId` (+ `activeBranchId` for departments).                                               | `firestore.rules` *(legacy code reference)* |
| BR-15 | Public `/pricing` exposes `Free` (`Get started` → `/onboarding?tier=free`) and `Contact us` for paid tiers; in-app `/billing-invoice` exposes `Basic`, `Growth`, `Max` only (`Free` excluded). | Live UI verified (`2026-12-30`) |

---

## 8. Validation Rules

### Live UI Forms (`/branches/new`, `2026-12-30`)

| Field | Rule / Options |
| --- | --- |
| `Branch Name *` | Required |
| `Branch ID` | Slug input rendered as `score.fit/demogym/<input>` |
| Expected members | Radio: `Under 50`, `50–500`, `500–2000`, `2000+` |
| Staff & trainers | Radio: `Under 3`, `3–10`, `10–25`, `25+` |

### Client-side (Zod / form) *(legacy code reference — not directly observable in browser UI)*

| Field             | Rule                                                                 | Source                             |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------- |
| Tenant `id`       | `^[a-z0-9-]+$`, 3–40 chars                                           | `TenantOnboardingSchema`           |
| Tenant `name`     | required                                                             | schema                             |
| Tenant `type`     | required (onboarding)                                                | `TenantOnboardingSchema`           |
| `contactPerson`   | required (onboarding)                                                | schema                             |
| `email`           | required, valid email (onboarding)                                   | schema                             |
| `phone`           | required, `^\+?[1-9][\d\s-]{7,19}$`; composed with country dial code | schema, `TenantOnboardingPage.tsx` |
| `address`         | required (onboarding)                                                | schema                             |
| `taxId` (GSTIN)   | valid 15-char GSTIN when `taxInvoicingEnabled`                       | `refineTenantGstin`                |
| `status`          | enum Active/Inactive/Suspended/Pending (default Active)              | schema                             |
| `workspacePlan`   | legacy enum free/basic/growth/business/enterprise (live UI tiers: `Free`, `Basic`, `Growth`, `Max`) | schema |
| Branch `name`     | required                                                             | `BranchSchema`                     |
| Branch `status`   | enum Active/Inactive (default Active)                                | `BranchSchema`                     |
| Department `name` | required                                                             | `DepartmentSchema`                 |

### Server-side (`createTenantAndBootstrapOwner`) *(legacy code reference — not directly observable in browser UI)*

Id pattern, required name, numeric capacity if present, `communityChatMode` defaulted to `open`, optional strings trimmed; uniqueness in transaction. (`normalizeCreateTenantPayload`)

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

| Resource           | Create                                                 | Update                          | Delete            |
| ------------------ | ------------------------------------------------------ | ------------------------------- | ----------------- |
| `tenants/{id}`     | super admin only                                       | `tenants:write` + active-tenant | same              |
| `branches/{id}`    | `branches:create` + active-tenant + under branch limit | `branches:update`               | `branches:delete` |
| `departments/{id}` | `departments:write` + active tenant + branch           | same                            | same              |

---

## 9. Permission Matrix

| Operation              | Staff (perm-gated)          | Owner (`Admin`) | Super Admin   |
| ---------------------- | --------------------------- | --------------- | ------------- |
| Create tenant          | via callable only *(legacy)* | `Add a workspace` (live) | ✅ direct *(legacy)* |
| Read single tenant     | ✅ (any auth) *(legacy)*    | ✅              | ✅            |
| List tenants (`/tenants`) | ❌ (unless assigned) *(legacy)* | ❌ (→ `/unauthorized` live) | ✅ all *(legacy)* |
| Update tenant settings | `tenants:write` *(legacy)*  | ✅              | ✅            |
| Create branch (`/branches/new`) | `branches:create` (≤ limit) *(legacy)* | ✅ (live) | ✅ (no limit) *(legacy)* |
| Update/Delete branch   | `branches:update`/`delete` *(legacy)* | ✅ (`Edit`/`Delete` live) | ✅ |
| Manage branch billing (`/billing-invoice`) | *(not tested)* | ✅ (`Resume plan`, `Cancel plan`, `Change plan`, `Invoice history` live) | ✅ |
| Manage departments     | `departments:write` *(legacy)* | 404 in live UI | *(not tested)* |
| Bypass tier gate       | ❌ *(legacy)*               | ❌              | ✅ *(legacy)* |

---

## 10. State Model

- **Tenant status *(legacy code reference — not directly observable in browser UI)*:** Active ↔ Inactive, Active → Suspended, Pending → Active. Bootstrap = Active.
- **Branch status:** Active ↔ Inactive (`BranchSchema` *legacy*; all 5 observed live branches show Active).
- **Branch billing / auto-renew state (live UI discrepancy):** `/branches` displays `Autopay on` (next renewal `—`) for all 5 branches, whereas `/billing-invoice` displays `Auto-renew off · access until ...` for `basic branch`, `jhvbhjjhhjh`, and `newtown gym`.
- **Department:** `active` boolean (default true) *(legacy code reference — `/departments` returns 404 live)*.
- **Plan progression (live UI):** `Free` (public `/pricing` only) → `Basic` → `Growth` → `Max`. *(Legacy enum: `free → basic → growth → business → enterprise`.)*

---

## 11. Data Model

*(All Firestore schemas and transactions below are legacy code reference — not directly observable in browser UI.)*

### `tenants/{tenantId}`

Identity (`id`, `name`, `type`, `domain`), contact (`contactPerson`, `email`, `phone`, `address`, `city`, `state`, `country`, `postalCode`, `website`), `taxId` + `taxInvoicingEnabled` + `taxInclusivePrices`, `capacity`, `establishedDate`, `status`, branding (`logo`, `logoDark`, `logoWide`, `logoWideDark`, `showGymLogo`), community (`communityChatEnabled`, `communityChatMode`), `memberPauseSettings`, `workspacePlan`, `branches[]`, `defaultBranchId`, `ownerUid`, `createdByUid`, `createdAt`, `updatedAt`. (`tenants/model/schema.ts`, `createTenantAndBootstrapOwner.ts`)

### `tenants/{tenantId}/branches/{branchId}`

`id`, `name`, `tenantId`, `address`, `city`, `state`, `phone`, `capacity`, `status`, `staffDelegations` (map staffId→number), `createdAt`, `updatedAt`. (`branches/model/schema.ts`)

### `tenants/{tenantId}/branches/{branchId}/departments/{id}`

`id`, `name`, `description`, `active`, `createdAt`, `updatedAt`. (`departments/model/schema.ts`)

### Relationships

- `tenant.branches[]` mirrors branch docs; `defaultBranchId` points to one.
- `users.activeTenantId → tenants`; `users.activeBranchId/branchIds → branches`.
- Branch is the parent scope for members, subscriptions, payments, orders, invoices, attendance, staff, plans, etc.

### Derived / calculated

- `tier` claim = `tenant.workspacePlan || 'free'`.
- Tier limits/modules derived from `TIERS[tier]`.
- Branch-limit gate derived from `tenant.branches.size()` vs `maxBranches`.

### Transactions

Tenant + default branch + owner user doc written atomically in `createTenantAndBootstrapOwner` (with uniqueness check).

---

## 12. Business Calculations

*(All calculations below are legacy code reference — not directly observable in browser UI.)*

### 12.1 Tier module gating

`tierHasModule(tier, feature)` = `modules` includes `*` or the feature. (`workspaceTiers.ts`)

### 12.2 Limit check

`isWithinLimit(limitKey, currentCount)` = limit is `-1` (unlimited) or `currentCount < limit`; gate inactive for super admin / no plan. (`useWorkspaceGate.ts`)

### 12.3 Branch-limit (server)

Allow branch create if `maxBranches == -1` or `tenant.branches.size() < maxBranches`. (`firestore.rules getMaxBranches`)

### 12.4 Required tier for a feature

`getRequiredTierForModule(feature)` returns the lowest tier including the feature. (`workspaceTiers.ts`)

---

## 13. Side Effects

*(All triggers and cache behaviors below are legacy code reference — not directly observable in browser UI.)*

| Operation                       | Side effects                                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `createTenantAndBootstrapOwner` | Seeds `admin` role (if absent); creates tenant + `main` branch + owner user doc; sets owner claims; bumps `claimsUpdatedAt`. |
| `tenant.workspacePlan` change   | `onTenantUpdated` recomputes claims for all active-tenant users (batches of 10).                                             |
| Branch create                   | `createdAt`/`updatedAt` injected; list caches invalidated.                                                                   |
| Any tenant-scoped create/update | `createResource` injects timestamps and invalidates React Query lists.                                                       |

---

## 14. Dependencies

**Upstream:** Authentication (owner bootstrap, claims), `createResource` data layer, permission/tier configs (`permissions`, `workspaceTiers`, `features`) *(legacy code reference — not directly observable in browser UI)*.

**Downstream:** Every operational module is scoped under `tenants/{tenantId}/branches/{branchId}` and gated by tier:

- Members, Subscriptions, Payments, Orders, Invoices, Attendance, Plans, Fees, Staff, Lockers, Products, Leads, Reports, Community, Coupons (`Max` tier required).
- `useWorkspaceGate` is consumed wherever module visibility or quantity limits matter *(legacy code reference — not directly observable in browser UI)*.

---

## 15. Failure Conditions

| Scenario                                    | Behavior                                                                                                                               | Source                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Duplicate business id                       | `already-exists` (transaction)                                                                                                         | `createTenantAndBootstrapOwner.ts` *(legacy code reference)* |
| Invalid id/name/capacity                    | `invalid-argument`                                                                                                                     | `normalizeCreateTenantPayload` *(legacy code reference)* |
| Branch limit reached                        | Client error + Rules denial                                                                                                            | `BranchesPage.tsx`, `firestore.rules` *(legacy code reference)* |
| GSTIN invalid while enabling tax            | Zod refinement error                                                                                                                   | `refineTenantGstin` *(legacy code reference)* |
| Unauthorized tenant update                  | Rules denial                                                                                                                           | `firestore.rules` *(legacy code reference)* |
| Token not refreshed after create            | Mitigated by forced `getIdToken(true)` + `refreshSession()`                                                                            | `TenantOnboardingPage.tsx` *(legacy code reference)* |
| Plan change partial claim recompute failure | Logged per-user; others still processed                                                                                                | `userSync.ts` *(legacy code reference)* |
| Non-superadmin opens `/tenants`             | Redirects to `/unauthorized`                                                                                                           | Live UI verified (`2026-12-30`)       |
| Opening `/departments`                      | Returns 404 Not Found                                                                                                                  | Live UI verified (`2026-12-30`)       |

---

## 16. Edge Cases

- **Auto-slug vs manual id:** manual edits disable auto-slug; id normalized to `[a-z0-9-]` (`TenantOnboardingPage.tsx`) *(legacy code reference — not directly observable in browser UI)*.
- **Phone composition:** stored as `dialCode + localDigits`; max digits per country (`TenantOnboardingPage.tsx`) *(legacy code reference — not directly observable in browser UI)*.
- **Legacy bootstrap (`setupBusinessClaims`):** only owner/super-admin; creates `main` branch + admin role if missing *(legacy code reference — not directly observable in browser UI)*.
- **No plan set:** `useWorkspaceGate.gateActive = false` → all modules visible (pre-plan grace) *(legacy code reference — not directly observable in browser UI)*.
- **Branch fetch failure at session build:** session still valid with `branch = undefined` (`01-authentication.md`) *(legacy code reference — not directly observable in browser UI)*.
- **`staffDelegations` on branch:** present in schema for per-staff numeric delegation, used by staff/branch delegation logic (see `13-staff.md`) *(legacy code reference — not directly observable in browser UI)*.

---

## 17. External Integrations

| Integration                             | Purpose                                                                     | Source                                            |
| --------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| **Razorpay Invoices (`rzp.io/rzp/...`)**| External hosted invoice history links per branch inside `/billing-invoice`. | Live UI verified (`2026-12-30`)                   |
| Firebase Firestore                      | Tenant/branch/department storage, tier source of truth.                     | `createResource`, `firestore.rules` *(legacy code reference)* |
| Firebase Cloud Functions                | Server-owned tenant creation and claim recomputation.                       | `createTenantAndBootstrapOwner.ts`, `userSync.ts` *(legacy code reference)* |
| (Indirect) Payment gateways / Tax (GST) | Configured per tenant for billing; 18% GST shown on `/pricing`.             | Live UI; `tenant.taxId`, `tenant-settings` *(legacy code reference)* |

---

## 18. Known Functional Limitations & Live Discrepancies

| Item                               | Status / Type                  | Evidence                                                                                                                                                                    |
| ---------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar vs `/branches` count mismatch | **Live discrepancy #1**     | Sidebar branch switcher shows **3** branches (`basic branch`, `Main Branch`, `max branch`), while `/branches` and `/billing-invoice` show **5** Active/paid branches (also `jhvbhjjhhjh`, `newtown gym`). |
| Autopay status mismatch            | **Live discrepancy #2**        | `/branches` shows `Autopay on` (with `—` next renewal) for all 5 branches, while `/billing-invoice` shows `Auto-renew off · access until ...` for `basic branch`, `jhvbhjjhhjh`, and `newtown gym`. |
| `/branches/new` breadcrumb         | **Live UI bug**                | Breadcrumb displays `Workspace settings > Settings` instead of `Branches > Add Branch`.                                                                                     |
| `/departments` route               | **404 Not Found**              | Returns 404 in live UI despite legacy `DepartmentsPage` code reference.                                                                                                     |
| Public `/pricing` paid-tier CTAs   | **Inquiry-only**               | Public `/pricing` only shows `Contact us` for paid tiers (`Basic`, `Growth`, `Max`); `Get started` → `/onboarding?tier=free` only appears on `Free`. In-app `/billing-invoice` handles live per-branch `Change plan`, `Cancel plan`, `Resume plan` (without `Free`). |
| `/settings` Danger Zone            | **No action buttons rendered** | Shows `"You own this workspace, so you can't leave it directly. Transfer ownership or delete the workspace instead."` with **no buttons rendered**.                         |
| Tenant deletion (self-service)     | **Not implemented**            | Rules allow delete only for super admin / `tenants:write` *(legacy code reference)*; no live UI button in `/settings` Danger Zone.                                          |
| Branch transfer of data            | **Not implemented**            | No cross-branch data migration logic present *(legacy code reference)*.                                                                                                     |
| Tier limit enforcement breadth     | **Partial**                    | Hard-enforced for branches (Rules); members/plans/staff limits enforced in UI via `useWorkspaceGate` but not universally in Rules *(legacy code reference)*.               |
| `domain` / multi-domain            | **Defined, unused**            | `domain` field in schema with no resolution logic found *(legacy code reference)*.                                                                                          |

---

## 19. Traceability

*(File paths below are legacy code reference — not directly observable in browser UI.)*

| Behavior                                | Implementation                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------- |
| Tenant schema & validation              | `src/features/tenants/model/schema.ts`                                                   |
| Tenant service (CRUD)                   | `src/features/tenants/tenantsService.ts`                                                 |
| Owner onboarding UI                     | `src/features/tenants/components/TenantOnboardingPage.tsx`                               |
| Super-admin tenant admin                | `src/features/tenants/components/TenantsPage.tsx` (`SuperAdminGuard` in `main.tsx`)      |
| Tenant settings editor                  | `src/features/tenant-settings/components/TenantSettingsPage.tsx` (see `16-settings.md`)  |
| Server tenant bootstrap                 | `functions/src/createTenantAndBootstrapOwner.ts`                                         |
| Legacy bootstrap                        | `functions/src/setupBusinessClaims.ts`                                                   |
| Branch schema/service/UI                | `src/features/branches/{model/schema.ts,branchesService.ts,components/BranchesPage.tsx}` |
| Department schema/service/UI            | `src/features/departments/*`                                                             |
| Tier definitions & helpers              | `src/configs/workspaceTiers.ts`                                                          |
| Tier gate hook                          | `src/hooks/useWorkspaceGate.ts`                                                          |
| Tier permission filtering               | `functions/src/utils/permissionClaims.ts`                                                |
| Plan-change claim recompute             | `functions/src/userSync.ts` (`onTenantUpdated`)                                          |
| Tenant-scoped data layer                | `src/lib/createResource.ts`                                                              |
| Access rules (tenant/branch/department) | `firestore.rules` (lines ~338–425, ~608–621)                                             |
