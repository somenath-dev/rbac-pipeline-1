# 05 — Plans & Services

> **Live UI Audit:** Verified on `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, trigger, Security Rules, and source-file references below are retained as *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

This module defines the **sellable catalog** grouped under the **`/setup` (`Plans & Setup`)** hub: **Membership Plans** (`/plans`), **Service Plans** (`/session-plans`), **Facility Plans** (`/facility-plans`, detailed in chapter `19`), **Packages** (`/packages` — **NEW**), and **Charges** (`/fees`). Legacy **Offers** (`/offers`) remains a live unlinked route. These are the templates the POS/Sales engine consumes to create member entitlements and revenue.

### Scope

- **Membership Plans (`/plans`):** name, length type (`Duration (days)` or `End of month`), duration (days), flat price, tags, rich-text description, active switch.
- **Service Plans (`/session-plans`):** PT/class/massage/physio/custom services — service type, category, `Redeemable` / `Assignable` toggle, sessions, validity (`1–1825` days), minutes per session, paid/free, price, default staff, assign staff at sale, membership requirement, gym access policy, description.
- **Packages (`/packages` — NEW):** 3-step wizard (`Details` → `Items` → `Total`) bundling a membership with services, facilities, and products.
- **Charges (`/fees`):** ancillary one-off charges (name, description, amount, tags); also custom ad-hoc fees at POS.
- **Offers (`/offers` — live, unlinked from `/setup` and sidebar):** promotional percentage snapshots of plans and session packs, publicly shareable (separate from the POS `Coupon code` field in chapter `07`).

Subscriptions (`06`) and member-sessions are the entitlements created when these are sold (`07-sales`). Facility plans (`/facility-plans`) and legacy `/facilities` (also unlinked from `/setup` and sidebar) are covered in chapter `19`.

### Business Objectives

- Provide a configurable price book for memberships, services, facilities, bundled packages, and charges.
- Snapshot catalog values onto entitlements at sale time so later catalog edits don't retroactively change sold items *(legacy code reference — not directly observable in browser UI)*.
- Promote offers publicly to drive acquisition *(unlinked in live nav; see §5.5 & §18)*.

### Responsibilities

- Persist plan/session-plan/package/offer/fee catalogs per branch.
- Compute offer pricing from percentage.
- Supply catalog snapshots and prices to the sales engine *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`/setup` (`Plans & Setup`)** | Live hub with **5 cards / tabs**: **`Membership Plans`** (`/plans`), **`Service Plans`** (`/session-plans`), **`Facility Plans`** (`/facility-plans`), **`Packages`** (`/packages`), **`Charges`** (`/fees`). `/facilities` and `/offers` remain live routes but are **unlinked** from `/setup` cards and sidebar. |
| **Plan**               | Membership template (`.../plans/{id}`): `Length type` (`Duration (days)` / `End of month`), `Duration (days)`, flat `price`, `Active` switch, optional `tags[]`, rich-text description.                                                                                                                                                                                                                                                             |
| **Service Plan (session-plan)** | Template (`.../session-plans/{id}`): live UI captures `Service type`, `Category`, `Redeemable`/`Assignable` mode, `Number of sessions`, `Validity (days)`, `Minutes per session`, `Paid`/`Free`, `Price`, `Default staff`, `Assign staff at sale`, `Membership required to purchase`, `Gym access while active`, `Description`. *(Legacy wire kind remains `sessionPlan`.)* |
| **Package**            | **NEW** bundle template (`/packages`) combining a `Membership plan *` with services, facilities, and products via a 3-step wizard (`Details` → `Items` → `Total`).                                                                                                                                                                                                                                                                                   |
| **Charge (`Fee`)**     | Ancillary charge (`.../fees/{id}`): name, description, amount, optional `tags[]` (POS filter labels e.g. `joining_fee, penalty`). Labeled **Charges** on `/setup` and `/fees`.                                                                                                                                                                                                                                                                       |
| **Offer**              | Promotional percentage snapshot (`.../offers/{id}`) of selected `Membership Plans` and `Session Packs` (`"Prices will be snapshotted on publish."`); live route `/offers`, unlinked from `/setup` and sidebar. Separate from POS `Coupon code` (chapter `07`).                                                                                                                                                                                        |
| **Catalog tag**        | Optional `tags[]` on plans, fees, and legacy session-plans/facility plans; used for POS display/filter only — never affects fulfillment or access *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                                                                                                                 |
| **Catalog snapshot**   | Point-in-time copy of plan/session-plan stored on the sold entitlement/order; session snapshots include service config fields *(legacy code reference — not directly observable in browser UI)*.                                                                                                                                                                                                                                                     |

> **Facility plans** (`facility-plans`) are documented in chapter `19`; not managed on `/session-plans`.

---

## 3. Actors

| Actor                            | Responsibilities / Permissions                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Owner (`Admin`)**              | Observed on `Demogym`: manages `/setup`, `/plans`, `/session-plans`, `/packages`, `/fees`, `/offers`. |
| **Staff with `plans:*`**         | Manage membership plans (subject to `maxPlans` tier limit on create) *(legacy code reference)*.      |
| **Staff with `session-plans:*`** | Manage session-plans (no count limit) *(legacy code reference)*.                                     |
| **Staff with `offers:*`**        | Create/publish offers (growth+ tier) *(legacy code reference)*.                                      |
| **Staff with `fees:*`**          | Manage fees (basic+ tier) *(legacy code reference)*.                                                |
| **Anonymous visitor**            | Read a **public** offer via shareable URL *(legacy code reference)*; visiting `/offers` redirects to `/signin?callbackUrl=%2Foffers` (live UI). |
| **Super Admin**                  | Full access *(legacy code reference)*.                                                               |

---

## 4. Entry Points

| Entry point                                              | Type              | Trigger / Live UI Behavior                                                                                                 |
| -------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `/setup`                                                 | Route (live UI)   | **`Plans & Setup`** hub with 5 cards/tabs: `Membership Plans`, `Service Plans`, `Facility Plans`, `Packages`, `Charges`.   |
| `/plans`                                                 | Route (live UI)   | Membership Plans CRUD (`All`, `Active`, `Inactive`).                                                                       |
| `/session-plans`                                         | Route (live UI)   | Service Plans CRUD (`All`, `Personal Training`, `Status: All`).                                                            |
| `/packages`                                              | Route (live UI)   | **NEW** Packages catalog & 3-step creation wizard (`Details` → `Items` → `Total`).                                         |
| `/fees`                                                  | Route (live UI)   | Charges CRUD (`Add Fee` / `Create Fee`).                                                                                   |
| `/offers`                                                | Route (live UI, **unlinked**) | Still live but unlinked from `/setup` cards and sidebar. Unauthenticated redirects to `/signin?callbackUrl=%2Foffers`. |
| `/facilities`                                            | Route (live UI, **unlinked**) | Still live but unlinked from `/setup` cards and sidebar (see chapter `19`).                                            |
| `/p/:tenantId/offers/:offerId` (`PublicOfferPage`)       | Public route      | View published offer *(legacy code reference — not directly observable in browser UI)*.                                    |
| `plansApi` / `sessionPlansApi` / `offersApi` / `feesApi` | Client services   | CRUD via `createResource` *(legacy code reference — not directly observable in browser UI)*.                               |
| `onOfferWritten`                                         | Firestore trigger | Push when offer becomes public *(legacy code reference — not directly observable in browser UI)*.                          |
| Sales engine (`lineResolver`, `fulfillment`)             | Cloud Functions   | Reads catalog at sale time *(legacy code reference — not directly observable in browser UI)*.                              |

---

## 5. Features

### 5.1 Membership Plans (`/plans`)

- **Filters (live audit snapshot):** `All 25`, `Active 24`, `Inactive 1`.
- **Columns:** `PLAN`, `PRICE`, `STATUS`, `ACTIONS` (`Edit`, `Delete`).
- **`Add Plan` (`Create Plan`) fields:**
  - `Plan Name *`
  - **`Length type`:** `Duration (days)` (default) | `End of month`
  - `Duration (days) *` (default `30`)
  - `Price *` (₹, default `0`)
  - `Tags`
  - Rich-text description editor (`B` / `I` / `U` / color / align / `H1` / `H2` / `H3` / `P` / lists / undo / redo)
  - `Active` switch (default ON)
- **Not present in live form:** No freeze/pause, grace period, capacity, or branch-access fields.
- **Backend note *(legacy code reference — not directly observable in browser UI)*:** `plans:create/update`; on create, plan count < `maxPlans` for tier.

### 5.2 Service Plans (`/session-plans`)

- **Filters (live audit snapshot):** `All 20`, `Personal Training 20`, `Status: All`.
- **Columns:** `SERVICE`, `PRICE`, `VALIDITY`, `STATUS`, `ACTIONS`.
- **`Add Service` (`Create Service`) fields:**
  - `Service type`: `Group Classes`, `Personal Training` (default), `Body Massage`, `Physiotherapy`, `Custom`
  - `Category`: `Workout` (default), `Cardio`, `Yoga`, `Other`
  - `Service name` (`0/100`)
  - Mode toggle: **`Redeemable`** (default pressed) | **`Assignable`**
  - `Number of sessions` (min `1`, default `8`)
  - `Validity (days)` (`1–1825`, default `30`)
  - `Minutes per session (Optional)` (`1–480`, default `60`)
  - Pricing toggle: `Paid` / `Free`
  - `Price` (`0–1,000,000`)
  - `Default staff (Optional)`
  - `Assign staff at sale`: `Optional` (default) / `Required`
  - `Membership required to purchase`: `Not required` / `Required` (default)
  - `Gym access while active`: `No gym access` (default) / `Grant access during service`
  - `Description`
- **Live data anomaly & bug observed:**
  - Existing row `SrvPlan DQCG` stores an unvalidated **200+ digit price** despite input `valuemax="1000000"`.
  - Pass A live bug: **Inactive default trainer leaks raw ID** (`tdyaTOiZ60cS3MZHwIHs`) in POS Service config alert and Invoice Preview.
- **Legacy schema note *(legacy code reference — not directly observable in browser UI)*:** Older code referenced `sessionType` values (`yoga`/`personal_training`/`power_lifting`/`steam_bath`), default `validityDays` of `90`, and `includeSessions` / `deliveryType` (`session_pack` / `unlimited`).

### 5.3 Packages (`/packages` — NEW)

- **Purpose:** Bundle a membership with services, facilities, and products.
- **Columns:** `PACKAGE`, `INCLUDES`, `PRICE`, `RUNNING`, `STATUS`, `ACTIONS` (0 rows currently).
- **Creation wizard (3 steps):** `Details` → `Items` → `Total`.
- **Step 1 (`Details`) fields (live UI):**
  - `Active` switch (default ON)
  - `Title *`
  - `Description (Optional)`
  - `Membership plan *` (autocomplete)
  - `Category *`: `General`, `Couple`, `Family`, `Women`, `Students`, `Seniors`, `Corporate`
  - `Goal (Optional)`: `None`, `Weight Loss`, `Muscle & Strength`, `Yoga & Meditation`, `Cardio & Zumba`, `Sports & Swimming`
  - `Running dates (Optional)`: `Starts`, `Ends`

### 5.4 Charges (`/fees`)

- **Columns:** `CHARGE`, `AMOUNT`, `ACTIONS` (`Edit`, `Delete`).
- **`Add Fee` (`Create Fee`) fields:**
  - `Fee Name`
  - `Description`
  - `Amount` (₹, default `0`)
  - `Tags` (`"Optional POS filter labels (e.g. joining_fee, penalty)."`)
- **Not present in live form:** No active toggle, frequency, or tax/HSN field.
- **POS note *(legacy code reference — not directly observable in browser UI)*:** POS also supports custom one-off fees (name + amount, id `custom_{lineId}`); fee lines labeled **Charge** in POS.

### 5.5 Offers (`/offers` — live, unlinked from `/setup` & sidebar)

- **Columns:** `OFFER NAME`, `PERCENTAGE`, `VALID TILL`, `STATUS`, `ACTIONS` (0 rows currently).
- **Auth guard:** Unauthenticated `/offers` redirects to `/signin?callbackUrl=%2Foffers`.
- **`Add Offer` (`Create Offer`) fields:**
  - `Offer Name`
  - `Percentage (%)` (default `10`; percentage-only)
  - `Description`
  - `Valid Till`
  - `Offer Items` (`Select items` dialog has **2 tabs**: `Membership Plans`, `Session Packs`; note: `"Prices will be snapshotted on publish."`)
  - Actions: `Save Draft`, `Publish`
- **Coupons separation:** POS now has a `Coupon code` field (chapter `07`), **separate from `/offers`** (`Coupons` requires `Max` plan per chapter `02`).
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `offerPrice = round(currentPrice * (1 - pct/100))`; publish copies gym snapshot and opens a share dialog with public URL + QR; `onOfferWritten` pushes notification to branch members.

---

## 6. Business Workflows

### 6.1 Sell a Plan (primary) *(legacy code reference — not directly observable in browser UI)*

1. Staff opens POS, selects an **active** plan (inactive plans rejected at line resolution).
2. Sale engine reads plan, snapshots it, computes subscription dates (`07-sales`, `06-subscriptions`).
3. Catalog edits afterward do not change the sold subscription (snapshot is point-in-time).

### 6.2 Publish an Offer (alternate)

1. Staff navigates directly to `/offers` (unlinked from `/setup` and sidebar), clicks `Add Offer`, selects items (`Membership Plans` / `Session Packs`) + `Percentage (%)` + `Valid Till`.
2. `Save Draft` or `Publish` (`"Prices will be snapshotted on publish."`).
3. Legacy mechanics *(legacy code reference — not directly observable in browser UI)*: `normalizeOfferBeforeWrite` recomputes `offerPrice` per item; publish sets `status: public` and copies gym contact snapshot; `onOfferWritten` pushes a notification to branch members; public page renders pricing/contact/QR (display only — no checkout).

### 6.3 Validity-only Session Pack (alternate) *(legacy code reference — not directly observable in browser UI)*

1. Session-plan with `includeSessions: false` sold → `totalSessions: 0`, calendar access by validity window only.

### 6.4 Create a Package Bundle (live UI)

1. Staff opens `/setup` → `Packages` (`/packages`).
2. Launches the 3-step wizard (`Details` → `Items` → `Total`).
3. Step 1 (`Details`) selects `Active`, `Title *`, optional `Description`, `Membership plan *` autocomplete, `Category *`, optional `Goal`, and optional `Running dates` (`Starts`, `Ends`).
4. Proceeds through `Items` (services, facilities, products) and `Total`.

### 6.5 Exceptional Flows

- **Inactive plan/session-plan at POS:** rejected by `lineResolver` *(legacy code reference — not directly observable in browser UI)*.
- **Inactive default trainer on Service Plan:** observed live leaking raw ID `tdyaTOiZ60cS3MZHwIHs` in POS Service config alert and Invoice Preview.
- **Plan count at tier limit:** create blocked with upgrade message *(legacy code reference — not directly observable in browser UI)*.
- **Offer never auto-expires:** `expired` status is not set by any job; public page shows an "Expired" chip purely from `validTill < now` *(legacy code reference — not directly observable in browser UI)*.

### 6.6 State Diagram — Offer

```
Draft --Publish (requires items)--> Public
(Public) -- validTill passed --> [client shows "Expired" chip; status NOT changed]
expired : enum value exists but is never set programmatically (legacy code reference)
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                              | Source                                    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| BR-1  | Plan requires `Plan Name *`, `Length type` (`Duration (days)` or `End of month`), `Duration (days) *` (default `30`), `Price *` (default `0`); `Active` default ON. | Live UI (`2026-12-30`); `plans/model/schema.ts` *(legacy code reference)* |
| BR-2  | Plan creation blocked when plan count ≥ `maxPlans` (legacy code: free 3, basic 10, growth+ unlimited).                                                            | `PlansPage.tsx`, `workspaceTiers.ts` *(legacy code reference)* |
| BR-3  | Plans have no freeze/pause, grace, capacity, or branch-access fields; entitlement is created at sale from duration/price.                                         | Live UI (`2026-12-30`); `fulfillment.ts` *(legacy code reference)* |
| BR-4  | Inactive plans/session-plans cannot be sold.                                                                                                                      | `lineResolver.ts` *(legacy code reference)* |
| BR-5  | Live Service Plan form configures `Redeemable` / `Assignable`, `Number of sessions` (min 1, default 8), `Validity (days)` (`1–1825`, default 30), `Minutes per session` (`1–480`, default 60), `Price` (`0–1,000,000`). *(Legacy code: `includeSessions` / `validityDays` default 90.)* | Live UI (`2026-12-30`); `session-plans/model/schema.ts` *(legacy code reference)* |
| BR-6  | Session sale requires an assigned trainer when `Assign staff at sale` is `Required` (`assignment !== 'optional'`); catalog `Default staff` may satisfy it.       | Live UI; `fulfillment.ts`, `posItemDefinitions.ts` *(legacy code reference)* |
| BR-7  | Offer price = `round(currentPrice * (1 - percentage/100))`; percentage-only (default `10%`, 0–100).                                                               | Live UI; `OfferItemsField.tsx`, `OffersPage.tsx` *(legacy code reference)* |
| BR-8  | Publishing an offer snapshots prices (`"Prices will be snapshotted on publish."`), requires ≥1 item, and sets `status: public` + gym snapshot.                    | Live UI; `OffersPage.tsx` *(legacy code reference)* |
| BR-9  | Public offers are readable unauthenticated when `status == public`.                                                                                               | `firestore.rules` *(legacy code reference)* |
| BR-10 | Offers are display-only and **not** applied at POS; POS uses a separate `Coupon code` field (chapter `07`).                                                       | Live UI; sales engine *(legacy code reference)* |
| BR-11 | Charges (`Fees`) have no active toggle, frequency, or tax/HSN field; custom fees allowed at POS without a catalog doc.                                            | Live UI (`2026-12-30`); `fees/model/schema.ts` *(legacy code reference)* |
| BR-12 | Catalog values are snapshotted onto sold entitlements/orders; later edits are non-retroactive.                                                                    | `fulfillment.ts` *(legacy code reference)* |

---

## 8. Validation Rules

### Live UI Forms (`2026-12-30`)

| Form | Fields & Bounds / Options |
| --- | --- |
| **`/plans` (`Create Plan`)** | `Plan Name *`, `Length type` (`Duration (days)` default \| `End of month`), `Duration (days) *` (default `30`), `Price *` (₹, default `0`), `Tags`, rich-text description, `Active` switch (default ON) |
| **`/session-plans` (`Create Service`)** | `Service type` (`Group Classes`, `Personal Training` default, `Body Massage`, `Physiotherapy`, `Custom`), `Category` (`Workout` default, `Cardio`, `Yoga`, `Other`), `Service name` (`0/100`), `Redeemable` (default) / `Assignable`, `Number of sessions` (min `1`, default `8`), `Validity (days)` (`1–1825`, default `30`), `Minutes per session (Optional)` (`1–480`, default `60`), `Paid` / `Free`, `Price` (`0–1,000,000` — **anomaly:** `SrvPlan DQCG` stores 200+ digits), `Default staff (Optional)`, `Assign staff at sale` (`Optional` default / `Required`), `Membership required to purchase` (`Not required` / `Required` default), `Gym access while active` (`No gym access` default / `Grant access during service`), `Description` |
| **`/packages` Step 1 (`Details`)** | `Active` (default ON), `Title *`, `Description (Optional)`, `Membership plan *` (autocomplete), `Category *` (`General`, `Couple`, `Family`, `Women`, `Students`, `Seniors`, `Corporate`), `Goal (Optional)` (`None`, `Weight Loss`, `Muscle & Strength`, `Yoga & Meditation`, `Cardio & Zumba`, `Sports & Swimming`), `Running dates (Optional)` (`Starts`, `Ends`) |
| **`/fees` (`Create Fee`)** | `Fee Name`, `Description`, `Amount` (₹, default `0`), `Tags` |
| **`/offers` (`Create Offer`)** | `Offer Name`, `Percentage (%)` (default `10`), `Description`, `Valid Till`, `Offer Items` (`Membership Plans`, `Session Packs`) |

### Client-side (Zod) *(legacy code reference — not directly observable in browser UI)*

| Schema              | Rules                                                                                                                                                                                                                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlanSchema`        | `name` ≥1; `duration` ≥1; `price` ≥0; `isActive` default true; optional `tags[]`; passthrough.                                                                                                                                                                                                                                                                      |
| `SessionPlanSchema` | `name` ≥1; `price` ≥0; `sessionType` enum (default personal_training); `validityDays` ≥1 (default 90); `includeSessions` default true; `numberOfClasses` ≥1 required when `includeSessions`; `deliveryType` (`session_pack` \| `unlimited`); `assignment` (`required` \| `optional`); `membershipRequirement` (`not_required` \| `required`); `accessPolicy` (`none` \| `during_service`); optional `tags[]`. |
| `OfferSchema`       | `name` ≥1; `percentage` 0–100 (default 10); `validTill` required; `status` draft/public/expired (default draft); `items` ≥1 (enforced at publish).                                                                                                                                                                                                                  |
| `FeeSchema`         | `name` ≥1; `amount` ≥0; optional `tags[]`.                                                                                                                                                                                                                                                                                                                          |

### Server-side & Firestore Rules *(legacy code reference — not directly observable in browser UI)*

Sale-time: catalog existence and `isActive` checks; trainer required for session lines when `assignment !== 'optional'`. (`lineResolver.ts`, `fulfillment.ts`)

| Resource            | Read                                               | Write                           |
| ------------------- | -------------------------------------------------- | ------------------------------- |
| plans (~688)        | `plans:read` + tenant + branch                     | `plans:write` + tenant + branch |
| offers (~680)       | `offers:read` **or** anonymous if `status==public` | `offers:write`                  |
| sessionPlans (~675) | rules match collection `sessionPlans` (camelCase)  | see §18 mismatch                |
| fees (~794)         | `fees:read`                                        | `fees:write`                    |

---

## 9. Permission Matrix

| Operation            | Staff (perm)               | Owner (`Admin`) | Super Admin | Anonymous      |
| -------------------- | -------------------------- | --------------- | ----------- | -------------- |
| Manage plans         | `plans:*` (create ≤ limit) *(legacy)* | ✅ (live) | ✅ | ❌ |
| Manage session-plans | `session-plans:*` *(legacy)* | ✅ (live) | ✅ | ❌ |
| Manage packages (`/packages`) | *(not tested)* | ✅ (live) | ✅ | ❌ |
| Manage offers (`/offers`) | `offers:*` *(legacy)* | ✅ (live, unlinked) | ✅ | ❌ (→ `/signin?callbackUrl=%2Foffers`) |
| View public offer    | —                          | —               | ✅          | ✅ (if public, legacy) |
| Manage fees (`/fees`) | `fees:*` *(legacy)*       | ✅ (live)       | ✅          | ❌             |

Tier gating *(legacy code reference — not directly observable in browser UI)*: plans free+, fees basic+, session-plans/offers growth+.

---

## 10. State Model

- **Plan / Session-plan / Package:** catalog `Active` switch (`isActive` boolean). **Charges (`Fees`):** no active toggle.
- **Offer:** `draft → public`; `expired` enum exists in legacy code but never set programmatically.
- **Downstream entitlements** (subscriptions / member-sessions) carry their own status enums (see `06`).

---

## 11. Data Model

*(All Firestore paths and schemas below are legacy code reference — not directly observable in browser UI.)*

### `.../plans/{id}`

`name`, `duration` (days), `price`, `isActive`, `description` (rich text), optional `tags[]`, `createdBy`, `tenantId`, timestamps. (`plans/model/schema.ts`)

### `.../session-plans/{id}`

`name`, `price`, `sessionType`, `includeSessions`, `numberOfClasses?`, `validityDays`, `trainerId?`, `isActive`, `description?`, `deliveryType`, `assignment`, `membershipRequirement`, `accessPolicy`, `tags[]`, timestamps. (`session-plans/model/schema.ts`)

### `.../offers/{id}`

`name`, `description`, `percentage`, `validTill`, `status`, gym snapshot (`gymName`/`gymCity`/`gymAddress`/`gymPhone`/`gymWebsite`), `items[]` (`type`, `sourceId`, `title`, `currentPrice`, `offerPrice`, `meta`), timestamps. (`offers/model/schema.ts`)

### `.../fees/{id}`

`name`, `description`, `amount`, optional `tags[]`, timestamps. (`fees/model/schema.ts`)

### Relationships

- Package (`/packages`) bundles a `Membership plan *` with services, facilities, and products. *(Collection name not observed in browser UI.)*
- Offer items reference plan/session-plan `sourceId` (snapshot only).
- Sold plan → subscription (`planId` + `plan` snapshot); sold session-plan → member-session (`sessionPlanId` + `sessionPlan` snapshot including `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`).

### Derived

- Offer `offerPrice` (from percentage); savings (`currentPrice - offerPrice`).
- Member-session derived status (`upcoming`/`active`/`expired`) from validity window at sale.

---

## 12. Business Calculations

*(All calculations below are legacy code reference — not directly observable in browser UI.)*

### 12.1 Offer price

`offerPrice = round(currentPrice * (1 - clamp(percentage,0,100)/100))`. (`OfferItemsField.tsx`, `OffersPage.tsx`)

### 12.2 Subscription duration from plan

`endDate = startDate + (plan.duration || 30) calendar days` (active); `upcoming` (queued) subs have `endDate: null` until activated. (`fulfillment.ts`) *(Live UI also supports `Length type: End of month`.)*

### 12.3 Session pack

`totalSessions = includeSessions ? (numberOfClasses || 1) : 0`; `endDate = startDate + (validityDays || 90)`; status via `deriveMemberSessionStatus`. (`fulfillment.ts`, `memberSessionStatus.ts`) *(Live UI defaults `Validity (days)` to `30`.)*

### 12.4 Fee pricing

Line `unitPrice = overrideUnitPrice ?? fee.amount`; custom fee uses provided unit price + name. (`lineResolver.ts`)

---

## 13. Side Effects

*(All backend triggers and cache behaviors below are legacy code reference — not directly observable in browser UI.)*

| Operation                   | Side effects                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Offer becomes public        | `onOfferWritten` push to branch members.                                               |
| Plan/session-plan/fee write | None (no triggers); only `createResource` timestamps + cache invalidation.             |
| Sale of plan/session-plan   | Creates subscription/member-session, recomputes member entitlement (`07`, `06`, `03`). |

---

## 14. Dependencies

**Upstream:** Tenant Management (branch scope, tier gates, gym snapshot for offers), Authentication, `createResource` *(legacy code reference)*; Settings (`16`, `salesSettings.accessRequiresMembership` *(legacy code reference)*).

**Downstream:**

- **Sales (`07`):** consumes plan/session-plan/fee/package catalogs; POS uses a separate `Coupon code` field (not `/offers`).
- **Subscriptions (`06`) / Member-sessions:** entitlements created from plans/session-plans.
- **Members (`03`):** status recompute after sale; respects access flag + session `accessPolicy` snapshot *(legacy code reference)*.
- **Notifications:** offer-public push *(legacy code reference)*.

---

## 15. Failure Conditions

| Scenario                                                                             | Behavior                                                                                                       |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Sell inactive plan/session-plan                                                      | Rejected at line resolution *(legacy code reference)*.                                                         |
| Inactive default trainer on Service Plan                                             | Leaks raw trainer ID (`tdyaTOiZ60cS3MZHwIHs`) in POS Service config alert and Invoice Preview (Pass A bug).    |
| Unvalidated price on existing Service Plan                                           | `SrvPlan DQCG` stores a 200+ digit price despite `valuemax="1000000"` (live DB anomaly).                       |
| Plan count at limit                                                                  | Create blocked (UI message) *(legacy code reference)*.                                                         |
| Publish offer with no items                                                          | Publish disabled *(legacy code reference)*.                                                                    |
| Session sale without trainer (when `assignment` required and no default `trainerId`) | Fulfillment throws *(legacy code reference)*.                                                                  |
| Offer expiry                                                                         | Not auto-set; only client display *(legacy code reference)*.                                                   |
| Unauthenticated `/offers`                                                            | Redirects to `/signin?callbackUrl=%2Foffers` (live UI `2026-12-30`).                                           |

---

## 16. Edge Cases

- **Validity-only session pack:** 0 sessions, calendar access only *(legacy code reference)*.
- **Offer snapshots stale:** plan/fee price changes don't update existing offer snapshots (`"Prices will be snapshotted on publish."`).
- **Custom POS fee:** no catalog doc; id `custom_{lineId}` *(legacy code reference)*.
- **Backdated plan sale:** if computed end < today, subscription created `expired` *(legacy code reference)*.
- **`onOfferWritten` field mismatch:** trigger reads `discountValue`/`validUntil` while schema uses `percentage`/`validTill` (notification body may be wrong) *(legacy code reference)*.

---

## 17. External Integrations

| Integration              | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| Firebase Cloud Messaging | Offer-public member notifications *(legacy code reference)*. |
| Public offer URL + QR    | Shareable promotion (display only) *(legacy code reference)*. |
| Firestore                | Catalog storage; anonymous read for public offers *(legacy code reference)*. |

---

## 18. Known Functional Limitations, Bugs & Anomalies

| Item                                | Status                       | Evidence                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Inactive default trainer raw ID leak** | **Live bug (Pass A)**   | Inactive default trainer leaks raw ID (`tdyaTOiZ60cS3MZHwIHs`) in POS Service config alert and Invoice Preview.                                                                                                                                                                                                                  |
| **Unvalidated 200+ digit Service Plan price** | **Live DB anomaly** | Existing row `SrvPlan DQCG` on `/session-plans` stores a 200+ digit price despite input `valuemax="1000000"`.                                                                                                                                                                                                                    |
| **Unlinked live routes**            | **Navigation gap**           | `/offers` and `/facilities` are still live routes but unlinked from `/setup` cards and sidebar.                                                                                                                                                                                                                                  |
| **`/packages` empty in audit**      | **Unpopulated**              | `/packages` shows 0 rows currently; Steps 2 (`Items`) and 3 (`Total`) were not filled with saved data in this audit.                                                                                                                                                                                                             |
| Offers vs POS Coupons               | **Separate systems**         | `/offers` is percentage-only and not wired into POS; POS uses a separate `Coupon code` field (chapter `07`; `Coupons` requires `Max` plan).                                                                                                                                                                                      |
| Offer auto-expire                   | **Not implemented**          | `expired` status never set; client date chip only *(legacy code reference)*.                                                                                                                                                                                                                                                     |
| Plan billing cycle / recurring      | **Not modeled**              | Only `Length type` (`Duration (days)` / `End of month`) + flat `price`; no freeze/grace/capacity/branch-access fields in live form.                                                                                                                                                                                              |
| Proration                           | **Not implemented**          | Mentioned only in docs *(legacy code reference)*.                                                                                                                                                                                                                                                                                |
| Session-plans Firestore rules       | **Path/permission mismatch** | Rules match `sessionPlans` (camelCase) and key `"sessionPlans"`, but collection is `session-plans` *(legacy code reference)*.                                                                                                                                                                                                    |
| `PublicOfferPage` branch path       | **Potentially broken**       | Calls `offersApi.api.get(tenantId, offerId)` without `branchId`, but offers are branch-scoped *(legacy code reference)*.                                                                                                                                                                                                         |
| `onOfferWritten` payload            | **Field mismatch**           | Reads `discountValue`/`validUntil` vs schema `percentage`/`validTill` *(legacy code reference)*.                                                                                                                                                                                                                                 |
| Fee status/recurrence/tax           | **Not modeled**              | Charges are flat amounts only (no active toggle, frequency, or tax/HSN field).                                                                                                                                                                                                                                                   |
| `membershipRequirement` enforcement | **Partially enforced**       | Field stored and snapshotted on sale. `assertSaleLinePolicy` rejects checkout when `membershipRequirement === 'required'` and member lacks active subscription (or membership in cart) *(legacy code reference)*. Note live default is **`Required`**.                                                                            |
| Scheduling delivery types           | **Deferred**                 | `deliveryType` values beyond `session_pack`/`unlimited` (appointment/class/assessment) have no fulfillment path *(legacy code reference)*.                                                                                                                                                                                       |
| Catalog tags                        | **Display/filter only**      | `tags[]` affect POS catalog display only; never fulfillment or access behavior *(legacy code reference)*.                                                                                                                                                                                                                        |

---

## 19. Traceability

*(File paths below are legacy code reference — not directly observable in browser UI.)*

| Behavior                       | Implementation                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Plan schema/service/UI         | `src/features/plans/{model/schema.ts,plansService.ts,components/PlansPage.tsx}`                                            |
| Session-plan schema/service/UI | `src/features/session-plans/{model/schema.ts,sessionPlansService.ts,components/SessionPlansPage.tsx}`                      |
| Offer schema/service/UI        | `src/features/offers/{model/schema.ts,offersService.ts,components/OffersPage.tsx,OfferItemsField.tsx,PublicOfferPage.tsx}` |
| Fee schema/service/UI          | `src/features/fees/{model/schema.ts,feesService.ts,components/FeesPage.tsx}`                                               |
| Sale line resolution           | `functions/src/sales/lineResolver.ts`                                                                                      |
| Entitlement creation           | `functions/src/sales/fulfillment.ts`                                                                                       |
| Fulfillment strategy registry  | `functions/src/sales/{fulfillmentStrategyRegistry.ts,fulfillmentStrategies.ts}`                                            |
| POS item definitions           | `src/features/sales/pos/posItemDefinitions.ts`                                                                             |
| Catalog tags (POS)             | `src/lib/catalogTags.ts`, `src/components/{CatalogTagsField.tsx,PosTagFilter.tsx,SessionPlanSelector.tsx}`                 |
| Session status derivation      | `functions/src/memberSessions/memberSessionStatus.ts`                                                                      |
| Offer publish trigger          | `functions/src/triggers/offerTriggers.ts`                                                                                  |
| Tier limits                    | `src/configs/workspaceTiers.ts`                                                                                            |
| Access rules                   | `firestore.rules` (plans ~688, offers ~680, sessionPlans ~675, fees ~794)                                                  |
