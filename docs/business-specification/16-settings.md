# 16 — Settings

> **Live UI Audit:** Audited `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, Zod schema, and security rule details retained from prior codebase documentation are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Configuration surfaces for the workspace and the individual user, organized under the **`/workspace-settings` hub** into **11 live sub-pages across 2 groups**: **BUSINESS & PLANS** (8 pages: Business settings, Billing & Plans, Branches, Devices, Plugins, Sales settings, Member settings, Community settings) and **PROFILES** (3 pages: Business profile, My profile, Notification settings). Public legal stubs exist at `/terms` and `/privacy`, and SaaS plan comparison is shown at `/pricing`.

### Scope

- Hub: `/workspace-settings` listing 11 live sub-pages.
- **BUSINESS & PLANS (8):** `/tenant-settings`, `/billing-invoice`, `/branches` (+ `/branches/new`), `/devices`, `/plugins`, `/sales-access`, `/member-settings`, `/community-settings`.
- **PROFILES (3):** `/public-profile`, `/settings` (header: `Account settings`), `/notification-settings`.
- Public pages: `/pricing`, `/terms`, `/privacy`.
- Legacy dummy URLs `/settings/workspace`, `/settings/payment-gateways`, `/settings/tax`, and `/settings/notifications` all return raw React Router **404 Not Found** (`"💿 Hey developer 👋"`).
- Backend collections *(legacy code reference — not directly observable in browser UI)*: `tenants/{id}`, `tenants/{id}/branches/{id}`, `users/{uid}`, and tier management on `/tenants`.

### Business Objectives

- Configure business identity, branding, WhatsApp invoice message, GST invoicing, and workspace policies.
- Manage per-branch SaaS plans, branches, biometric devices, plugins (marketplace preview), sales/access/renewal rules, member pause/QR/custom fields, community badges, and public `score.fit` mini-site profiles.
- Let users manage their own profile, theme, security reset, browser push toggle, and per-category notification settings.

### Responsibilities

- Persist tenant/branch/user configuration.
- Enforce edit permissions and GSTIN validation *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                                      | Definition                                                                                                                                                                                                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workspace settings hub**                   | `/workspace-settings` index grouping 11 live settings sub-pages into `BUSINESS & PLANS` (8) and `PROFILES` (3).                                                                                                                     |
| **Business (gym) settings**                  | Tenant-level branding (4 logo slots), contact, legal/GST, WhatsApp invoice message builder, custom integration links, and plan link (`/tenant-settings`; `tenants/{id}` *(legacy code reference)*).                                 |
| **Per-branch SaaS billing**                  | Branch subscription plans (`Basic`, `Growth`, `Max` across Monthly / 6m / Yearly + 18% GST) with invoice history linking to `https://rzp.io/rzp/...` (`/billing-invoice`).                                                           |
| **Branch settings**                          | Per-location config and creation wizard (`/branches`, `/branches/new`; `tenants/{id}/branches/{id}` *(legacy code reference)*).                                                                                                     |
| **Devices**                                  | Branch biometric fingerprint device configuration (`ZKTeco`, `eSSL`, `Hikvision`; `Turnstile Controller` & `Smart Scale` coming soon) on `/devices`.                                                                                |
| **Plugins**                                  | Integrations marketplace on `/plugins` (`Yours` / `Discover`). All 5 listed plugins are currently `Coming soon` with disabled controls.                                                                                             |
| **Sales settings**                           | Gym access gating, fingerprint expiry grace period, default payment method, and renewal/late-fee rules (`/sales-access`).                                                                                                           |
| **Member settings**                          | Member Pause policy, Member Access Join QR URL, and custom `Member details` field builder (`/member-settings`).                                                                                                                     |
| **Community settings**                       | Community enablement, staff access (up to 50), member posting toggle, and badge CRUD (`/community-settings`).                                                                                                                       |
| **Business profile**                         | Per-branch `score.fit` public mini-site customization (`/public-profile`).                                                                                                                                                          |
| **My profile / Account settings**            | User's own profile, appearance theme, security, push preference, empty privacy section, and owner danger zone (`/settings`; `users/{uid}` *(legacy code reference)*).                                                               |
| **Notification settings**                    | Dedicated per-category in-app and push toggles, urgent pop-up override, and fixed quiet hours (`/notification-settings`).                                                                                                           |
| **Tax invoicing**                            | GST mode requiring valid GSTIN (`Enable GST tax invoicing`, `Catalog prices include GST (MRP-style)` disabled until enabled).                                                                                                       |
| **`salesSettings.accessRequiresMembership`** | Boolean tenant flag (default `false`; UI label `Require an active membership`, observed OFF) *(legacy code reference — not directly observable in browser UI)*: when true, session-only or facility-booking-only members are inactive unless entitlement `accessPolicy` is `during_service`. |
| **Join QR access URL**                       | Live `/member-settings` displays `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. *(Legacy code reference used `fitzo://join?tenantId=&branchId=`.)*                                           |
| **Tier / workspacePlan**                     | Subscription level gating modules/limits *(legacy code reference — not directly observable in browser UI)*.                                                                                                                         |

---

## 3. Actors

| Actor                           | Responsibilities / Permissions                                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Admin / Owner**               | Access `/workspace-settings` and all 11 live sub-pages (note: `/settings` Danger Zone renders no buttons for owner). |
| **Staff with `tenants:update`** | Edit gym settings *(legacy code reference — not directly observable in browser UI)*.                                 |
| **Staff with `branches:*`**     | Edit branches *(legacy code reference — not directly observable in browser UI)*.                                     |
| **Any signed-in user**          | Edit own profile, theme, push toggle; trigger password reset email; delete account when eligible *(legacy code ref)*. |
| **Super Admin**                 | Edit `workspacePlan` on `/tenants`; full access *(legacy code reference — not directly observable in browser UI)*.   |
| **Staff with `files:*`**        | Upload logos/images *(legacy code reference — not directly observable in browser UI)*.                               |

---

## 4. Entry Points

### Live Routes (Audited 2026-12-30)

| Route                   | Group            | Label / Title                       | Summary                                                                                              |
| ----------------------- | ---------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/workspace-settings`   | Hub              | Workspace settings                  | Index of all 11 live sub-pages across `BUSINESS & PLANS` (8) and `PROFILES` (3).                     |
| `/tenant-settings`      | BUSINESS & PLANS | Business settings                   | Branding (4 logo slots), identity, contact, GST, WhatsApp invoice message builder, custom integrations, plan link. |
| `/billing-invoice`      | BUSINESS & PLANS | Billing & Plans                     | Per-branch SaaS plans, cancel/resume/change plan, 7-column invoice history (`https://rzp.io/rzp/...`). |
| `/branches`             | BUSINESS & PLANS | Branches                            | Branch table (`Edit`, `Delete`) with autopay status indicator.                                       |
| `/branches/new`         | BUSINESS & PLANS | New Branch wizard                   | Branch creation wizard (breadcrumb bug: `Workspace settings > Settings`).                            |
| `/devices`              | BUSINESS & PLANS | Devices                             | Biometric fingerprint device management (`Connected` / `Discover`, `Branch ID: main`).               |
| `/plugins`              | BUSINESS & PLANS | Plugins                             | Plugin marketplace (`Yours` / `Discover`) — all 5 plugins `Coming soon`.                             |
| `/sales-access`         | BUSINESS & PLANS | Sales settings                      | Gym access, biometric expiry grace, default payment method, renewal rules & late fee.                |
| `/member-settings`      | BUSINESS & PLANS | Member settings                     | Member Pause policy, Join QR URL, custom `Member details` field builder.                             |
| `/community-settings`   | BUSINESS & PLANS | Community settings                  | Community toggle, staff access, member scan-card posting, badge CRUD.                                |
| `/public-profile`       | PROFILES         | Business profile                    | Per-branch `score.fit` mini-site editor and publish toggle.                                          |
| `/settings`             | PROFILES         | My profile (header: `Account settings`) | Appearance, profile, emergency contact, account & security, push switch, empty privacy/danger zones. |
| `/notification-settings`| PROFILES         | Notification settings               | 7 categories (in-app + push toggles), urgent pop-up, quiet hours (`10 pm to 7 am`).                  |
| `/pricing`              | Public           | Pricing                             | Shows `Free` (`Get started` → `/onboarding?tier=free`) and `Contact us` for paid tiers (no checkout). |
| `/terms`                | Public           | Terms                               | 5-clause legal stub; legacy `"Fitzo Business"` copy ×2; unlabelled back button.                      |
| `/privacy`              | Public           | Privacy                             | 5-clause legal stub; unlabelled back button.                                                         |

### Broken Legacy URLs (404 Not Found)

| Route                        | Live Behavior                                                 |
| ---------------------------- | ------------------------------------------------------------- |
| `/settings/workspace`        | Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`). |
| `/settings/payment-gateways` | Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`). |
| `/settings/tax`              | Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`). |
| `/settings/notifications`    | Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`). |

### Legacy / Backend Entry Points *(legacy code reference — not directly observable in browser UI)*

| Entry point                                  | Type           | Trigger                 |
| -------------------------------------------- | -------------- | ----------------------- |
| `/tenants*` (`TenantsPage`, SuperAdminGuard) | Route          | Tier/plan management.   |
| `deleteMyAccount`                            | Cloud Function | Self-service deletion.  |
| `NotificationSettings`                       | UI component   | Push on/off (FCM token). |

---

## 5. Features

### 5.1 Business settings (`/tenant-settings`)

- **Branding:** 4 logo slots (**Square / Wide × Light / Dark**), each with `Change Photo`, `Remove Photo`, and `Use on invoice`; Wide logos include crop sliders (`0–100`). Toggles: `Show Gym Logo in App Header` (observed ON) and `Show Gym Logo on Invoices` (observed ON).
- **Identity:** `Business Name *`, `Short Description`.
- **Contact & Location:** `Support Email`, `Support Phone Number`, `Website URL`, `Street Address`, `City`, `State / Province`, `Postal / Zip Code`, `Country`.
- **Legal & Billing:** `Tax ID / GSTIN`, `Enable GST tax invoicing` (observed OFF), `Catalog prices include GST (MRP-style)` (observed OFF; disabled until tax invoicing is enabled), `Primary Contact Person`.
- **Invoice message (WhatsApp builder):** `Title` (`7/20` counter observed), 9 toggleable checkboxes including `GSTIN`, `Footer note` (3 lines / 60 chars max), `Closing line` (`10/40` counter observed), 5 reorderable sections, and a live ~1000-char message preview.
- **Custom Integrations:** `Lead capture form` link and `Bulk Messaging APIs (Coming Soon)` placeholder referencing MSG91, Twilio, and Wati.
- **Plan & Billing link:** Links to billing management.
- **Legacy branding copy:** `"Fitzo CRM"` appears ×2 on this page.

### 5.2 Billing & Plans (`/billing-invoice` & `/pricing`)

- **Per-branch SaaS billing** across **Monthly / 6m / Yearly** intervals (+ **18% GST**):
  - `Basic`: ₹999 / ₹899 / ₹699
  - `Growth`: ₹1,499 / ₹1,299 / ₹1,059
  - `Max`: ₹2,999 / ₹2,599 / ₹2,099
- **Plan actions:** `Resume plan`, `Cancel plan`, `Change plan`.
- **Invoice history:** 7-column table linking paid invoices to Razorpay hosted links (`https://rzp.io/rzp/...`).
- **Public `/pricing`:** Additionally lists `Free` (`Get started` → `/onboarding?tier=free`) and `Contact us` CTAs for paid tiers (no public self-serve checkout).

### 5.3 Branches (`/branches` & `/branches/new`)

- **Table columns:** `BRANCH NAME`, `PHONE`, `PLAN`, `NEXT RENEWAL`, `STATUS`, `ACTIONS` (`Edit`, `Delete`).
- **Creation:** `/branches/new` multi-step wizard (**breadcrumb bug:** displays `Workspace settings > Settings`).
- **Data inconsistency bug:** `/branches` shows `Autopay on` for all 5 branches while `/billing-invoice` shows `Auto-renew off` for 3 of them.

### 5.4 Devices (`/devices`)

- Biometric fingerprint management scoped to the active branch (`Branch ID: main`).
- **Tabs:** `Connected` | `Discover`.
- **Supported vendors:** `ZKTeco`, `eSSL` (**copy typo:** `"Add a eSSL device"`), `Hikvision`.
- **Coming soon hardware:** `Turnstile Controller`, `Smart Scale`.
- **`Add a device` form fields:** `Device name`, `Records as` (`Check-in`, `Check-out`, `Check-in-out`), `Device maker`, `Model`, `Serial number`.

### 5.5 Plugins (`/plugins`)

- **Tabs:** `Yours` (empty) | `Discover`.
- **Catalog (all 5 plugins are `Coming soon` with disabled `Install` and `SETTINGS` controls and placeholder install counts):**
  - `Razorpay` (`3,120`)
  - `WhatsApp Business` (`2,740`)
  - `Google Calendar` (`905`)
  - `Webhooks & REST API` (`760`)
  - `Score.fit MCP Server` (`310`)

### 5.6 Sales settings (`/sales-access`)

- **`Gym access`:** `Require an active membership` toggle (observed OFF).
- **`Fingerprint access after expiry`:** `Grace period` (`0–30` days).
- **`Default payment method`:** `Ask every time`, `UPI` (observed selected), `Cash`, `Card`.
- **`Renewals`:**
  - `Suggest what to renew` (observed ON).
  - Start date rule: `On the day they renew` | `The day after the old plan ended` (observed selected).
  - `Charge a fine for late renewal` (observed ON).
  - `Grace period`: `5` days.
  - `Fine per late day`: `₹20 / day` (**minor a11y bug:** `valuemax="0"`).

### 5.7 Member settings (`/member-settings`)

- **`Member Pause`:**
  - Enable (observed ON)
  - Max days: `90`
  - Min days: `1` (**minor a11y bug:** `valuemax="0"`)
  - Require reason (observed ON)
  - Allow partial pause (observed ON)
  - Auto-select access items (observed OFF)
- **`Member Access`:** Join QR code + live URL `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`.
- **`Member details`:** Custom fields builder supporting 5 field types: `Short text`, `Paragraph`, `Single choice`, `Multiple choice`, `Date`.

### 5.8 Community settings (`/community-settings`)

- `Enable community` toggle (observed ON).
- `Give staff access` toggle (observed ON) with `Staff with access` picker (up to 50 staff).
- `Members can post (fitness and diet scan cards)` toggle (observed ON).
- **`Badges` CRUD:** `Create badge` dialog with `Title`, `Description`, **8 colors**, **5 patterns**, and **16 icons**.

### 5.9 Business profile (`/public-profile`)

- Per-branch `score.fit` public mini-site configuration.
- Controls: `Cover photo`, `Accent color`, `Secondary color`, Instagram URL, Facebook URL, visibility toggles for **membership plans**, **session plans**, and **public form**.
- Publish lifecycle actions: `Unpublish` / `Publish again`.
- Displays a stale-form warning banner when applicable.
- **Limitation:** No share link or preview URL is rendered on `/public-profile`.

### 5.10 My profile (`/settings`, header: `Account settings`)

- **`Appearance`:** `System` / `Light` / `Dark`.
- **`Profile`:** Name, read-only email, phone, job title, bio.
- **`Emergency Contact`:** Name, relationship, phone *(legacy field structure; live section confirmed present)*.
- **`Account & Security`:** `Google — Linked`, `Send Reset Email` button, plus an **unlabelled empty icon button**.
- **`Notification Preferences`:** Browser push switch.
- **`Privacy & Analytics`:** **Empty — no controls rendered.**
- **`Danger Zone`:** **No buttons rendered for owner.**
- **Legacy branding copy:** `"Fitzo CRM"` appears ×4 on this page.

### 5.11 Notification settings (`/notification-settings`)

- 7 notification categories, each with independent In-app (`Show in the app`) and Push (`Push notifications`) toggles.
- Urgent notification pop-up override checkbox (`Pop-up for urgent ones`).
- Fixed quiet hours checkbox (`No push from 10 pm to 7 am`; no time pickers).
- **Copy mismatch:** Refers to `/settings` as `"My profile"` while the `/settings` header calls it `"Account settings"`.
- Full details in [17-notifications.md](file:///c:/appspade%20technologies/scorefit-e2e/docs/business-specification/17-notifications.md).

---

## 6. Business Workflows

### 6.1 Edit business settings (primary)

1. User opens `/workspace-settings` → `Business settings` (`/tenant-settings`).
2. Edits branding, identity, contact, GST, or WhatsApp invoice message fields (GSTIN validated if tax invoicing enabled *(legacy code reference)*).
3. Saves changes → updates `tenants/{id}` (including `salesSettings` when changed on `/sales-access`) *(legacy code reference — not directly observable in browser UI)*.

### 6.2 Edit profile (primary)

1. User opens `/workspace-settings` → `My profile` (`/settings`).
2. Adjusts appearance, profile details, emergency contact, or push preference.
3. Saves → updates `users/{uid}` (email/role immutable) *(legacy code reference — not directly observable in browser UI)*.

### 6.3 Manage branch SaaS subscription (primary)

1. Admin opens `/billing-invoice` (or navigates via `Plan & Billing` link in `/tenant-settings`).
2. Switches interval (`Monthly` / `6m` / `Yearly`), views `Basic` / `Growth` / `Max` pricing (+ 18% GST), or executes `Resume plan` / `Cancel plan` / `Change plan`.
3. Views 7-column `Invoice history` and opens hosted Razorpay receipt links (`https://rzp.io/rzp/...`).

### 6.4 Delete account (alternate) *(legacy code reference — not directly observable in browser UI)*

1. User confirms email in dialog → `deleteMyAccount`.
2. Blocked if `activeTenantId` or `tenants` map exists. (Note: In live UI on `2026-12-30`, `/settings` Danger Zone rendered **no buttons for the owner**.)

### 6.5 Tier change (alternate) *(legacy code reference — not directly observable in browser UI)*

1. Super-admin edits `workspacePlan` on `/tenants`.
2. Module gating recalculated via `useWorkspaceGate`.

### 6.6 Exceptional flows

- **Invalid GSTIN with tax enabled:** validation error *(legacy code reference — not directly observable in browser UI)*.
- **Non-permitted edit:** save disabled / rule denies *(legacy code reference — not directly observable in browser UI)*.
- **Delete account with workspace:** blocked *(legacy code reference — not directly observable in browser UI)*; owner UI hides action buttons.
- **Visiting legacy `/settings/*` URLs:** raw React Router 404 Not Found error page.

---

## 7. Business Rules

| #     | Rule                                                                                                                                                                                                                                                                 | Source                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| BR-1  | Gym settings editable only with `tenants:update`.                                                                                                                                                                                                                    | `TenantSettingsPage.tsx:337`, `firestore.rules:345-349` *(legacy code reference)*               |
| BR-2  | GSTIN must match GST format when `taxInvoicingEnabled`.                                                                                                                                                                                                              | `tenants/model/schema.ts:68-88`, `gstTax.ts:63-66` *(legacy code reference)*                    |
| BR-3  | `Catalog prices include GST (MRP-style)` (`taxInclusivePrices`) is disabled/editable only when GST tax invoicing is enabled.                                                                                                                                         | Live UI (`/tenant-settings`) + `TenantSettingsPage.tsx:819` *(legacy code reference)*           |
| BR-4  | Member-pause section requires `MemberPause` module (tier).                                                                                                                                                                                                           | `TenantSettingsPage.tsx:343` *(legacy code reference)*                                          |
| BR-5  | Branch create limited by `maxBranches` (tier).                                                                                                                                                                                                                       | `BranchesPage.tsx:209-216`, rules *(legacy code reference)*                                     |
| BR-6  | Profile edit cannot change `email`/`role`/`activeTenantId` (email is read-only in live `/settings` UI).                                                                                                                                                              | Live UI (`/settings`) + `firestore.rules:306-318` *(legacy code reference)*                     |
| BR-7  | Account deletion blocked if user has workspace membership.                                                                                                                                                                                                           | `deleteMyAccount.ts:38-42` *(legacy code reference)*                                            |
| BR-8  | `workspacePlan` edited by super-admin only.                                                                                                                                                                                                                          | `TenantsPage.tsx:181-194` *(legacy code reference)*                                             |
| BR-9  | Live Join QR access URL on `/member-settings` is `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main` *(replaces legacy `fitzo://join?tenantId=&branchId=` display noted in older code reference)*.                                 | Live UI (`/member-settings`)                                                                    |
| BR-10 | `salesSettings.accessRequiresMembership` (`Require an active membership`, observed OFF) off (default) preserves legacy session-only or facility-booking-only → `active`; on restricts those members to `inactive` unless entitlement snapshot `accessPolicy === 'during_service'`. | Live UI (`/sales-access`) + `deriveMemberEntitlementState.ts` *(legacy code reference)*         |
| BR-11 | Currency is hardcoded `INR`; no timezone or business-hours settings are present on live settings pages.                                                                                                                                                              | Live UI + UI formatters / schema absence *(legacy code reference)*                              |
| BR-12 | Fingerprint expiry grace period on `/sales-access` is bounded to `0–30` days.                                                                                                                                                                                        | Live UI (`/sales-access`)                                                                       |
| BR-13 | Community staff access list supports up to `50` staff members.                                                                                                                                                                                                       | Live UI (`/community-settings`)                                                                 |
| BR-14 | WhatsApp invoice message builder enforces `Title` (20 chars), `Footer note` (3 lines / 60 chars), and `Closing line` (40 chars), with ~1000-char live preview.                                                                                                       | Live UI (`/tenant-settings`)                                                                    |

---

## 8. Validation Rules

### Live UI Constraints (Audited 2026-12-30)

- **`/tenant-settings`:** `Business Name *` required; `Catalog prices include GST (MRP-style)` disabled while `Enable GST tax invoicing` is OFF; Wide logo crop sliders `0–100`; Invoice message `Title` max 20 chars, `Footer note` 3 lines / 60 chars, `Closing line` max 40 chars.
- **`/sales-access`:** Fingerprint expiry grace period `0–30` days; late renewal grace period (`5` observed) and fine per late day (`₹20 / day` observed — `valuemax="0"` a11y bug).
- **`/member-settings`:** Member Pause Max (`90` observed) and Min (`1` observed — `valuemax="0"` a11y bug).
- **`/community-settings`:** `Staff with access` capped at 50.

### Client (Zod) & Server / Rules *(legacy code reference — not directly observable in browser UI)*

- `TenantSchema` / `TenantSettingsUpdateSchema`: field types; GSTIN regex when tax invoicing on.
- `BranchSchema`: name + location/capacity/status.
- User profile: email read-only; restricted fields enforced.
- Tenant update: `tenants:write` + active tenant.
- Branch update: `branches:update` + tenant/branch.
- User self-update: own doc, restricted fields blocked.
- `deleteMyAccount`: workspace-membership precondition.
- GSTIN format validated server-side (`gstTax.ts`).

---

## 9. Permission Matrix

*(Backend permission checks are legacy code references — not directly observable in browser UI; live audit was executed as `Admin` / Owner on `Growth Plan`.)*

| Operation              | Staff w/ perm    | Self                 | Super Admin |
| ---------------------- | ---------------- | -------------------- | ----------- |
| Edit gym settings      | `tenants:update` | —                    | ✅          |
| Manage branches        | `branches:*`     | —                    | ✅          |
| Edit own profile       | —                | ✅                   | ✅          |
| Change `workspacePlan` | ❌               | ❌                   | ✅          |
| Upload logo/image      | `files:*`        | own avatar           | ✅          |
| Delete account         | —                | ✅ (if no workspace; hidden for owner in live UI) | ✅ |

---

## 10. State Model

- Tenant/branch/user docs are mutable config; no lifecycle states beyond entity `status` fields *(legacy code reference — not directly observable in browser UI)*.
- Business profile (`/public-profile`) toggles between published and unpublished (`Unpublish` / `Publish again`).
- SaaS branch billing (`/billing-invoice`) supports `Cancel plan`, `Resume plan`, and `Change plan`.
- Account deletion is terminal (Auth + data removal per function) *(legacy code reference — not directly observable in browser UI)*.

---

## 11. Data Model

*(All Firestore collection paths and field lists below are legacy code references — not directly observable in browser UI.)*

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

### 12.1 GSTIN-derived *(legacy code reference — not directly observable in browser UI)*

Seller state = first 2 chars of GSTIN; place of supply resolution (`09`).

### 12.2 Tier limits *(legacy code reference — not directly observable in browser UI)*

`maxMembers/maxStaff/maxBranches/maxPlans/smsQuota/dataRetentionMonths` per `workspacePlan`. (`workspaceTiers.ts`)

### 12.3 Tax-inclusive pricing *(legacy code reference — not directly observable in browser UI)*

When `taxInclusivePrices`, GST reverse-calculated from catalog prices at invoice (`09`).

### 12.4 SaaS plan billing (live UI)

Listed prices on `/billing-invoice` (`Basic` ₹999/₹899/₹699, `Growth` ₹1,499/₹1,299/₹1,059, `Max` ₹2,999/₹2,599/₹2,099 for Monthly / 6m / Yearly) have **+ 18% GST** applied.

---

## 13. Side Effects

*(Legacy code references — not directly observable in browser UI.)*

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

- **Invoices (`09`):** tax config, logo on invoices, WhatsApp invoice message template.
- **Marketing/Offers (`05`/`14`):** gym snapshot, Join QR, public `score.fit` profile.
- **Members/Subscriptions (`03`/`06`):** pause policy, custom member fields, `salesSettings.accessRequiresMembership`.
- **Plans/Services (`05`/`20`):** service `accessPolicy` on session snapshots.
- **Integrations (`18`):** biometric devices (`/devices`), plugins marketplace (`/plugins`), public website links.
- **Notifications (`17`):** push token and `/notification-settings` category/quiet-hours config.
- **All modules:** tier gating.

---

## 15. Failure Conditions

| Scenario                        | Behavior                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------- |
| Legacy `/settings/*` URL hit    | Raw React Router **404 Not Found** (`"💿 Hey developer 👋"`) (live UI).          |
| Invalid GSTIN (tax on)          | Validation error; save blocked *(legacy code reference)*.                        |
| Edit without `tenants:update`   | Save disabled / rule denies *(legacy code reference)*.                           |
| Branch beyond `maxBranches`     | Create blocked *(legacy code reference)*.                                        |
| Change restricted profile field | Rule denies *(legacy code reference)*.                                           |
| Delete account with workspace   | Function rejects *(legacy code reference)*; Danger Zone has no buttons for owner (live UI). |

---

## 16. Edge Cases & Live UI Bugs

- **All 4 legacy `/settings/*` URLs return 404:** `/settings/workspace`, `/settings/payment-gateways`, `/settings/tax`, `/settings/notifications` render raw React Router `"💿 Hey developer 👋"` Not Found pages.
- **Autopay status mismatch bug:** `/branches` shows `Autopay on` for all 5 branches while `/billing-invoice` shows `Auto-renew off` for 3 branches.
- **Breadcrumb bug on `/branches/new`:** Renders `Workspace settings > Settings` instead of `Branches`.
- **Copy typo on `/devices`:** `"Add a eSSL device"` (should be `"an"`).
- **Accessibility slider/number bug (`valuemax="0"`):** Observed on `/sales-access` `Fine per late day` and `/member-settings` `Member Pause` Min field.
- **Copy mismatch on `/notification-settings` vs `/settings`:** `/notification-settings` refers to `/settings` as `"My profile"`, while the `/settings` header calls it `"Account settings"`.
- **Legacy `"Fitzo CRM"` / `"Fitzo Business"` branding strings:** Found ×2 on `/tenant-settings`, ×4 on `/settings`, and ×2 on `/terms`.
- **Unlabelled buttons:** Empty icon button beside `Send Reset Email` on `/settings`; unlabelled back button on `/terms` and `/privacy`.
- **Empty sections on `/settings`:** `Privacy & Analytics` has no controls; `Danger Zone` renders no buttons for the owner.
- **Missing preview/share URL on `/public-profile`:** No live link or preview button is shown to view the published `score.fit` mini-site.
- **No currency/timezone/business-hours settings:** Currency is hardcoded `INR`.
- **Theme** (`System` / `Light` / `Dark`) is local-only *(legacy code reference — not directly observable in browser UI)*.

---

## 17. External Integrations

| Integration                      | Purpose                                                                |
| -------------------------------- | ---------------------------------------------------------------------- |
| Razorpay hosted links (`rzp.io`) | Paid SaaS billing invoice links in `/billing-invoice` (live UI).       |
| `scorefit-website-dev.web.app`   | Member Join QR target and public `score.fit` profile surface (live UI). |
| Firebase Storage                 | Logo/image uploads *(legacy code reference)*.                          |
| Firebase Auth                    | Password reset email, Google link, account deletion *(legacy code ref)*. |
| FCM                              | Push toggle *(legacy code reference)*.                                 |

---

## 18. Known Functional Limitations

| Item                                    | Status                      | Evidence                                                                                                   |
| --------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Legacy `/settings/*` URLs (×4)          | **404 Not Found**           | `/settings/workspace`, `/settings/payment-gateways`, `/settings/tax`, `/settings/notifications` hit React Router 404. |
| Gym-to-member payment gateways          | **Coming soon**             | All 5 plugins on `/plugins` (incl. `Razorpay`) are `Coming soon` with disabled `Install`/`SETTINGS`.       |
| Bulk Messaging APIs (MSG91/Twilio/Wati) | **Coming soon**             | Placeholder section on `/tenant-settings`.                                                                 |
| Public `/pricing` paid checkout         | **Contact us only**         | Only `Free` has `Get started` → `/onboarding?tier=free`; paid tiers link to `Contact us`.                  |
| `/public-profile` share/preview link    | **Not shown**               | No share or preview URL rendered on page.                                                                  |
| `/settings` `Privacy & Analytics`       | **Empty**                   | Zero controls rendered.                                                                                    |
| `/settings` `Danger Zone` (owner)       | **No actions rendered**     | No buttons shown for owner role.                                                                           |
| Currency / timezone / business hours    | **Not implemented**         | `INR` hardcoded; no timezone or hours settings.                                                            |
| In-app password change                  | **Not implemented**         | `Send Reset Email` only.                                                                                   |
| Legal pages (`/terms`, `/privacy`)      | **5-clause stubs**          | Minimal stub copy; `/terms` retains `"Fitzo Business"` ×2.                                                 |
| Autopay sync across billing & branches  | **Bug**                     | `/branches` shows `Autopay on` for all 5; `/billing-invoice` shows `Auto-renew off` for 3.                 |
| `valuemax="0"` a11y attributes          | **Bug**                     | `/sales-access` (`Fine per late day`) and `/member-settings` (Min pause days).                             |
| Legacy branding copy                    | **Stale copy**              | `"Fitzo CRM"` ×2 (`/tenant-settings`), ×4 (`/settings`); `"Fitzo Business"` ×2 (`/terms`).                 |

---

## 19. Traceability

*(File paths and line numbers below are legacy code references — not directly observable in browser UI.)*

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
