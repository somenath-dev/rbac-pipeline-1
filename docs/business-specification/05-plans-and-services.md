# 05 — Plans & Services

## 1. Module Overview

### Purpose

This module defines the **sellable catalog**: membership **plans**, **session-plans** (presented in the UI as **Services**; storage/API names unchanged), **offers** (promotional pricing snapshots), and **fees** (ancillary charges; labeled **Charge** in POS). These are the templates the POS/Sales engine consumes to create member entitlements and revenue.

### Scope

- Membership **plans**: name, duration (days), flat price.
- **Session-plans**: PT/class packs — session count or validity-only, validity days, session type, default trainer.
- **Offers**: promotional pricing snapshots of plans/session-plans, publicly shareable (display only).
- **Fees**: ancillary one-off charges; also custom (ad-hoc) fees at POS.

Subscriptions (`06`) and member-sessions are the entitlements created when these are sold (`07-sales`).

### Business Objectives

- Provide a configurable price book for membership and services.
- Snapshot catalog values onto entitlements at sale time so later catalog edits don't retroactively change sold items.
- Promote offers publicly to drive acquisition.

### Responsibilities

- Persist plan/session-plan/offer/fee catalogs per branch.
- Compute offer pricing from percentage.
- Supply catalog snapshots and prices to the sales engine.

---

## 2. Business Concepts

| Concept                | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Plan**               | Membership template (`.../plans/{id}`): `duration` (days) + flat `price`; `isActive` toggle. Optional `tags[]` for POS filtering.                                                                                                                                                                                                                                                                                                                                         |
| **Session-plan**       | PT/class pack template (`.../session-plans/{id}`): `sessionType`, `price`, `validityDays`, optional `numberOfClasses`; `includeSessions` toggles count-based vs validity-only. Presented in UI as **Service**; wire kind remains `sessionPlan`. Config: `deliveryType` (`session_pack` \| `unlimited`, derived from `includeSessions`), `assignment` (`required` \| `optional`), `membershipRequirement`, `accessPolicy` (`none` \| `during_service`), optional `tags[]`. |
| **Offer**              | Promotional snapshot (`.../offers/{id}`) of selected plans/session-plans at a `percentage` discount; `status` draft/public/expired; publicly readable when `public`.                                                                                                                                                                                                                                                                                                      |
| **Fee**                | Ancillary charge (`.../fees/{id}`): name + amount; or a custom one-off fee at POS without a catalog doc. Labeled **Charge** in POS. Optional `tags[]` for POS filtering.                                                                                                                                                                                                                                                                                                  |
| **Catalog tag**        | Optional `tags[]` on plans, session-plans, fees, and facility plans; used for POS display/filter only — never affects fulfillment or access.                                                                                                                                                                                                                                                                                                                              |
| **Catalog snapshot**   | Point-in-time copy of plan/session-plan stored on the sold entitlement/order; session snapshots include service config fields.                                                                                                                                                                                                                                                                                                                                            |
| **Validity-only pack** | Session-plan with `includeSessions: false` → calendar access only (0 sessions, no redemption).                                                                                                                                                                                                                                                                                                                                                                            |

> **Facility plans** (`facility-plans`) are a separate sellable catalog (parallel to session-plans) documented in chapter `19`; not managed on `/session-plans`.

---

## 3. Actors

| Actor                            | Responsibilities / Permissions                                        |
| -------------------------------- | --------------------------------------------------------------------- |
| **Staff with `plans:*`**         | Manage membership plans (subject to `maxPlans` tier limit on create). |
| **Staff with `session-plans:*`** | Manage session-plans (no count limit).                                |
| **Staff with `offers:*`**        | Create/publish offers (growth+ tier).                                 |
| **Staff with `fees:*`**          | Manage fees (basic+ tier).                                            |
| **Anonymous visitor**            | Read a **public** offer via shareable URL.                            |
| **Super Admin**                  | Full access.                                                          |

---

## 4. Entry Points

| Entry point                                              | Type              | Trigger                         |
| -------------------------------------------------------- | ----------------- | ------------------------------- |
| `/plans` (`PlansPage`)                                   | Route             | Plan CRUD.                      |
| `/session-plans` (`SessionPlansPage`)                    | Route             | Session-plan CRUD.              |
| `/offers` (`OffersPage`)                                 | Route             | Offer CRUD + publish/share.     |
| `/fees` (`FeesPage`)                                     | Route             | Fee CRUD.                       |
| `/p/:tenantId/offers/:offerId` (`PublicOfferPage`)       | Public route      | View published offer.           |
| `plansApi` / `sessionPlansApi` / `offersApi` / `feesApi` | Client services   | CRUD via `createResource`.      |
| `onOfferWritten`                                         | Firestore trigger | Push when offer becomes public. |
| Sales engine (`lineResolver`, `fulfillment`)             | Cloud Functions   | Reads catalog at sale time.     |

---

## 5. Features

### 5.1 Membership Plans

- **Purpose:** Define sellable memberships.
- **Description:** CRUD: name, duration (days), price, rich-text description, active toggle; optional `tags[]` for POS filtering.
- **Preconditions:** `plans:create/update`; on create, plan count < `maxPlans` for tier.
- **Postconditions:** Plan persisted; available in POS plan selector (active only).

### 5.2 Services (session-plans)

- **Purpose:** Define PT/class packs (Services in UI).
- **Description:** CRUD: name, session type (`yoga`/`personal_training`/`power_lifting`/`steam_bath`), price, validity days (default 90), include-sessions toggle, number of sessions (required when included), optional default trainer. Service config: `deliveryType` (`session_pack` when `includeSessions`, else `unlimited`), `assignment` (`required` \| `optional`), `membershipRequirement` (`not_required` \| `required`), `accessPolicy` (`none` \| `during_service`), optional `tags[]`.
- **Preconditions:** `session-plans:*`; growth+ tier.
- **Postconditions:** Session-plan persisted; available in POS Services tab. Trainer required at sale only when `assignment !== 'optional'` (or when catalog `trainerId` provides a default).

### 5.3 Offers

- **Purpose:** Promote discounted bundles publicly.
- **Description:** Select plans/session-plans, set `percentage`; `offerPrice = round(currentPrice * (1 - pct/100))`. Save draft or Publish (status `public`, requires ≥1 item); publish copies gym snapshot and opens a share dialog with public URL + QR.
- **Preconditions:** `offers:*`; growth+ tier; items present to publish.
- **Postconditions:** Offer stored; if public, readable unauthenticated; members notified.

### 5.4 Fees

- **Purpose:** Charge ancillary amounts.
- **Description:** CRUD: name, description, amount; optional `tags[]` for POS filtering. POS also supports custom one-off fees (name + amount, id `custom_{lineId}`); fee lines labeled **Charge** in POS.
- **Preconditions:** `fees:*`; basic+ tier.
- **Postconditions:** Fee available as a POS line; no entitlement created.

---

## 6. Business Workflows

### 6.1 Sell a Plan (primary)

1. Staff opens POS, selects an **active** plan (inactive plans rejected at line resolution).
2. Sale engine reads plan, snapshots it, computes subscription dates (`07-sales`, `06-subscriptions`).
3. Catalog edits afterward do not change the sold subscription (snapshot is point-in-time).

### 6.2 Publish an Offer (alternate)

1. Staff builds an offer with items + percentage.
2. `normalizeOfferBeforeWrite` recomputes `offerPrice` per item; publish sets `status: public` and copies gym contact snapshot.
3. `onOfferWritten` pushes a notification to branch members when it becomes public.
4. Public page renders pricing/contact/QR (display only — no checkout).

### 6.3 Validity-only Session Pack (alternate)

1. Session-plan with `includeSessions: false` sold → `totalSessions: 0`, calendar access by validity window only.

### 6.4 Exceptional Flows

- **Inactive plan/session-plan at POS:** rejected by `lineResolver`.
- **Plan count at tier limit:** create blocked with upgrade message.
- **Offer never auto-expires:** `expired` status is not set by any job; public page shows an "Expired" chip purely from `validTill < now`.

### 6.5 State Diagram — Offer

```
draft --Publish (requires items)--> public
(public) -- validTill passed --> [client shows "Expired" chip; status NOT changed]
expired : enum value exists but is never set programmatically
```

---

## 7. Business Rules

| #     | Rule                                                                                                                                                              | Source                                    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| BR-1  | Plan requires `name`, `duration ≥ 1` day, `price ≥ 0`; `isActive` default true.                                                                                   | `plans/model/schema.ts`                   |
| BR-2  | Plan creation blocked when plan count ≥ `maxPlans` (free 3, basic 10, growth+ unlimited).                                                                         | `PlansPage.tsx`, `workspaceTiers.ts`      |
| BR-3  | Plans have no billing cycle and no entitlement config; entitlement is created at sale from `duration`/`price`.                                                    | `plans/model/schema.ts`, `fulfillment.ts` |
| BR-4  | Inactive plans/session-plans cannot be sold.                                                                                                                      | `lineResolver.ts`                         |
| BR-5  | Session-plan when `includeSessions` requires `numberOfClasses ≥ 1`; else validity-only (0 sessions).                                                              | `session-plans/model/schema.ts`           |
| BR-6  | Session sale requires an assigned trainer when catalog `assignment !== 'optional'`; catalog `trainerId` may satisfy the requirement without manual POS selection. | `fulfillment.ts`, `posItemDefinitions.ts` |
| BR-7  | Offer price = `round(currentPrice * (1 - percentage/100))`; percentage 0–100.                                                                                     | `OfferItemsField.tsx`, `OffersPage.tsx`   |
| BR-8  | Publishing an offer requires ≥1 item and sets `status: public` + gym snapshot.                                                                                    | `OffersPage.tsx`                          |
| BR-9  | Public offers are readable unauthenticated when `status == public`.                                                                                               | `firestore.rules`                         |
| BR-10 | Offers are display-only and **not** applied at POS (no offer pricing in sales).                                                                                   | sales engine (no offer refs)              |
| BR-11 | Fees have no status/recurrence; custom fees allowed at POS without a catalog doc.                                                                                 | `fees/model/schema.ts`, `PosFeeTab.tsx`   |
| BR-12 | Catalog values are snapshotted onto sold entitlements/orders; later edits are non-retroactive.                                                                    | `fulfillment.ts`                          |

---

## 8. Validation Rules

### Client-side (Zod)

| Schema              | Rules                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlanSchema`        | `name` ≥1; `duration` ≥1; `price` ≥0; `isActive` default true; optional `tags[]`; passthrough.                                                                                                                                                                                                                                                                                                                |
| `SessionPlanSchema` | `name` ≥1; `price` ≥0; `sessionType` enum (default personal_training); `validityDays` ≥1 (default 90); `includeSessions` default true; `numberOfClasses` ≥1 required when `includeSessions`; `deliveryType` (`session_pack` \| `unlimited`); `assignment` (`required` \| `optional`); `membershipRequirement` (`not_required` \| `required`); `accessPolicy` (`none` \| `during_service`); optional `tags[]`. |
| `OfferSchema`       | `name` ≥1; `percentage` 0–100 (default 10); `validTill` required; `status` draft/public/expired (default draft); `items` ≥1 (enforced at publish).                                                                                                                                                                                                                                                            |
| `FeeSchema`         | `name` ≥1; `amount` ≥0; optional `tags[]`.                                                                                                                                                                                                                                                                                                                                                                    |

### Server-side

Sale-time: catalog existence and `isActive` checks; trainer required for session lines when `assignment !== 'optional'`. (`lineResolver.ts`, `fulfillment.ts`)

### Firestore Rules

| Resource            | Read                                               | Write                           |
| ------------------- | -------------------------------------------------- | ------------------------------- |
| plans (~688)        | `plans:read` + tenant + branch                     | `plans:write` + tenant + branch |
| offers (~680)       | `offers:read` **or** anonymous if `status==public` | `offers:write`                  |
| sessionPlans (~675) | rules match collection `sessionPlans` (camelCase)  | see §18 mismatch                |
| fees (~794)         | `fees:read`                                        | `fees:write`                    |

---

## 9. Permission Matrix

| Operation            | Staff (perm)               | Owner | Super Admin | Anonymous      |
| -------------------- | -------------------------- | ----- | ----------- | -------------- |
| Manage plans         | `plans:*` (create ≤ limit) | ✅    | ✅          | ❌             |
| Manage session-plans | `session-plans:*`          | ✅    | ✅          | ❌             |
| Manage offers        | `offers:*`                 | ✅    | ✅          | ❌             |
| View public offer    | —                          | —     | ✅          | ✅ (if public) |
| Manage fees          | `fees:*`                   | ✅    | ✅          | ❌             |

Tier gating: plans free+, fees basic+, session-plans/offers growth+.

---

## 10. State Model

- **Plan / Session-plan / Fee:** catalog `isActive` boolean (fees have none) — no lifecycle states.
- **Offer:** `draft → public`; `expired` enum exists but never set programmatically.
- **Downstream entitlements** (subscriptions / member-sessions) carry their own status enums (see `06`).

---

## 11. Data Model

### `.../plans/{id}`

`name`, `duration` (days), `price`, `isActive`, `description` (rich text), optional `tags[]`, `createdBy`, `tenantId`, timestamps. (`plans/model/schema.ts`)

### `.../session-plans/{id}`

`name`, `price`, `sessionType`, `includeSessions`, `numberOfClasses?`, `validityDays`, `trainerId?`, `isActive`, `description?`, `deliveryType`, `assignment`, `membershipRequirement`, `accessPolicy`, `tags[]`, timestamps. (`session-plans/model/schema.ts`)

### `.../offers/{id}`

`name`, `description`, `percentage`, `validTill`, `status`, gym snapshot (`gymName`/`gymCity`/`gymAddress`/`gymPhone`/`gymWebsite`), `items[]` (`type`, `sourceId`, `title`, `currentPrice`, `offerPrice`, `meta`), timestamps. (`offers/model/schema.ts`)

### `.../fees/{id}`

`name`, `description`, `amount`, optional `tags[]`, timestamps. (`fees/model/schema.ts`)

### Relationships

- Offer items reference plan/session-plan `sourceId` (snapshot only).
- Sold plan → subscription (`planId` + `plan` snapshot); sold session-plan → member-session (`sessionPlanId` + `sessionPlan` snapshot including `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`).

### Derived

- Offer `offerPrice` (from percentage); savings (`currentPrice - offerPrice`).
- Member-session derived status (`upcoming`/`active`/`expired`) from validity window at sale.

---

## 12. Business Calculations

### 12.1 Offer price

`offerPrice = round(currentPrice * (1 - clamp(percentage,0,100)/100))`. (`OfferItemsField.tsx`, `OffersPage.tsx`)

### 12.2 Subscription duration from plan

`endDate = startDate + (plan.duration || 30) calendar days` (active); `upcoming` (queued) subs have `endDate: null` until activated. (`fulfillment.ts`)

### 12.3 Session pack

`totalSessions = includeSessions ? (numberOfClasses || 1) : 0`; `endDate = startDate + (validityDays || 90)`; status via `deriveMemberSessionStatus`. (`fulfillment.ts`, `memberSessionStatus.ts`)

### 12.4 Fee pricing

Line `unitPrice = overrideUnitPrice ?? fee.amount`; custom fee uses provided unit price + name. (`lineResolver.ts`)

---

## 13. Side Effects

| Operation                   | Side effects                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Offer becomes public        | `onOfferWritten` push to branch members.                                               |
| Plan/session-plan/fee write | None (no triggers); only `createResource` timestamps + cache invalidation.             |
| Sale of plan/session-plan   | Creates subscription/member-session, recomputes member entitlement (`07`, `06`, `03`). |

---

## 14. Dependencies

**Upstream:** Tenant Management (branch scope, tier gates, gym snapshot for offers), Authentication, `createResource`; Settings (`16`, `salesSettings.accessRequiresMembership`).

**Downstream:**

- **Sales (`07`):** consumes plan/session-plan/fee catalogs; offers are not consumed.
- **Subscriptions (`06`) / Member-sessions:** entitlements created from plans/session-plans.
- **Members (`03`):** status recompute after sale; respects access flag + session `accessPolicy` snapshot.
- **Notifications:** offer-public push.

---

## 15. Failure Conditions

| Scenario                                                                             | Behavior                           |
| ------------------------------------------------------------------------------------ | ---------------------------------- |
| Sell inactive plan/session-plan                                                      | Rejected at line resolution.       |
| Plan count at limit                                                                  | Create blocked (UI message).       |
| Publish offer with no items                                                          | Publish disabled.                  |
| Session sale without trainer (when `assignment` required and no default `trainerId`) | Fulfillment throws.                |
| Offer expiry                                                                         | Not auto-set; only client display. |

---

## 16. Edge Cases

- **Validity-only session pack:** 0 sessions, calendar access only.
- **Offer snapshots stale:** plan/fee price changes don't update existing offer snapshots.
- **Custom POS fee:** no catalog doc; id `custom_{lineId}`.
- **Backdated plan sale:** if computed end < today, subscription created `expired`.
- **`onOfferWritten` field mismatch:** trigger reads `discountValue`/`validUntil` while schema uses `percentage`/`validTill` (notification body may be wrong).

---

## 17. External Integrations

| Integration              | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| Firebase Cloud Messaging | Offer-public member notifications.                 |
| Public offer URL + QR    | Shareable promotion (display only).                |
| Firestore                | Catalog storage; anonymous read for public offers. |

---

## 18. Known Functional Limitations

| Item                                | Status                       | Evidence                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offers at POS                       | **Not wired**                | Sales engine never references offers; pricing uses catalog prices.                                                                                                                                                                                                                                                                 |
| Offer auto-expire                   | **Not implemented**          | `expired` status never set; client date chip only.                                                                                                                                                                                                                                                                                 |
| Plan billing cycle / recurring      | **Not modeled**              | Only `duration` + flat `price`.                                                                                                                                                                                                                                                                                                    |
| Proration                           | **Not implemented**          | Mentioned only in docs.                                                                                                                                                                                                                                                                                                            |
| Session-plans Firestore rules       | **Path/permission mismatch** | Rules match `sessionPlans` (camelCase) and key `"sessionPlans"`, but collection is `session-plans` → rules likely ineffective for this path.                                                                                                                                                                                       |
| `PublicOfferPage` branch path       | **Potentially broken**       | Calls `offersApi.api.get(tenantId, offerId)` without `branchId`, but offers are branch-scoped.                                                                                                                                                                                                                                     |
| `onOfferWritten` payload            | **Field mismatch**           | Reads `discountValue`/`validUntil` vs schema `percentage`/`validTill`.                                                                                                                                                                                                                                                             |
| Fee status/recurrence               | **Not modeled**              | Fees are flat amounts only.                                                                                                                                                                                                                                                                                                        |
| `membershipRequirement` enforcement | **Partially enforced**       | Field stored and snapshotted on sale. `assertSaleLinePolicy` rejects checkout when `membershipRequirement === 'required'` and member lacks active subscription (or membership in cart) for session and facility lines (`memberEntitlementGuard.ts`). Client POS pre-check applies to session lines only (`posItemDefinitions.ts`). |
| Scheduling delivery types           | **Deferred**                 | `deliveryType` values beyond `session_pack`/`unlimited` (appointment/class/assessment) have no fulfillment path.                                                                                                                                                                                                                   |
| Catalog tags                        | **Display/filter only**      | `tags[]` affect POS catalog display only; never fulfillment or access behavior.                                                                                                                                                                                                                                                    |

---

## 19. Traceability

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
