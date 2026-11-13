# 16 — Settings

## 1. Module Overview

### Purpose

Configuration surfaces for the workspace and the individual user: **gym/tenant settings** (branding, contact, tax/GST, member-pause policy, QR access), **branch settings**, **user profile/account** (profile, theme, password reset, push toggle, delete account), and **tier/billing display**. Several `/settings/*` sub-routes are nav placeholders.

### Scope

- Tenant settings (`/tenant-settings`) → `tenants/{id}`.
- Branch settings (`/branches`) → `tenants/{id}/branches/{id}`.
- User profile/account (`/settings`) → `users/{uid}`.
- Tier display (super-admin manages plan on `/tenants`).
- Tax/GST configuration.

### Business Objectives

- Configure business identity, tax compliance, and policies.
- Let users manage their own profile and notification preference.

### Responsibilities

- Persist tenant/branch/user configuration.
- Enforce edit permissions and GSTIN validation.

---

## 2. Business Concepts

| Concept                                      | Definition                                                                                                                             |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Gym settings**                             | Tenant-level branding/contact/tax/pause config on `tenants/{id}`.                                                                      |
| **Branch settings**                          | Per-location config on the branch doc.                                                                                                 |
| **Profile settings**                         | User's own `users/{uid}` fields + Auth providers.                                                                                      |
| **Tax invoicing**                            | GST mode requiring valid GSTIN.                                                                                                        |
| **Member-pause settings**                    | Tenant policy for pausing entitlements (max/min days, reason, etc.).                                                                   |
| **Tier / workspacePlan**                     | Subscription level gating modules/limits.                                                                                              |
| **`salesSettings.accessRequiresMembership`** | Boolean tenant flag (default `false`); when true, session-only members are inactive unless service `accessPolicy` is `during_service`. |
| **QR access URL**                            | `fitzo://join` deep link displayed for member onboarding.                                                                              |

---

## 3. Actors

| Actor                           | Responsibilities / Permissions                                        |
| ------------------------------- | --------------------------------------------------------------------- |
| **Staff with `tenants:update`** | Edit gym settings.                                                    |
| **Staff with `branches:*`**     | Edit branches.                                                        |
| **Any signed-in user**          | Edit own profile, theme, push toggle; reset password; delete account. |
| **Super Admin**                 | Edit `workspacePlan`; full access.                                    |
| **Staff with `files:*`**        | Upload logos/images.                                                  |

---

## 4. Entry Points

| Entry point                                  | Type           | Trigger                        |
| -------------------------------------------- | -------------- | ------------------------------ |
| `/tenant-settings` (`TenantSettingsPage`)    | Route          | Gym settings.                  |
| `/branches*` (`BranchesPage`)                | Route          | Branch CRUD.                   |
| `/settings` (`SettingsPage`)                 | Route          | Profile/account.               |
| `/tenants*` (`TenantsPage`, SuperAdminGuard) | Route          | Tier/plan management.          |
| `/pricing` (`PricingPage`)                   | Public         | Tier comparison (no checkout). |
| `deleteMyAccount`                            | Cloud Function | Self-service deletion.         |
| `NotificationSettings`                       | UI             | Push on/off (FCM token).       |

> `/settings/workspace`, `/settings/payment-gateways`, `/settings/tax`, `/settings/notifications` appear in nav but have **no page/route** (dummy features).

---

## 5. Features

### 5.1 Gym (tenant) settings

- **Purpose:** Business identity, tax, policy.
- **Description:** Edit branding (4 logos + show-logo toggle), name/description, support email/phone/website, address block, `taxId`/`taxInvoicingEnabled`/`taxInclusivePrices`, contact person, member-pause settings; **Sales & Access** toggle (`salesSettings.accessRequiresMembership` — "Require active membership for full gym access"; audit recommended before enable); QR access card (read-only display).
- **Preconditions:** `tenants:update`; pause section requires `MemberPause` module.
- **Postconditions:** `tenants/{id}` updated.

### 5.2 Branch settings

- **Purpose:** Per-location config.
- **Description:** CRUD name, address, city, state, phone, capacity, status; subject to `maxBranches`.
- **Preconditions:** `branches:*`.

### 5.3 Profile / account

- **Purpose:** Personal settings.
- **Description:** Name, phone, image, jobTitle, bio, emergency contact; theme (local); password reset email; Google link; push toggle; delete account.
- **Preconditions:** Signed in; email read-only.

### 5.4 Tier / billing display

- **Purpose:** Show plan.
- **Description:** Account menu shows tier name; super-admin edits `workspacePlan` on `/tenants`. No self-serve billing.

---

## 6. Business Workflows

### 6.1 Edit gym settings (primary)

1. Staff with `tenants:update` opens `/tenant-settings`.
2. Edits fields; GSTIN validated if tax invoicing enabled.
3. Save → `tenantsApi.useUpdate` → `tenants/{id}` (including `salesSettings` when changed).

### 6.2 Edit profile (primary)

1. User opens `/settings`, edits own fields.
2. Save → `users/{uid}` (email/role immutable).

### 6.3 Delete account (alternate)

1. User confirms email in dialog → `deleteMyAccount`.
2. Blocked if `activeTenantId` or `tenants` map exists.

### 6.4 Tier change (alternate)

1. Super-admin edits `workspacePlan` on `/tenants`.
2. Module gating recalculated via `useWorkspaceGate`.

### 6.5 Exceptional flows

- **Invalid GSTIN with tax enabled:** validation error.
- **Non-permitted edit:** save disabled / rule denies.
- **Delete account with workspace:** blocked.

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                                                                                                                 | Source                                                      |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| BR-1  | Gym settings editable only with `tenants:update`.                                                                                                                                                                                                                    | `TenantSettingsPage.tsx:337`, `firestore.rules:345-349`     |
| BR-2  | GSTIN must match GST format when `taxInvoicingEnabled`.                                                                                                                                                                                                              | `tenants/model/schema.ts:68-88`, `gstTax.ts:63-66`          |
| BR-3  | `taxInclusivePrices` editable only when tax invoicing on.                                                                                                                                                                                                            | `TenantSettingsPage.tsx:819`                                |
| BR-4  | Member-pause section requires `MemberPause` module (tier).                                                                                                                                                                                                           | `TenantSettingsPage.tsx:343`                                |
| BR-5  | Branch create limited by `maxBranches` (tier).                                                                                                                                                                                                                       | `BranchesPage.tsx:209-216`, rules                           |
| BR-6  | Profile edit cannot change `email`/`role`/`activeTenantId` (restricted fields).                                                                                                                                                                                      | `firestore.rules:306-318`                                   |
| BR-7  | Account deletion blocked if user has workspace membership.                                                                                                                                                                                                           | `deleteMyAccount.ts:38-42`                                  |
| BR-8  | `workspacePlan` edited by super-admin only.                                                                                                                                                                                                                          | `TenantsPage.tsx:181-194`                                   |
| BR-9  | QR access URL is `fitzo://join?tenantId=&branchId=` (display only).                                                                                                                                                                                                  | `TenantSettingsPage.tsx:188-191`                            |
| BR-10 | `salesSettings.accessRequiresMembership` off (default) preserves legacy session-only or facility-booking-only → `active`; on restricts those members to `inactive` unless entitlement snapshot `accessPolicy === 'during_service'` (sessions and facility bookings). | `TenantSettingsPage.tsx`, `deriveMemberEntitlementState.ts` |
| BR-11 | Currency hardcoded `INR`; no timezone/business-hours settings.                                                                                                                                                                                                       | UI formatters; schema absence                               |

---

## 8. Validation Rules

### Client (Zod)

- `TenantSchema` / `TenantSettingsUpdateSchema`: field types; GSTIN regex when tax invoicing on.
- `BranchSchema`: name + location/capacity/status.
- User profile: email read-only; restricted fields enforced.

### Server / Rules

- Tenant update: `tenants:write` + active tenant.
- Branch update: `branches:update` + tenant/branch.
- User self-update: own doc, restricted fields blocked.
- `deleteMyAccount`: workspace-membership precondition.
- GSTIN format validated server-side (`gstTax.ts`).

---

## 9. Permission Matrix

| Operation              | Staff w/ perm    | Self                 | Super Admin |
| ---------------------- | ---------------- | -------------------- | ----------- |
| Edit gym settings      | `tenants:update` | —                    | ✅          |
| Manage branches        | `branches:*`     | —                    | ✅          |
| Edit own profile       | —                | ✅                   | ✅          |
| Change `workspacePlan` | ❌               | ❌                   | ✅          |
| Upload logo/image      | `files:*`        | own avatar           | ✅          |
| Delete account         | —                | ✅ (if no workspace) | ✅          |

---

## 10. State Model

- Tenant/branch/user docs are mutable config; no lifecycle states beyond entity `status` fields.
- Account deletion is terminal (Auth + data removal per function).

---

## 11. Data Model

### `tenants/{id}` (settings-relevant)

Identity (`name`, `domain`, `type`, `description`, `notes`), contact/location (`contactPerson`, `email`, `phone`, `address`, `city`, `state`, `country`, `postalCode`, `website`), tax (`taxId`, `taxInvoicingEnabled`, `taxInclusivePrices`), branding (`logo`, `logoDark`, `logoWide`, `logoWideDark`, `showGymLogo`), ops (`capacity`, `establishedDate`, `status`, `communityChatEnabled`, `communityChatMode`), `workspacePlan`, `memberPauseSettings`, `salesSettings: { accessRequiresMembership?: boolean }`, `branches[]`, `defaultBranchId`, timestamps.

### `tenants/{id}/branches/{id}`

`name`, `address`, `city`, `state`, `phone`, `capacity`, `status`, `staffDelegations` (server-managed), `tenantId`.

### `users/{uid}` (profile)

`name`, `phone`, `image`, `jobTitle`, `bio`, `emergencyContact{name,relationship,phone}`, `email` (read-only), `fcmToken`, `branchIds[]`, `activeBranchId`, `role`, `activeTenantId`.

### Legacy/orphan

- `tenants/{id}/settings/{id}` (legacy subcollection, rules exist).
- `settings/global` (orphan `GlobalSettingsProvider`, not mounted).

### Relationships

- Tenant tax config → invoice GST (`09`).
- Member-pause settings → pause functions (`03`/`06`).
- User `fcmToken` → notifications (`17`).

---

## 12. Business Calculations

### 12.1 GSTIN-derived

Seller state = first 2 chars of GSTIN; place of supply resolution (`09`).

### 12.2 Tier limits

`maxMembers/maxStaff/maxBranches/maxPlans/smsQuota/dataRetentionMonths` per `workspacePlan`. (`workspaceTiers.ts`)

### 12.3 Tax-inclusive pricing

When `taxInclusivePrices`, GST reverse-calculated from catalog prices at invoice (`09`).

---

## 13. Side Effects

| Operation              | Side effects                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| Gym settings save      | Affects offers gym snapshot, invoices (tax), QR, member-pause behavior.                       |
| Tenant tax change      | Future invoices use new GST config.                                                           |
| `workspacePlan` change | Module/limit gating recalculated; claim `tier` updated via `onTenantUpdated` (see `01`/`13`). |
| Push toggle            | `users/{uid}.fcmToken` written/cleared.                                                       |
| Delete account         | Auth account + data removal.                                                                  |

---

## 14. Dependencies

**Upstream:** Authentication (`01`), Staff/Roles (`13`, permissions), Tenant Management (`02`).

**Downstream:**

- **Invoices (`09`):** tax config.
- **Marketing/Offers (`05`/`14`):** gym snapshot, QR.
- **Members/Subscriptions (`03`/`06`):** pause policy; `salesSettings.accessRequiresMembership` drives member status derivation.
- **Plans/Services (`05`/`20`):** service `accessPolicy` on session snapshots.
- **Notifications (`17`):** push token.
- **All modules:** tier gating.

---

## 15. Failure Conditions

| Scenario                        | Behavior                        |
| ------------------------------- | ------------------------------- |
| Invalid GSTIN (tax on)          | Validation error; save blocked. |
| Edit without `tenants:update`   | Save disabled / rule denies.    |
| Branch beyond `maxBranches`     | Create blocked.                 |
| Change restricted profile field | Rule denies.                    |
| Delete account with workspace   | Function rejects.               |

---

## 16. Edge Cases

- **`/settings/*` dummy routes:** workspace/billing/payment-gateways/tax/notifications nav entries have no pages.
- **Tax on `/tenant-settings`, not `/settings/tax`.**
- **No currency/timezone/business-hours settings** (INR hardcoded).
- **Orphan components:** `CommunityChatSettings`, `GlobalSettingsProvider` exist but unwired.
- **Member-pause sub-fields** partly loaded but not all rendered.
- **Theme** is local-only (not persisted to Firestore).

---

## 17. External Integrations

| Integration      | Purpose                                        |
| ---------------- | ---------------------------------------------- |
| Firebase Storage | Logo/image uploads.                            |
| Firebase Auth    | Password reset, Google link, account deletion. |
| FCM              | Push toggle.                                   |
| QR / Fitzo app   | Member access URL.                             |

---

## 18. Known Functional Limitations

| Item                                    | Status              | Evidence                                              |
| --------------------------------------- | ------------------- | ----------------------------------------------------- |
| Self-serve billing / workspace settings | **Dummy**           | `GymSettingsWorkspace` placeholder; super-admin only. |
| Payment gateway settings                | **Dummy**           | `GymSettingsPaymentGateways`; no SDK.                 |
| Dedicated tax settings page             | **Dummy**           | Tax lives on `/tenant-settings`.                      |
| Tenant notification templates           | **Dummy**           | `GymSettingsNotifications`.                           |
| Currency / timezone / business hours    | **Not implemented** | INR hardcoded; ZKTeco IST only.                       |
| In-app password change                  | **Not implemented** | Reset email only.                                     |
| Community chat settings                 | **Orphaned**        | Component unwired.                                    |

---

## 19. Traceability

| Behavior          | Implementation                                                                                                                                        |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gym settings      | `src/features/tenant-settings/components/TenantSettingsPage.tsx` (Sales & Access section), `src/features/tenants/{model/schema.ts,tenantsService.ts}` |
| Branch settings   | `src/features/branches/{model/schema.ts,branchesService.ts,components/BranchesPage.tsx}`                                                              |
| Profile/account   | `src/features/settings/components/SettingsPage.tsx`, `src/features/users/usersService.ts`, `NotificationSettings.tsx`                                 |
| Delete account    | `src/features/auth/service.ts:267-285`, `functions/src/deleteMyAccount.ts`                                                                            |
| Tier management   | `src/features/tenants/components/TenantsPage.tsx`, `src/configs/workspaceTiers.ts`, `src/hooks/useWorkspaceGate.ts`                                   |
| Tax/GST           | `functions/src/sales/{gstTax.ts,taxClassificationConfig.ts}`, tenant schema GSTIN validation                                                          |
| Settings features | `src/configs/features.ts:432-504`                                                                                                                     |
| Rules             | `firestore.rules` (tenant 338-349, settings 389-391, branches 415-419, users 306-318)                                                                 |
