# 02 — Tenant Management

## 1. Module Overview

### Purpose

Tenant Management defines the **workspace** (a gym/studio business), its **branches** (physical locations), and **departments**. It establishes the multi-tenant boundary that scopes every other module's data and the **subscription tier** that gates which features a workspace may use.

### Scope

- Tenant (workspace) creation, identity, status, and configuration.
- Branch creation/management within a tenant (multi-location).
- Departments within a branch (staff organization).
- Workspace tier/plan model and its limits (members, staff, branches, plans, SMS, retention).
- Super-admin tenant administration.

Detailed gym-settings form fields are specified in `16-settings.md`; owner-bootstrap authentication mechanics are in `01-authentication.md`.

### Business Objectives

- Enforce strict data isolation: every branch-scoped collection lives under `tenants/{tenantId}/branches/{branchId}/...`.
- Bind each user session to one active tenant + active branch.
- Monetize via tiers: features and quantitative limits scale with `workspacePlan`.

### Responsibilities

- Own tenant creation (server-only, transactional).
- Maintain the canonical `branches` array and `defaultBranchId` on the tenant.
- Provide tier definitions, module gating (`useWorkspaceGate`), and limit enforcement.

---

## 2. Business Concepts

| Concept                   | Definition                                                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tenant / Workspace**    | A business account (`tenants/{tenantId}`). The root of all tenant-scoped data. `id` is a human-chosen slug (e.g. `fitzo-downtown`).          |
| **Branch**                | A location within a tenant (`tenants/{tenantId}/branches/{branchId}`). The default branch id is `main`. Branch scopes most operational data. |
| **Department**            | An organizational unit within a branch for grouping staff (`.../departments/{id}`).                                                          |
| **Workspace Plan / Tier** | `tenant.workspacePlan` ∈ {free, basic, growth, business, enterprise}. Determines allowed feature modules and numeric limits.                 |
| **Tier Module**           | An `AppFeature` enabled for a tier. Permissions for non-included features are stripped from `pMask`.                                         |
| **Tier Limit**            | A numeric cap (`maxMembers`, `maxStaff`, `maxBranches`, `maxPlans`, `smsQuota`, `dataRetentionMonths`); `-1` = unlimited.                    |
| **Owner**                 | The user who created the tenant (`tenant.ownerUid`), seeded with the `admin` role (all features `full`).                                     |
| **Active Tenant/Branch**  | `users.activeTenantId` / `users.activeBranchId`, mirrored into claims and used by the data layer for scoping.                                |

---

## 3. Actors

| Actor                          | Responsibilities / Permissions                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| **Workspace Owner (admin)**    | Created at tenant bootstrap. Full feature access; can manage branches, departments, settings, staff.    |
| **Staff with `branches:*`**    | May create/update/delete branches within their active tenant (subject to tier branch limit).            |
| **Staff with `departments:*`** | May manage departments within their active branch.                                                      |
| **Staff with `tenants:write`** | May update the tenant document (settings).                                                              |
| **Super Admin**                | May create/update/delete any tenant; bypasses tier gates; administers all workspaces via `TenantsPage`. |
| **Authenticated user (any)**   | May `get` a single tenant doc (e.g., business-ID availability check) but not list all tenants.          |

---

## 4. Entry Points

| Entry point                                     | Type                          | Trigger                                           |
| ----------------------------------------------- | ----------------------------- | ------------------------------------------------- |
| `/create-business` (`TenantOnboardingPage`)     | Route (`RequireFirebaseAuth`) | Owner creates a workspace.                        |
| `createTenantAndBootstrapOwner`                 | Cloud Function (callable)     | Server-side tenant + owner bootstrap.             |
| `setupBusinessClaims`                           | Cloud Function (legacy)       | Bootstrap claims for an already-owned tenant.     |
| `/branches` (`BranchesPage`)                    | Route                         | Manage branches.                                  |
| `/departments` (`DepartmentsPage`)              | Route                         | Manage departments.                               |
| `/tenants` (`TenantsPage`, `SuperAdminGuard`)   | Route                         | Super-admin tenant administration.                |
| `/tenant-settings` (`TenantSettingsPage`)       | Route                         | Edit tenant configuration (see `16-settings.md`). |
| `tenantsApi` / `branchesApi` / `departmentsApi` | Client services               | CRUD via `createResource`.                        |
| `onTenantUpdated`                               | Firestore trigger             | Recompute user claims on tier change.             |

---

## 5. Features

### 5.1 Workspace Creation (Owner Onboarding)

- **Purpose:** Stand up a new tenant with a default branch and an owner admin.
- **Description:** `TenantOnboardingPage` collects business details, validates a unique business id, and calls `createTenantAndBootstrapOwner`. The server transactionally creates `tenants/{id}`, `branches/main`, the owner `users` doc, seeds the `admin` role if missing, and sets owner claims.
- **Preconditions:** Authenticated Firebase user; business id matches `^[a-z0-9-]{3,40}$` and is unused; required fields present.
- **Postconditions:** Tenant `Active` on `free` plan; owner is `admin` with `activeTenantId`/`activeBranchId = main`; client refreshes token and enters `/`.

### 5.2 Business-ID Availability Check

- **Purpose:** Prevent collisions and reserve a workspace slug.
- **Description:** On blur, `tenantsApi.api.get('', id)` checks existence; UI shows available/taken. Auto-slug from business name unless manually edited.
- **Preconditions:** Id length ≥ 3.
- **Postconditions:** Visual availability indicator; final uniqueness enforced server-side in the create transaction.

### 5.3 Branch Management

- **Purpose:** Support multiple physical locations.
- **Description:** Create/update/delete branches via `branchesApi`. Creation blocked when branch count ≥ tier `maxBranches`.
- **Preconditions:** `branches:create/update/delete`; within branch limit.
- **Postconditions:** Branch doc under the tenant; `createdAt`/`updatedAt` set.

### 5.4 Department Management

- **Purpose:** Organize staff by department within a branch.
- **Description:** CRUD via `departmentsApi`; `active` flag toggles availability.
- **Preconditions:** `departments:*`; active branch matches.
- **Postconditions:** Department doc under the branch.

### 5.5 Tier Gating & Limits

- **Purpose:** Enforce plan-based feature and quantity limits.
- **Description:** `useWorkspaceGate` exposes `hasModule`, `isWithinLimit`, `getLimit` based on `tenant.workspacePlan`. Gates are inactive for super admins and when no plan is set.
- **Preconditions:** A `workspacePlan` is set on the tenant.
- **Postconditions:** UI hides/blocks gated modules; create actions blocked at limits.

### 5.6 Super-Admin Tenant Administration

- **Purpose:** Platform-level workspace oversight.
- **Description:** `TenantsPage` (guarded) lists/edits tenants. Claims recompute for all tenant users when the plan changes.

---

## 6. Business Workflows

### 6.1 Create Workspace (primary)

1. Owner opens `/create-business`.
2. Enters name → id auto-slugged; availability checked on blur.
3. Submits → `createTenantAndBootstrapOwner` callable.
4. Server `ensureAdminRoleExists`; transaction creates tenant + `main` branch + owner user doc (rejects if id exists).
5. Server builds & sets owner claims (`role: admin`, `activeTenantId`, `activeBranchId: main`, `tier: free`); bumps `claimsUpdatedAt`.
6. Client force-refreshes token, `refreshSession()`, navigates to `/`.

### 6.2 Add Branch (alternate)

1. User opens `/branches`, clicks Add.
2. If branch count ≥ `maxBranches`, action blocked with upgrade message (client) and rejected by Rules (`getMaxBranches()` check).
3. Otherwise branch created under the tenant.

### 6.3 Change Plan (alternate)

1. Plan changes on `tenants/{id}.workspacePlan` (admin/super-admin path).
2. `onTenantUpdated` recomputes claims for all users with that `activeTenantId` (batches of 10), refreshing each `pMask`/`tier`.
3. Active clients pick up new claims via the `claimsUpdatedAt` listener.

### 6.4 Exceptional Flows

- **Duplicate business id:** transaction throws `already-exists` → surfaced as error.
- **Invalid id/name/capacity:** `invalid-argument` from `normalizeCreateTenantPayload`.
- **Branch limit reached:** client notification + Rules denial.
- **Inactive/Suspended tenant:** session denied at auth validation (`01-authentication.md`).

### 6.5 State Diagram — Tenant Status

```
[Active] <-> [Inactive]
[Active] -> [Suspended]
[Pending] -> [Active]
```

(`status` ∈ {Active, Inactive, Suspended, Pending}; bootstrap sets `Active`.)

---

## 7. Business Rules

| #     | Rule                                                                                                                    | Source                                                        |
| ----- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| BR-1  | Tenant id must match `^[a-z0-9-]{3,40}$`, lowercased, and be globally unique.                                           | `createTenantAndBootstrapOwner.ts`, `tenants/model/schema.ts` |
| BR-2  | Workspace creation is server-owned; clients cannot create `tenants` directly (Rules allow create only for super admin). | `firestore.rules`                                             |
| BR-3  | New tenants start `status: Active`, `workspacePlan: free`, `defaultBranchId: main`, `branches: ['main']`.               | `createTenantAndBootstrapOwner.ts`                            |
| BR-4  | Owner is recorded as `ownerUid`/`createdByUid` and assigned the `admin` role with every feature `full`.                 | `createTenantAndBootstrapOwner.ts`                            |
| BR-5  | Every tenant has a `main` branch created at bootstrap.                                                                  | `createTenantAndBootstrapOwner.ts`                            |
| BR-6  | Branch creation is blocked when `branches.size() >= maxBranches` (unless unlimited `-1`).                               | `firestore.rules`, `BranchesPage.tsx`, `useWorkspaceGate`     |
| BR-7  | Tier modules hard-gate feature permissions; enterprise tier = `['*']` (all).                                            | `workspaceTiers.ts`, `permissionClaims.filterByTier`          |
| BR-8  | Core resources (settings, files, branches, users, roles, tenants, reports) are never tier-gated.                        | `permissionClaims.ts`                                         |
| BR-9  | Tier limits: free(50 members/1 staff/1 branch/3 plans/0 SMS/6mo), basic, growth, business, enterprise(unlimited).       | `workspaceTiers.ts`                                           |
| BR-10 | GST tax invoicing requires a valid 15-char GSTIN before it can be enabled.                                              | `tenants/model/schema.ts refineTenantGstin`                   |
| BR-11 | Tenant updates require `tenants:write` and active-tenant match (or super admin).                                        | `firestore.rules`                                             |
| BR-12 | Any signed-in user may `get` a single tenant doc (availability), but listing is restricted.                             | `firestore.rules`                                             |
| BR-13 | Plan change recomputes claims for all affected users automatically.                                                     | `userSync.ts onTenantUpdated`                                 |
| BR-14 | Branches/departments are scoped by `activeTenantId` (+ `activeBranchId` for departments).                               | `firestore.rules`                                             |

---

## 8. Validation Rules

### Client-side (Zod / form)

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
| `workspacePlan`   | enum free/basic/growth/business/enterprise                           | schema                             |
| Branch `name`     | required                                                             | `BranchSchema`                     |
| Branch `status`   | enum Active/Inactive (default Active)                                | `BranchSchema`                     |
| Department `name` | required                                                             | `DepartmentSchema`                 |

### Server-side (`createTenantAndBootstrapOwner`)

Id pattern, required name, numeric capacity if present, `communityChatMode` defaulted to `open`, optional strings trimmed; uniqueness in transaction. (`normalizeCreateTenantPayload`)

### Firestore Rules

| Resource           | Create                                                 | Update                          | Delete            |
| ------------------ | ------------------------------------------------------ | ------------------------------- | ----------------- |
| `tenants/{id}`     | super admin only                                       | `tenants:write` + active-tenant | same              |
| `branches/{id}`    | `branches:create` + active-tenant + under branch limit | `branches:update`               | `branches:delete` |
| `departments/{id}` | `departments:write` + active tenant + branch           | same                            | same              |

---

## 9. Permission Matrix

| Operation              | Staff (perm-gated)          | Owner (admin) | Super Admin   |
| ---------------------- | --------------------------- | ------------- | ------------- |
| Create tenant          | via callable only           | —             | ✅ direct     |
| Read single tenant     | ✅ (any auth)               | ✅            | ✅            |
| List tenants           | ❌ (unless assigned)        | own tenant    | ✅ all        |
| Update tenant settings | `tenants:write`             | ✅            | ✅            |
| Create branch          | `branches:create` (≤ limit) | ✅ (≤ limit)  | ✅ (no limit) |
| Update/Delete branch   | `branches:update`/`delete`  | ✅            | ✅            |
| Manage departments     | `departments:write`         | ✅            | ✅            |
| Bypass tier gate       | ❌                          | ❌            | ✅            |

---

## 10. State Model

- **Tenant status:** Active ↔ Inactive, Active → Suspended, Pending → Active. Bootstrap = Active.
- **Branch status:** Active ↔ Inactive (`BranchSchema`).
- **Department:** `active` boolean (default true).
- **Plan progression:** free → basic → growth → business → enterprise (monotonic feature/limit expansion). No automated downgrade logic in this module.

---

## 11. Data Model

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

| Operation                       | Side effects                                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `createTenantAndBootstrapOwner` | Seeds `admin` role (if absent); creates tenant + `main` branch + owner user doc; sets owner claims; bumps `claimsUpdatedAt`. |
| `tenant.workspacePlan` change   | `onTenantUpdated` recomputes claims for all active-tenant users (batches of 10).                                             |
| Branch create                   | `createdAt`/`updatedAt` injected; list caches invalidated.                                                                   |
| Any tenant-scoped create/update | `createResource` injects timestamps and invalidates React Query lists.                                                       |

---

## 14. Dependencies

**Upstream:** Authentication (owner bootstrap, claims), `createResource` data layer, permission/tier configs (`permissions`, `workspaceTiers`, `features`).

**Downstream:** Every operational module is scoped under `tenants/{tenantId}/branches/{branchId}` and gated by tier:

- Members, Subscriptions, Payments, Orders, Invoices, Attendance, Plans, Fees, Staff, Lockers, Products, Leads, Reports, Community.
- `useWorkspaceGate` is consumed wherever module visibility or quantity limits matter (e.g., branches, plans, members).

---

## 15. Failure Conditions

| Scenario                                    | Behavior                                                    | Source                                |
| ------------------------------------------- | ----------------------------------------------------------- | ------------------------------------- |
| Duplicate business id                       | `already-exists` (transaction)                              | `createTenantAndBootstrapOwner.ts`    |
| Invalid id/name/capacity                    | `invalid-argument`                                          | `normalizeCreateTenantPayload`        |
| Branch limit reached                        | Client error + Rules denial                                 | `BranchesPage.tsx`, `firestore.rules` |
| GSTIN invalid while enabling tax            | Zod refinement error                                        | `refineTenantGstin`                   |
| Unauthorized tenant update                  | Rules denial                                                | `firestore.rules`                     |
| Token not refreshed after create            | Mitigated by forced `getIdToken(true)` + `refreshSession()` | `TenantOnboardingPage.tsx`            |
| Plan change partial claim recompute failure | Logged per-user; others still processed                     | `userSync.ts`                         |

---

## 16. Edge Cases

- **Auto-slug vs manual id:** manual edits disable auto-slug; id normalized to `[a-z0-9-]`. (`TenantOnboardingPage.tsx`)
- **Phone composition:** stored as `dialCode + localDigits`; max digits per country. (`TenantOnboardingPage.tsx`)
- **Legacy bootstrap (`setupBusinessClaims`):** only owner/super-admin; creates `main` branch + admin role if missing.
- **No plan set:** `useWorkspaceGate.gateActive = false` → all modules visible (pre-plan grace).
- **Branch fetch failure at session build:** session still valid with `branch = undefined`. (`01-authentication.md`)
- **`staffDelegations` on branch:** present in schema for per-staff numeric delegation, used by staff/branch delegation logic (see `13-staff.md`).

---

## 17. External Integrations

| Integration                             | Purpose                                                                     | Source                                            |
| --------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| Firebase Firestore                      | Tenant/branch/department storage, tier source of truth.                     | `createResource`, `firestore.rules`               |
| Firebase Cloud Functions                | Server-owned tenant creation and claim recomputation.                       | `createTenantAndBootstrapOwner.ts`, `userSync.ts` |
| (Indirect) Payment gateways / Tax (GST) | Configured per tenant for billing; specified in Settings/Payments chapters. | `tenant.taxId`, `tenant-settings`                 |

---

## 18. Known Functional Limitations

| Item                               | Status                             | Evidence                                                                                                                           |
| ---------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| In-app plan upgrade/downgrade flow | **Not implemented in this module** | Onboarding fixes `free`; "Change Plan" links to `/pricing`; plan change handled externally/admin.                                  |
| Tenant deletion (self-service)     | **Not implemented**                | Rules allow delete only for super admin / `tenants:write`; no UI flow.                                                             |
| Branch transfer of data            | **Not implemented**                | No cross-branch data migration logic present.                                                                                      |
| Tier limit enforcement breadth     | **Partial**                        | Hard-enforced for branches (Rules); members/plans/staff limits enforced in UI via `useWorkspaceGate` but not universally in Rules. |
| `domain` / multi-domain            | **Defined, unused**                | `domain` field in schema with no resolution logic found.                                                                           |

---

## 19. Traceability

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
