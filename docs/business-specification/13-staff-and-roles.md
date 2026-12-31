# 13 — Staff & Roles

> **Live UI Audit:** Verified `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Includes Jira issues logged during `2026-12-28`–`2026-12-30` audits (`SD-567`, `SD-568`, `SD-572`, `SD-576`, `SD-577`, `SD-578`, `SD-579`, `SD-580`, `SD-581`, `SD-582`, `SD-583`, `SD-584`).
>
> **Note on backend references:** Firestore paths, `pMask` claim compilation, Cloud Function triggers, security rules, and source file paths preserved from the prior specification are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Manages the workspace **team** across an expanded Staff workspace with **3 top view radios**: **`Staff`** (`/staff`), **`Leaves`** (`/staff/leaves`), and **`Payroll`** (`/staff/payroll` + `/staff/payroll/salaries`), plus read-only **`/staff/roles`** and self-service **`/me?view=attendance`** / **`/me?view=payslips`**. Legacy routes `/roles` and `/departments` now return **404**, and `/users` redirects `Admin` to `/unauthorized`.

### Scope

- Branch-scoped Staff directory (`All`, `Active`, `Inactive`, `Archived`), archive/restore/delete, and search.
- 4-step Staff onboarding & edit wizard (`Basic Details`, `Salary Details (Optional)`, `Personal Details (Optional)`, `Payment Information (Optional)`).
- Staff Detail Drawer (`Overview`, `Insights`, `Attendance`, `Leaves`, `Payroll`).
- Read-only system Roles & permissions viewer (`/staff/roles`, 8 roles).
- **Leaves module (`/staff/leaves`)** with 6 tabs, leave policies, approval actions, and CSV export.
- **Payroll module (`/staff/payroll` & `/staff/payroll/salaries`)** with monthly runs, payslip breakdown drawer, adjustments, and print/export.
- Self-service staff views (`/me?view=attendance` and `/me?view=payslips`).
- Updated seat limits per plan (`Free` 1, `Basic` 5, `Growth` 10, `Max` Unlimited).
- Claim compilation (`pMask`), per-staff `featureOverrides`, invite creation, and triggers *(legacy code reference — not directly observable in browser UI)*.

### Business Objectives

- Streamline staff onboarding with optional salary, personal, and payout configuration.
- Operate branch leave requests, balances, and monthly payroll drafts from one workspace.
- Enforce role-based access control and plan-based seat limits.

### Responsibilities

- Persist staff profiles, leave records, payroll drafts, and invites.
- Compile roles + overrides + tier into `pMask` claims *(legacy code reference — not directly observable in browser UI)*.
- Propagate role/override changes to affected users' claims *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept              | Definition |
| -------------------- | ---------- |
| **Staff**            | Branch team member with profile, role, login invite status, active/archived state, optional salary/leave quotas, personal details, and payment method. *(Legacy schema: `tenants/{tid}/branches/{bid}/staffs/{id}` — not directly observable in browser UI.)* |
| **Role**             | Read-only system role defining access levels (`View`, `Manage`, `Full`) across modules. 8 roles live (`Admin`, `Manager`, `Trainer`, `Receptionist`, `House Keeper`, `Cleaner`, `Electrician`, `Others`). *(Legacy schema: root `roles/{roleId}` — not directly observable in browser UI.)* |
| **Leave**            | Staff time-off request (`Pending`, `Approved`, `Rejected`, `Cancelled`), balance, or leave type (`Casual leave`, `Unpaid leave`, `Sick leave`; half-days enabled). |
| **Payroll**          | Monthly draft run tracking `Net pay`, `Paid`, `Still to pay`, `PT sessions`, attendance counts, earnings, deductions, adjustments, and payslips. |
| **Feature level**    | `none` / `view` / `manage` / `full` per `AppFeature` (live UI legend shows `View`, `Manage`, `Full`). *(Legacy code reference.)* |
| **Permission / pMask** | `resource:action` strings encoded into `pMask` custom claim; `*` = wildcard *(legacy code reference — not directly observable in browser UI)*. |
| **Feature override** | Per-staff delta on top of role feature levels *(legacy code reference — not directly observable in browser UI)*. |
| **Department**       | Legacy grouping entity; `/departments` now returns **404** in live UI. *(Legacy schema: `.../departments/{id}`.)* |
| **System role**      | Seeded global role; `superadmin` is not assignable or shown in `/staff/roles`. |

---

## 3. Actors

| Actor                          | Responsibilities / Permissions |
| ------------------------------ | ------------------------------ |
| **Admin (live tested)**        | Full access to `/staff`, `/staff/leaves`, `/staff/payroll`, `/staff/roles` (read-only), and own self-service `/me`. Redirected to `/unauthorized` on `/users`. |
| **Manager**                    | Access to 44 modules (`View` 9, `Manage` 35) per `/staff/roles`; missing `Offers`, `Coupons`, `Campaigns`, `SMS`, `WhatsApp`, `Branch Settings`, `Billing & Invoices`. *(Discrepancy: shows `View` on `Leaves` despite description claiming managers approve leaves.)* |
| **Trainer / Receptionist / Support Roles** | Selectable from 8 roles (`Trainer` adds 19 multi-select `Trainer categories`); self-service via `/me?view=attendance` and `/me?view=payslips`. |
| **Super Admin**                | Config-only role; manage roles/users/multi-branch; bypass all (`pMask: '*'`) *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `staffs:*`**      | Manage staff at their branch; send invites *(legacy code reference — not directly observable in browser UI)*. |
| **Staff (self)**               | Logged-in Admin self row in `/staff` shows `Edit` only (no `more` menu). Cannot edit own `featureOverrides` *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                         | Type                    | Live Behavior / Notes |
| ----------------------------------- | ----------------------- | --------------------- |
| `/staff`                            | Route                   | Staff directory (`Staff` top view radio). Filters, search, `Add Staff`, row actions. |
| `/staff?profile=new`                | Query route             | 4-step Staff Onboarding Wizard (`Basic Details` → `Salary Details (Optional)` → `Personal Details (Optional)` → `Payment Information (Optional)`). |
| `/staff?profile=<id>&step=basic`    | Query route             | Edit existing staff (`step=basic`, `salary`, `personal`, or `payment`). |
| `/staff?staff=<id>`                 | Query route             | Staff Detail Drawer with 5 tabs: `Overview`, `Insights`, `Attendance`, `Leaves`, `Payroll`. |
| `/staff/roles`                      | Route                   | Read-only system roles viewer (8 roles; no create-custom-role button, no `superadmin`). |
| `/staff/leaves`                     | Route                   | **NEW:** 6-tab Leave Management workspace (`Leaves` top view radio). |
| `/staff/payroll`                    | Route                   | **NEW:** Monthly Payroll run (`Payroll` top view radio). |
| `/staff/payroll/salaries`           | Route                   | **NEW:** Salary list (`STAFF`, `SALARY`, `PAY TO`, `PROFILE`). |
| `/me?view=attendance` / `/me?view=payslips` | Route           | **NEW:** Self-service staff attendance and payslips views. |
| `/roles`                            | Legacy route            | Returns **404** in live UI. |
| `/departments`                      | Legacy route            | Returns **404** in live UI. |
| `/users`                            | Legacy route            | Redirects `Admin` to `/unauthorized`. |
| `InviteService.createAndSendInvite` | Client service          | Create invite *(legacy code reference — not directly observable in browser UI)*. |
| `onStaffAccessToggleUpdated` / `onRoleUpdated` / `onStaffCreated` / `onStaffDeleted` | Triggers | Claim recomputation and `staffCount` counters *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Staff Directory (`/staff`)

- **Top view radios:** `Staff`, `Leaves`, `Payroll`.
- **CTA:** `Add Staff` — **disables automatically at 10 non-archived staff** on Growth Plan with **no tooltip or banner** explaining why.
- **Filters:** `All`, `Active`, `Inactive`, `Archived` (`All` excludes `Archived`).
- **Search:** `Search staff...`, `Clear search`, and trimmed chip `Search: “...”`.
- **Table columns:** `STAFF`, `ROLE`, `LOGIN` (`Joined` / `—`), `STATUS`, `ACTIONS`.
- **Row actions:**
  - Active/Inactive rows: `Edit`, `more` → `Archive`.
  - Archived rows: `Edit`, `more` → `Restore`, `Delete permanently`.
  - Logged-in Admin self row: `Edit` only.

### 5.2 4-Step Staff Onboarding / Edit Wizard (`/staff?profile=new` or `?profile=<id>&step=basic/salary/personal/payment`)

1. **`Basic Details`:**
   - `Name`
   - `Phone` (`+91`)
   - `Role` (8 assignable roles: `Admin`, `Manager`, `Trainer`, `Receptionist`, `House Keeper`, `Cleaner`, `Electrician`, `Others`; `superadmin` not assignable) + **`View Role Access`** drawer
   - `Trainer categories` (19 multi-select options shown when role is `Trainer`)
   - `Active` switch
   - `Joining date`
   - `Shift timing (optional)` (`Starts` / `Ends`)
   - `Profile photo` (`Upload photo`)
   - `Login invite` (`Send a login invite after saving` → `Email Address`)
2. **`Salary Details (Optional)`:**
   - `Pay basis`: `Monthly salary` or `Per day`
   - `Leave quotas`: `Casual leave`, `Sick leave` (0–365 each; see `SD-579`)
   - `Salary structure`: `Annual CTC`, `Monthly CTC`, `Basic %`, `Add allowance` — or `Pay per day worked` when `Per day` is selected
   - `Statutory deductions`: `Deduct Professional Tax` (manual per-month ₹; see `SD-581` / `SD-582`)
   - `Incentives`: `PT pay per session`, `Sales incentive %` (see `SD-578`)
   - `Commission on services`: `₹` / `%`, `Count commission in` (see `SD-578`)
   - `Other benefits`: `Add benefit`
   - **Footer:** `Back`, `Skip payroll`, `Save and Continue` (disabled on Step 2 validation errors).
3. **`Personal Details (Optional)`:**
   - `Date of birth`
   - `Father's name`
   - `PAN` (see `SD-583` / `SD-584`)
   - `Differently abled type`: `None`, `Locomotor`, `Hearing`, `Visual`, `Speech`, `Other`
   - `Personal email`
   - `Residential address`: `Address line 1/2`, `City`, `State`, `PIN code`
   - **Note:** `Save and Continue` stays enabled when invalid and validates on click.
4. **`Payment Information (Optional)`:**
   - `Payment method`:
     - `Bank transfer`: Account holder, Account number (6–20 digits), IFSC
     - `UPI`: UPI ID
     - `Cheque`
     - `Cash`
   - **Footer:** `Save and Finish`.

### 5.3 Staff Detail Drawer (`?staff=<id>`)

- **5 tabs:** `Overview`, `Insights`, `Attendance`, `Leaves`, `Payroll`.

### 5.4 Roles Viewer (`/staff/roles` — read-only)

- Lists **8 system roles**; no create-custom-role button, no `superadmin`.
- **Level legend:** `View`, `Manage`, `Full`.
- **`Admin`:** **51 modules** (all `Full`, across **13 regions**).
- **`Manager`:** **44 modules** (`View` 9, `Manage` 35); missing `Offers`, `Coupons`, `Campaigns`, `SMS`, `WhatsApp`, `Branch Settings`, `Billing & Invoices`.
- **Observed discrepancies:**
  - `Diet Plans` / `Assigned Diets` are absent under `TRAINING`.
  - `Manager` shows `View` on `Leaves` despite the role description stating managers approve leaves.

### 5.5 Leaves Module (`/staff/leaves` — NEW, 6 tabs)

- **Tabs:**
  1. `Overview`: KPIs, `Needs your action` with inline `Approve` / `Reject`, `Who’s away this week`.
  2. `Requests`: `Pending`, `Approved`, `Rejected`, `Cancelled` + filters.
  3. `Calendar`: Monthly matrix.
  4. `Balances`: `Year` selector, `Export CSV`.
  5. `Leave types`: `Casual leave` (6d paid, protected), `Unpaid leave` (no limit, protected), `Sick leave` (14d paid, removable); half-days enabled.
  6. `My leaves`: Personal leave view.
- **Actions:** `Add leave for staff`, `Apply for leave` (live balance preview).

### 5.6 Payroll Module (`/staff/payroll` & `/staff/payroll/salaries` — NEW)

- **`/staff/payroll`:**
  - Controls: Month picker, `Draft` badge, `1 without salary` link, `Approve and send payslips`, `More payroll actions` (`Recalculate`, `Export CSV`, `Turn off payroll`).
  - KPIs: `Net pay`, `Paid`, `Still to pay`, `PT sessions`.
  - **Breakdown drawer:**
    - `Attendance`: `Present`, `Weekly off`, `Holiday`, `Paid leave`, `Unpaid leave`, `Absent`.
    - `Earnings`: prorated base salary, sales incentive, unpaid deduction note — **observed discrepancy:** `2 PT` shown in grid row, yet no PT pay line appears in `Earnings`.
    - `Deductions`.
    - `Adjust this month`: `Bonus`, `Salary advance`, `Other deduction`, `Absent days fix`, `Note on payslip`.
    - `Print payslip`.
- **`/staff/payroll/salaries`:** Table columns: `STAFF`, `SALARY`, `PAY TO`, `PROFILE`.

### 5.7 Legacy RBAC & Invite Mechanics *(legacy code reference — not directly observable in browser UI)*

- `StaffAccessOverridesDialog` saves delta-only `featureOverrides`; triggers claim recompute.
- `InviteService` writes root `invites/` doc with token/hash/expiry; links `inviteId` to staff; `inviteStatus` none→invited→accepted.
- UI + Firestore rules block staff create beyond `maxStaff`.

---

## 6. Business Workflows

### 6.1 Create staff via 4-step wizard (primary)

1. Click `Add Staff` on `/staff` (disabled silently at 10 non-archived staff on Growth Plan).
2. Complete Step 1 `Basic Details` (optionally check `Send a login invite after saving` and supply `Email Address`).
3. Optionally complete Step 2 `Salary Details` (or click `Skip payroll`), Step 3 `Personal Details`, and Step 4 `Payment Information` → `Save and Finish`.
4. *(Legacy code reference — not directly observable in browser UI)* `onStaffCreated` increments `staffCount`; if invited, `InviteService.createAndSendInvite` writes root invite and `acceptInvite` links user claims.

### 6.2 Leave request & approval (primary — NEW)

1. Staff submits `Apply for leave` (live balance preview) or Admin runs `Add leave for staff` on `/staff/leaves`.
2. Pending request appears in `Overview` (`Needs your action`) and `Requests`.
3. Approver clicks inline `Approve` or `Reject`.

### 6.3 Monthly payroll run (primary — NEW)

1. Open `/staff/payroll`, select month (`Draft` badge).
2. Review KPIs, check `<N> without salary` link, inspect employee breakdown drawer, and optionally enter `Adjust this month` items (`Bonus`, `Salary advance`, `Other deduction`, `Absent days fix`, `Note on payslip`).
3. Run `Recalculate`, `Export CSV`, `Print payslip`, or `Approve and send payslips` (or `Turn off payroll` under `More payroll actions`).

### 6.4 Role / override claim pipeline *(legacy code reference — not directly observable in browser UI)*

```text
role.features --compile--> base permissions
              + staff.featureOverrides delta
              --filter by tier (plan modules)-->
              --encode--> pMask claim
```

### 6.5 Exceptional flows

- **Seat limit reached (live verified):** `Add Staff` button disables automatically at 10 non-archived staff on Growth Plan with no tooltip/banner.
- **Permission error on Step 2 save (`SD-578` / `SD-579`):** Admin receives `"Missing or insufficient permissions."` toast when saving sales incentives/service commissions or leave quotas.
- **Self-escalation *(legacy code reference)*:** Staff editing own `featureOverrides` denied by rule.
- **Unlinked staff *(legacy code reference)*:** Override/role change has no claim effect until `uid` linked.

---

## 7. Business Rules

| #     | Rule                                                                                        | Source / Verification |
| ----- | ------------------------------------------------------------------------------------------- | --------------------- |
| BR-1  | Basic staff onboarding captures `Name`, `Phone` (`+91`), and `Role` (8 assignable roles). | Live UI (`2026-12-30`); *(legacy: `staff/model/schema.ts`)* |
| BR-2  | Staff is branch-scoped (one doc per branch); branch implied by path. | *(Legacy code reference — not directly observable in browser UI: `staffService.ts`)* |
| BR-3  | `inviteStatus` ∈ none/invited/accepted. | *(Legacy code reference — not directly observable in browser UI: schema)* |
| BR-4  | `featureOverrides` stored delta-only (changed features). | *(Legacy code reference — not directly observable in browser UI: `StaffAccessOverridesDialog.tsx`)* |
| BR-5  | `active` is UI-only; not tied to claims/access. | *(Legacy code reference — not directly observable in browser UI: `StaffPage.tsx`)* |
| BR-6  | System roles live in root `roles/`; `superadmin` is not assignable or displayed in `/staff/roles`. | Live UI (`2026-12-30`); *(legacy: `rolesService.ts`, `seedStandardRoles.ts`)* |
| BR-7  | Role `permissions` derived from `features` via `compileFeatureAccessToPermissions`. | *(Legacy code reference — not directly observable in browser UI: `RolesPage.tsx:142-154`)* |
| BR-8  | Claims = role perms + overrides delta, filtered by tier, encoded to `pMask`. | *(Legacy code reference — not directly observable in browser UI: `buildBusinessClaims.ts`, `permissionClaims.ts`)* |
| BR-9  | `onRoleUpdated` recomputes claims only when `features` change. | *(Legacy code reference — not directly observable in browser UI: `userSync.ts:254-289`)* |
| BR-10 | `onStaffAccessToggleUpdated` recomputes on `featureOverrides`/`role` change (not `active`). | *(Legacy code reference — not directly observable in browser UI: `userSync.ts:192-242`)* |
| BR-11 | **Updated Seat Limits (`maxStaff`):** `Free` 1, `Basic` 5, `Growth` 10, `Max` Unlimited (per `/billing-invoice` & `/pricing`). `Add Staff` disables at 10 non-archived staff on Growth Plan. | Live UI (`2026-12-30`); *(legacy `workspaceTiers.ts` listed free 1, basic 3, growth 10, business 25, enterprise -1)* |
| BR-12 | Staff cannot edit own `featureOverrides`. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules:646-649`)* |
| BR-13 | Owner (workspace creator) gets `admin` role (all features `full`). | *(Legacy code reference — not directly observable in browser UI: `createTenantAndBootstrapOwner.ts`)* |
| BR-14 | Super admin → `pMask: '*'`. | *(Legacy code reference — not directly observable in browser UI: `buildBusinessClaims.ts:34`)* |
| BR-15 | Active branch must match claim for branch-scoped access. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules`)* |
| BR-16 | `All` filter on `/staff` excludes `Archived` staff; seat count on Growth Plan counts **non-archived** staff. | Live UI (`2026-12-30`) |
| BR-17 | Default leave types: `Casual leave` (6d paid, protected), `Unpaid leave` (no limit, protected), `Sick leave` (14d paid, removable); half-days enabled. | Live UI (`2026-12-30`) |

---

## 8. Validation Rules

### Live UI Observed Validation & Bugs

- **Step 1 (`Basic Details`):**
  - Phone error text states `"Phone must be exactly 10 digits"`, **but 8- and 9-digit numbers bypass validation** (`SD-576`).
  - `Name` and `Email` accept 250+ characters without limit, causing overflow/wrapping in Staff Detail Drawer (`SD-577`).
  - Whitespace-only `Name` (`'          '`) is accepted, producing blank-trimmed `"’s Profile"`.
  - Unchecking `Send a login invite after saving` still saves the typed email.
- **Step 2 (`Salary Details (Optional)`):**
  - `Casual leave` and `Sick leave` each accept `0–365` days independently with no combined cap (`SD-579`).
  - `Save and Continue` is **disabled** on Step 2 validation errors.
- **Step 3 (`Personal Details (Optional)`):**
  - `Save and Continue` **stays enabled** when invalid and validates on click.
  - `PAN` accepts blank spaces and duplicates across staff (`SD-583` / `SD-584`).
- **Step 4 (`Payment Information (Optional)`):**
  - `Bank transfer` validates Account number length `6–20 digits`.

### Legacy Zod / Server / Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- `StaffSchema`: `name`/`phone`/`role` required; `email` valid or empty; `inviteStatus` enum; `active` default true; `featureOverrides` record of access levels.
- `RoleSchema`: `name` required; `features` partial record; `permissions[]` derived; `scope` global/tenant; `isSystem`/`isAssignable`.
- `acceptInvite.inviterCanAssignInvite`: inviter has `staffs:create` or `*`.

| Resource               | Read                                                                                  | Write |
| ---------------------- | ------------------------------------------------------------------------------------- | ----- |
| roles (321-336)        | superadmin / own role / system roles / tenant `roles:read`/`users:read`/`staffs:read` | superadmin / `roles:write` + matching tenantId |
| invites (root 352-386) | superadmin / staff `staffs:read` / invitee by email                                   | superadmin / `staffs:write` + matching tenantId |
| staffs (623-657)       | superadmin / own / tenant+branch `staffs:read`                                        | create `staffs:create` (≤maxStaff); update `staffs:update` (not own overrides); delete `staffs:delete` |

---

## 9. Permission Matrix

| Operation                   | Super Admin *(legacy)* | Owner/Admin | Staff w/ perm *(legacy)* | Staff (self) |
| --------------------------- | ---------------------- | ----------- | ------------------------ | ------------ |
| View system roles (`/staff/roles`) | ✅ | ✅ (read-only, 8 roles) | `roles:read` | — |
| Manage custom roles         | ✅ | ❌ (no UI button; `/roles` 404) | `roles:write` | ❌ |
| Manage users / multi-branch | ✅ | ❌ (redirected to `/unauthorized`) | ❌ | ❌ |
| Manage staff (`/staff`)     | ✅ | ✅ | `staffs:*` | read own / `/me` |
| Edit own feature overrides  | ✅ | ❌ | ❌ | ❌ (blocked) |
| Send invite                 | ✅ | ✅ | `staffs:write` | ❌ |
| Manage leaves / payroll     | ✅ | ✅ (note `SD-578`/`SD-579` save errors on Admin) | role-scoped (`Manager` shows `View` on `Leaves`) | `My leaves`, `/me?view=payslips` |
| Manage departments (`/departments`) | — | ❌ (`/departments` returns 404) | — | ❌ |

### Legacy Permission Model *(legacy code reference — not directly observable in browser UI)*

- **Resources (`AppResource`, 33):** users, roles, tenants, invites, members, plans, fees, subscriptions, payments, orders, invoices, offers, staffs, departments, attendance, branches, session-plans, member-sessions, workout-charts, workoutAssignments, files, leads, reports, communityMessages, lockers, locker-rentals, products, product-categories, product-brands, product-variants, inventory, suppliers, purchase-receipts.
- **Actions (`AppAction`, 8):** create, read, update, delete, status, link-branch, refund, export.
- Format `resource:action` (e.g. `members:read`); encoded to `pMask` IDs (e.g. `5.2`); `*` wildcard.

---

## 10. State Model

- **Staff:** `Active`, `Inactive`, `Archived` (`Restore` / `Delete permanently` available on `Archived`); `inviteStatus` none → invited → accepted *(legacy enum)*.
- **Leave request:** `Pending`, `Approved`, `Rejected`, `Cancelled`.
- **Payroll run:** `Draft` badge observed; `Approve and send payslips` and `Turn off payroll` actions available.
- **Role:** Read-only system roles in live `/staff/roles`.
- **Claims:** Recomputed on role/override/branch changes *(legacy code reference — not directly observable in browser UI)*.

---

## 11. Data Model

### Legacy Core Collections *(legacy code reference — not directly observable in browser UI)*

- **`tenants/{tid}/branches/{bid}/staffs/{id}`:** `name`, `phone`, `role`, `departmentIds[]`, `email?`, `inviteStatus`, `inviteId?`, `shiftName?`/`shiftStart?`/`shiftEnd?`, `uid?`, `photoURL?`, `active`, `featureOverrides?`, timestamps. *(Live UI now also stores joining date, trainer categories, salary/leave quotas, personal details, and payment info.)*
- **`roles/{roleId}` (root):** `code?`, `name`, `permissions[]` (derived), `features` (feature→level), `scope?`, `isSystem?`, `isAssignable?`, `tenantId?`, timestamps.
- **`invites/{inviteId}` (root):** `email`, `tenantId`, `role`, `branchId`, `invitedBy`, `token`, `tokenHash`, `status`, `expiresAt`, `inviteLink`, timestamps. (See `01`.)
- **`tenants/{tid}/branches/{bid}/departments/{id}`:** `name`, etc. *(Route `/departments` now 404.)*

### Relationships

- Staff `role` → role doc *(legacy code reference)*.
- Staff `uid` → user account (`users/{uid}` with `branchIds[]`, `activeBranchId`) *(legacy code reference)*.
- `tenants/{tid}.staffCount` maintained by triggers *(legacy code reference)*.

### Derived

- `pMask` claim from role + overrides + tier *(legacy code reference — not directly observable in browser UI)*.

---

## 12. Business Calculations

### 12.1 Permissions & Claims *(legacy code reference — not directly observable in browser UI)*

- Base permissions: `compileFeatureAccessToPermissions(role.features)` (`features.ts:797-810`).
- Override delta: `buildPMaskDelta(basePerms, featureOverrides, idMap)` (`features.ts:813-844`).
- Tier filter: `filterByTier(perms, plan)` (`permissionClaims.ts:78-104`).

### 12.2 Seat Limits (`maxStaff`)

| Plan | Live Verified Limit (`/billing-invoice` & `/pricing`) | Legacy `workspaceTiers.ts` Reference |
| ---- | ----------------------------------------------------- | ------------------------------------ |
| `Free` | **1** | 1 |
| `Basic` | **5** | 3 |
| `Growth` | **10** (non-archived staff) | 10 |
| `Business` | *(not shown in live plan list)* | 25 |
| `Max` / `Enterprise` | **Unlimited** (`Max`) | Unlimited (`-1`, `Enterprise`) |

---

## 13. Side Effects *(legacy code reference — not directly observable in browser UI)*

| Operation                     | Side effects |
| ----------------------------- | ------------ |
| Create staff                  | `staffCount++`; optional invite created. |
| Delete staff                  | `staffCount--`. |
| Role features change          | `onRoleUpdated` → recompute claims for all users with role. |
| Override/role change on staff | `onStaffAccessToggleUpdated` → recompute that user's claims. |
| User role/branch change       | `onUserUpdated` → recompute claims. |
| Invite accepted               | User account linked, branch/role assigned (see `01`). |

---

## 14. Dependencies

**Upstream:** Authentication (`01`, claims/invites), Tenant (`02`, tier/branch), permissions config.

**Downstream:**

- **All modules:** access governed by `pMask`/permissions *(legacy code reference)*.
- **Branches (`02`):** staff branch scope.
- **Notifications:** invite emails/links, payslips.
- **Reports (`15`):** `/reports/staff` (`Staff sales leaderboard`, `Collections by staff`, `Staff attendance & hours`).

---

## 15. Failure Conditions

| Scenario                                  | Behavior |
| ----------------------------------------- | -------- |
| Seat limit reached (10 non-archived on Growth) | `Add Staff` button disables automatically with no tooltip/banner. |
| Admin saving incentives / service commissions / leave quotas | `"Missing or insufficient permissions."` toast (`SD-578` / `SD-579`). |
| Admin opening `/users`                    | Redirects to `/unauthorized`. |
| Visiting `/roles` or `/departments`       | Raw **404**. |
| Self-escalation attempt                   | Rule denies own `featureOverrides` edit *(legacy code reference)*. |
| Unlinked staff override change            | No claim effect until `uid` linked *(legacy code reference)*. |
| Role write with mismatched tenantId       | Rule denies *(legacy code reference)*. |
| Invite by uninvited-permission user       | `inviterCanAssignInvite` rejects on accept *(legacy code reference)*. |

---

## 16. Edge Cases

- **`active` toggle:** Cosmetic in legacy code; does not revoke access *(legacy code reference — not directly observable in browser UI)*.
- **`superadmin`:** Config-only role; filtered from assignable roles and absent from `/staff/roles`.
- **Owner = admin:** No distinct owner role *(legacy code reference)*.
- **Logged-in Admin self row:** Only `Edit` shown in `/staff` actions (no `more` / archive menu).
- **Payroll PT discrepancy (live observed):** `2 PT` shown in `/staff/payroll` grid row, but no PT pay line appears in the breakdown drawer's `Earnings` section.
- **Role access matrix discrepancies (live observed):** `Diet Plans` / `Assigned Diets` missing under `TRAINING`; `Manager` displays `View` on `Leaves` despite role description stating managers approve leaves.
- **Legacy `branch-scoped invites`:** Separate from root `invites/` *(legacy code reference)*.

---

## 17. External Integrations

| Integration                 | Purpose |
| --------------------------- | ------- |
| Firebase Auth custom claims | `pMask`/role/tenant/branch enforcement *(legacy code reference — not directly observable in browser UI)*. |
| Firestore triggers          | Claim recomputation fan-out *(legacy code reference — not directly observable in browser UI)*. |
| Email/invite link           | Staff onboarding & payslips. |

---

## 18. Known Bugs, Discrepancies & Functional Limitations

### Live Audit Jira Tickets (`2026-12-28`–`2026-12-30`)

| Ticket / Ref | Severity / Type | Summary |
| ------------ | --------------- | ------- |
| `SD-567`, `SD-568`, `SD-572` | Bug / UX | Staff profile photo camera crop/adjust missing; `Existing Files` shows `"No files found."`; unnecessary video record button. |
| `SD-576` | Validation Bug | 8- and 9-digit `Phone` numbers bypass `"Phone must be exactly 10 digits"`. |
| `SD-577` | Validation / UI Bug | 250+ char `Name` / `Email` accepted without limit, causing overflow/wrapping in Staff Detail Drawer. |
| *(Unfiled)* | Validation Bug | Whitespace-only `Name` (`'          '`) accepted (creates blank-trimmed `"’s Profile"`); unchecked login invite still saves typed email. |
| `SD-578` | Permission Bug | Admin gets `"Missing or insufficient permissions."` toast when saving `Sales incentive %` / `Commission on services`. |
| `SD-579` | Permission / Validation Bug | Admin gets `"Missing or insufficient permissions."` toast when saving leave quotas; `Casual leave` + `Sick leave` independently accept up to `365` days without a combined cap. |
| `SD-580` | Feature Request | Request to exclude `Per day` from `Salary Details`. |
| `SD-581`, `SD-582` | Feature Gap | `Statutory deductions` lacks Country/State/Financial Year selection and government slab auto-calculation (only manual per-month ₹ Professional Tax). |
| `SD-583`, `SD-584` | Validation / Gap | `PAN` accepts blank spaces / duplicates across staff; no Aadhaar option. |

### Other Functional Limitations & Discrepancies

| Item                              | Status | Evidence |
| --------------------------------- | ------ | -------- |
| `Add Staff` seat-limit UX         | **Silent disable** | Disables at 10 non-archived staff on Growth Plan with no tooltip/banner (`2026-12-30`). |
| Custom roles creation             | **Not available in UI** | `/staff/roles` is read-only (8 roles); `/roles` returns 404. |
| Departments page                  | **Removed / 404** | `/departments` returns 404 (`2026-12-30`). |
| `Manager` `Leaves` access label   | **Mismatch** | Shows `View` on `Leaves` despite description claiming managers approve leaves (`2026-12-30`). |
| `Diet Plans` / `Assigned Diets` in `/staff/roles` | **Missing** | Absent under `TRAINING` section (`2026-12-30`). |
| Payroll `PT` pay earnings line    | **Discrepancy** | `2 PT` shown in grid row, no PT pay line in breakdown `Earnings` (`2026-12-30`). |
| Step 3 vs Step 2 validation UX    | **Inconsistent** | Step 2 disables `Save and Continue`; Step 3 leaves it enabled and validates on click. |
| `active` enforcement              | **UI-only** *(legacy code ref)* | No CF/rule ties `active` to access. |
| Invite creation as Cloud Function | **Client-side** *(legacy code ref)* | `InviteService` writes Firestore directly. |
| `superadmin` assignment           | **Blocked** | Filtered from assignable roles; absent from `/staff/roles`. |

---

## 19. Traceability *(legacy code reference — not directly observable in browser UI)*

| Behavior                | Implementation |
| ----------------------- | -------------- |
| Staff schema/service/UI | `src/features/staff/{model/schema.ts,staffService.ts,components/StaffPage.tsx,StaffAccessOverridesDialog.tsx}` |
| Role schema/service/UI  | `src/features/roles/{model/schema.ts,rolesService.ts,components/RolesPage.tsx}`, `FeatureAccessEditor` |
| Permissions/masks       | `src/configs/{permissions.ts,permissionMasks.ts,features.ts,roles.ts,index.ts}` |
| Claims build            | `functions/src/utils/{buildBusinessClaims.ts,permissionClaims.ts}` |
| Invite                  | `src/features/users/services/inviteService.ts`, `functions/src/acceptInvite.ts` |
| Triggers                | `functions/src/userSync.ts` (`onStaffAccessToggleUpdated`, `onRoleUpdated`, `onUserUpdated`), `triggers/resourceCounters.ts` |
| Owner bootstrap         | `functions/src/createTenantAndBootstrapOwner.ts`, `setupBusinessClaims.ts` |
| Tier limits             | `src/configs/workspaceTiers.ts` *(outdated vs live `/billing-invoice` & `/pricing`)* |
| Guards                  | `src/features/auth/components/{AuthGuard.tsx,SuperAdminGuard.tsx}` |
| Rules                   | `firestore.rules` (roles 321-336, invites 352-386, staffs 623-657) |
