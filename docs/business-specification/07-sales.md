# 07 — Sales & Orders (POS)

> **Live UI Audit:** Audited `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). All backend/Firestore/Cloud Function/cron/schema details retained from prior source documentation are explicitly labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

The Sales module is the **point-of-sale (POS) checkout engine**. In the live UI, it lives under the unified `Sales` workspace (`Orders`, `Memberships`, `Services`, `Facilities`) and the `New Sale` POS dialog (6 catalog tabs: `Packages`, `Memberships`, `Services`, `Facilities`, `Products`, `Charges`). *(Legacy code reference — not directly observable in browser UI)*: It turns a cart of catalog items (plans, session-plans, fees, facility plans, products) into an **order**, an **invoice**, **payment(s)**, and the resulting **entitlements** (subscriptions, member-sessions, facility bookings, inventory movements) — atomically and idempotently.

### Scope

- Live unified `Sales` workspace: `Orders` (`/sales/orders`), `Memberships` (`/sales/memberships`), `Services` (`/sales/services`), `Facilities` (`/sales/facility-bookings`). Legacy `/orders` redirects to `/sales/orders`.
- Live `New Sale` POS dialog (opened via `Sell` on member) with 6 catalog tabs (adds `Packages` alongside `Memberships`, `Services`, `Facilities`, `Products`, `Charges`).
- Initial checkout via `completeSale` Cloud Function *(legacy code reference — not directly observable in browser UI)*.
- Follow-up payments via `recordSalePayment` (see `08`) *(legacy code reference — not directly observable in browser UI)*.
- Line resolution, pricing, GST, fulfillment *(legacy code reference — not directly observable in browser UI)*.
- Order lifecycle & `Correct sale` flow (live `More actions` → `Edit notes`, `Correct sale` replaces standalone Cancel/Void buttons; legacy `cancelOrder`/`voidInvoice`/`refundPayment` callables retained as legacy code reference).

### Business Objectives

- Single transactional path for all revenue capture.
- Server-owned financial/fulfillment state (clients never write order/invoice/payment docs).
- Idempotent checkout safe against retries.

### Responsibilities

- Resolve and price each cart line from catalog.
- Compute totals, discount, GST.
- Persist order → invoice → payments → fulfillment in sequence.
- Reverse fulfillment on cancel/void/refund.

---

## 2. Business Concepts

> *(Wire-level fields, collection paths, idempotency keys, and `Invoice mode` enum below are legacy code reference — not directly observable in browser UI.)*

| Concept | Definition |
| --- | --- |
| **Order** | `.../orders/{id}` *(legacy code reference)*: record of a sale — line snapshots, totals, status, payment status, links. Displayed on `/sales/orders` as `ORD...` / `INV...`. |
| **Line (kind)** | *(Legacy code reference)* `subscriptionPlan`, `sessionPlan`, `fee`, `facilityBooking`, `product`. Wire kind `fee` is labeled **Charge** in POS UI. *(Live UI adds a `Packages` tab; its wire kind was not inspected.)* |
| **Sellable category** | Live POS dialog exposes 6 tabs: `Packages`, `Memberships` (default), `Services`, `Facilities`, `Products`, `Charges`. *(Legacy code reference)*: `POS_ITEM_CATEGORY_LABEL` maps `subscriptionPlan` → Membership, `sessionPlan` → Service, `fee` → Charge, `facilityBooking` → Facility, `product` → Product. |
| **Facility catalogRef** | `facility-plan` only; POS facility sales fulfill to `facility-bookings` *(legacy code reference)*. |
| **Line snapshot** | Server-resolved priced line stored on the order (`OrderLineSnapshot`) *(legacy code reference)*. |
| **Invoice** | Aggregated billing doc across one or more orders (see `09`). |
| **Payment** | Money received, allocated to order(s)/invoice (see `08`). |
| **Fulfillment** | Creation of entitlements per line *(legacy code reference)*. |
| **Idempotency key** | `pos_{memberId}_{ms}`; dedupes checkout + payments server-side *(legacy code reference)*. |
| **Payment mode** | Live POS: `Full paid` (default), `Partial` (`Amount (₹)`, `Collecting now`, `Balance due`), `Unpaid`. *(Legacy code reference)*: `full`, `partial`, `unpaid`. |
| **Invoice mode** | *(Legacy code reference — not visible in live `New Sale` POS UI)*: `create_new_invoice`, `attach_to_existing_invoice`, `bill_later`. |

---

## 3. Actors

| Actor | Responsibilities / Permissions |
| --- | --- |
| **Admin / Staff (`sales`/`payments:create` — legacy code reference)** | Run `New Sale` POS checkout, record payments. *(Only `Admin` role was audited live.)* |
| **Staff with cancel/refund perms** | *(Legacy code reference)* Cancel orders, void invoices, refund payments. Live UI exposes `Correct sale` in Order Summary Drawer `More actions`. |
| **Member** | Read own orders (read-only) *(legacy code reference)*. |
| **Cloud Functions** | Own all order/invoice/payment/fulfillment writes *(legacy code reference)*. |
| **Super Admin** | Full access *(legacy code reference)*. |

---

## 4. Entry Points

| Entry point | Type | Trigger / Live Observation |
| --- | --- | --- |
| `New Sale` POS Dialog (`Sell` on member) | Live UI | **6 catalog tabs:** `Packages`, `Memberships` (default), `Services`, `Facilities`, `Products`, `Charges`. Tag filters observed on `Memberships`: `All`, `Membership`, `Rbac`, `Standard`. |
| `/sales/orders` *(legacy `/orders` redirects here)* | Live Route | Unified `Sales` workspace tab (`Orders`, `Memberships` → `/sales/memberships`, `Services` → `/sales/services`, `Facilities` → `/sales/facility-bookings`). Filters: `All 26`, `Completed 23`, `Payment Due`, `Cancelled 3`, `Draft`; Period: `Today`, `This month`, `All time`; CTA: `Export CSV`. |
| Order Summary Drawer (`View Details` on `/sales/orders`) | Live UI | `View invoice`, `More actions` (`Edit notes`, `Correct sale` — replaces standalone Cancel/Void buttons), `Open full page`, `Bill details`, `Payments`, `Order details`, WhatsApp link. |
| `/orders/:id` | Legacy Route | *(Legacy code reference — not directly observable in browser UI)* Order detail route; live drawer includes `Open full page`. |
| `completeSale` | Cloud Function | Create order+invoice+payments+fulfillment *(legacy code reference — not directly observable in browser UI)*. |
| `recordSalePayment` | Cloud Function | Follow-up payment on existing order/invoice (`08`) *(legacy code reference — not directly observable in browser UI)*. |
| `cancelOrder` / `voidInvoice` / `refundPayment` | Cloud Functions | Reversals *(legacy code reference — not directly observable in browser UI)*. |
| `onOrderWritten` (`paymentTriggers`) | Trigger | Order-completed notification *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 POS checkout (`New Sale` dialog — live UI `2026-12-30`)

- **Purpose:** Sell one or more catalog items to a member.
- **Catalog Tabs (6):** `Packages` (newly added), `Memberships` (default), `Services`, `Facilities`, `Products`, `Charges`.
- **Tag filters observed on `Memberships`:** `All`, `Membership`, `Rbac`, `Standard`.
- **Item configuration observed:**
  - `Memberships`: `Subscription Start Date` (`Auto` `"Starts after the current subscription"` / `Custom Date`).
  - `Services`: `Staff *` + `Auto` / `Custom Date` — **live bug:** inactive default staff leaks raw ID `tdyaTOiZ60cS3MZHwIHs`.
  - `Facilities`: `Rent ₹400` + `Refundable deposit ₹40 · not billed`, `Auto` / `Custom Date`, visual unit grid `VB-100..VB-139`.
  - `Charges`: saved charges + `Custom Charge` one-time any amount.
- **Cart & Checkout panel:**
  - Item controls: `Remove item`, `Edit starts date`, `Edit ends date` (**no price-override + reason button visible in cart**).
  - `Discounts`: **`Coupon code` textbox + `Apply` button STILL rendered on Growth Plan** even though `/payments-workspace/coupons` is gated to Max plan; plus `Discount amount (₹)` / `Discount percent (%)` toggle.
  - `Payment`: `Full paid` (default), `Partial` (`Amount (₹)`, `Collecting now`, `Balance due`), `Unpaid`.
  - Payment methods: `UPI` (default per `/sales-access`), `Cash`, `Card`, `Bank Transfer` *(no `cheque`/`other` toggle in POS quick picker observed; default method configurable in `/sales-access`)*.
  - `Notes (optional)`. *(No invoice mode toggle visible.)*
- **Preconditions / Postconditions:** *(Legacy code reference — not directly observable in browser UI)* Member selected (prop); `payments:create`; lines valid/active; tier-gated modules allowed. Submits to `completeSale`; creates order `completed`, invoice (unless `bill_later`), payment(s), entitlements, receipt.

### 5.2 Orders list & Order Summary Drawer (`/sales/orders` — live UI `2026-12-30`)

- **Route:** Legacy `/orders` redirects to `/sales/orders`.
- **Filters:** `All 26`, `Completed 23`, `Payment Due`, `Cancelled 3`, `Draft`.
- **Period filter:** `Today`, `This month`, `All time`.
- **CTA:** `Export CSV`.
- **Table columns:** `ORDER` (`ORD...` / `INV...`), `DATE` (sortable), `CUSTOMER`, `PAYMENT`, `AMOUNT`, `ITEMS`, `STATUS`, `ACTIONS` (`Download Invoice`, `View Details`).
- **Order Summary Drawer:** `View invoice`, `More actions` (`Edit notes`, `Correct sale` — replaces standalone Cancel/Void buttons), `Open full page`, `Bill details`, `Payments`, `Order details`, WhatsApp link.

### 5.3 Line resolution & pricing *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Authoritative server pricing.
- **Description:** Each line resolved from catalog; active/availability checks; optional override unit price (requires reason — *not visible in live POS cart UI*).
- **Postconditions:** Priced `OrderLineSnapshot` with `lineTotal`.

### 5.4 GST tax invoicing *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Statutory tax compliance.
- **Description:** When tenant has valid GSTIN + `taxInvoicingEnabled`, compute CGST/SGST or IGST + cess per line; persist `taxTotals`. *(Live note: `Enable GST tax invoicing` is OFF on `Demogym` in `/tenant-settings`.)*

### 5.5 Cancel / Void / Refund / Correct sale

- **Live UI:** Order Summary Drawer `More actions` exposes `Correct sale` (replaces standalone Cancel/Void buttons), and `/payments-workspace/refunds` provides a dedicated refund history and `New refund` wizard (see `08`).
- **Description:** *(Legacy code reference — not directly observable in browser UI)* Cancel unpaid order; void zero-paid invoice; refund payment (full/partial) with optional fulfillment reversal.

### 5.6 Receipts

- **Live UI:** Invoice preview modal offers `Thermal (80mm)`, `A4 / Office`, `WhatsApp` (see `09`).
- **Description:** *(Legacy code reference — not directly observable in browser UI)* Rendered via `window.print()` (no PDF library).

---

## 6. Business Workflows

> *(Server-side execution steps in §6.1–§6.6 are legacy code reference — not directly observable in browser UI.)*

### 6.1 Normal checkout (primary, `create_new_invoice`)

1. Staff opens `NewPosDialog(memberId)`, adds lines, sets discount + payment mode/method.
2. Client builds `CompleteSaleLineInput[]` + idempotency key → `completeSale`.
3. Server resolves each line (`resolveLineSnapshot`), checks policy (tier, member eligibility).
4. Compute subtotal, discount, GST → payable total; `validateSaleFinancials`.
5. **Resolve IDs** (tx): idempotency doc + ORD/INV counters.
6. **Order saved** with snapshots (`processingStage: order_saved`).
7. **Invoice upserted** (`persistInvoiceWithStatutoryRules`); order `invoicingStatus: linked`.
8. **Payments recorded** (tx): payment doc(s) + invoice balances + order `paymentStatus` + audit event.
9. **Fulfillment**: dispatches per line via **FulfillmentStrategyRegistry** — subscriptions, member-sessions, facility bookings, inventory; member entitlement recompute.
10. **Finalize**: order `status: completed`, `fulfillmentStatus: fulfilled`, legacy `subscriptionId`/`memberSessionId` pointers.
11. Receipt shown.

### 6.2 Partial / unpaid (alternate)

- `partial`: payment = `partialPaymentAmount`; order `partially_paid`.
- `unpaid`: no payment; order `unpaid`/`uninvoiced` depending on mode.

### 6.3 Bill later (alternate)

- `bill_later`: no invoice persisted; draft/uninvoiced order.

### 6.4 Retry (idempotent)

- Same idempotency key replays: completed orders short-circuit; existing payment IDs not duplicated; fulfilled lineIds skipped.

### 6.5 Reversals (exceptional)

- **Cancel order:** unpaid only → `status: cancelled`, fulfillment reversed, sole-order invoice may be voided.
- **Void invoice:** `amountPaid == 0` only → invoice `voided`, orders `paymentStatus: voided`, fulfillment reversed.
- **Refund payment:** refund doc (`REF…`), invoice/order balances adjusted, optional fulfillment reversal; paid orders must be refunded before cancel.

### 6.6 State Diagram — Order

```
draft/processing --completeSale--> completed
completed (unpaid) --recordSalePayment--> completed (partially_paid/paid)
completed (unpaid) --cancelOrder--> cancelled
completed --voidInvoice--> paymentStatus: voided
completed (paid) --refundPayment--> paymentStatus: refunded
```

---

## 7. Business Rules

> *(Source-file rules below are legacy code reference — not directly observable in browser UI.)*

| #     | Rule                                                                                                                                                                           | Source                                               |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| BR-1  | All order/invoice/payment writes are server-only; clients may only edit order `notes`.                                                                                         | `firestore.rules` 1078-1092                          |
| BR-2  | Override unit price requires non-empty reason and ≥0.                                                                                                                          | `lineResolver.ts:31-36`                              |
| BR-3  | Inactive plan/session-plan/facility-plan, inactive/archived product, retired/maintenance facility asset cannot be sold.                                                        | `lineResolver.ts`                                    |
| BR-4  | Custom fee (id `custom_…`) requires `pricingContext.unitPrice`; legacy asset-first facility lines may require explicit pricing context; facility-plan lines use catalog price. | `lineResolver.ts`                                    |
| BR-5  | Discount ≤ subtotal; payment total ≤ payable (unless draft/bill_later).                                                                                                        | `validateSaleFinancials.ts`                          |
| BR-6  | GST applies only when tenant `taxInvoicingEnabled` + valid GSTIN.                                                                                                              | `gstTax.ts:85-108`                                   |
| BR-7  | Fees create no entitlement.                                                                                                                                                    | `fulfillment.ts:519-523`                             |
| BR-8  | Session-plan line requires `metadata.assignedTrainerId` when catalog snapshot `assignment !== 'optional'`.                                                                     | `fulfillment.ts`                                     |
| BR-9  | Idempotency key reused on retry; completed order replay is a no-op.                                                                                                            | `posCheckoutIdempotency.ts`, `handler.ts:447-458`    |
| BR-10 | Cancel allowed unpaid only; paid orders must be refunded first.                                                                                                                | `voidCancelHandlers.ts:207-215`                      |
| BR-11 | Void invoice only if `amountPaid == 0`.                                                                                                                                        | `voidCancelHandlers.ts:57-121`                       |
| BR-12 | Order line totals: `lineSubtotal = unitPrice*qty`, `lineDiscount: 0`, `lineTotal = lineSubtotal`.                                                                              | `lineResolver.ts`                                    |
| BR-13 | Invoice/order/payment IDs derived from idempotency key + counters.                                                                                                             | `repository.ts`, `helpers.ts`                        |
| BR-14 | `membershipRequirement: required` on session or facility line snapshots enforced at checkout (`assertSaleLinePolicy`); client POS pre-check for session lines only.            | `memberEntitlementGuard.ts`, `posItemDefinitions.ts` |

---

## 8. Validation Rules

### Client (Live UI + Legacy)

- **Live `New Sale` POS UI (`2026-12-30`):** 6 tabs (`Packages`, `Memberships`, `Services`, `Facilities`, `Products`, `Charges`); `Services` requires `Staff *`; cart supports `Remove item`, `Edit starts date`, `Edit ends date` (no price-override + reason button visible); `Discount amount (₹)` / `Discount percent (%)` toggle + `Coupon code` + `Apply` (even on Growth Plan); `Payment`: `Full paid`, `Partial` (`Amount (₹)`, `Collecting now`, `Balance due`), `Unpaid`; methods: `UPI` (default per `/sales-access`), `Cash`, `Card`, `Bank Transfer` (no `cheque`/`other` toggle observed); `Notes (optional)`; no invoice mode toggle visible.
- *(Legacy code reference — not directly observable in browser UI)*: Cart non-empty; discount/payment amounts numeric; payment amount from mode; per-line validation (trainer, membership for sessions, facility dates/units). GST estimate mirrored for UI only.

### Server (`completeSale`) *(legacy code reference — not directly observable in browser UI)*

- Auth + staff `payments:create`.
- Per-line catalog existence/active checks (`lineResolver`).
- `assertSaleLinePolicy` (tier module gates + member eligibility).
- `validateSaleFinancials` (discount ≤ subtotal; payments ≤ payable).

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- Orders: read by perm/branch; `create, delete: false`; update only `notes`+`updatedAt` (`isClientSafeOrderNotesUpdate`).
- Invoices/payments: read-only; all writes `false`.

---

## 9. Permission Matrix

> *(Permission matrix reflects legacy code reference — not directly observable in browser UI; only `Admin` role was audited live.)*

| Operation                        | Staff                 | Member | Server | Super Admin      |
| -------------------------------- | --------------------- | ------ | ------ | ---------------- |
| Read order                       | ✅ `orders:read`      | ✅ own | ✅     | ✅               |
| Edit order notes                 | ✅ `orders:update`    | ❌     | ✅     | ✅               |
| Checkout (`completeSale`)        | ✅ `payments:create`  | ❌     | ✅     | ✅               |
| Record payment                   | ✅ `payments:create`  | ❌     | ✅     | ✅               |
| Cancel / void / refund           | ✅ (respective perms) | ❌     | ✅     | ✅               |
| Create/delete order doc directly | ❌                    | ❌     | ✅     | ❌ (rules block) |

---

## 10. State Model

> *(State values and processing stages below are legacy code reference — not directly observable in browser UI. Live `/sales/orders` filter pills show `All 26`, `Completed 23`, `Payment Due`, `Cancelled 3`, `Draft`.)*

### Order lifecycle (`status`)

`draft → processing → completed`; `failed`; `cancelled`.

### Order `paymentStatus`

`uninvoiced → unpaid → partially_paid → paid`; `refunded`; `voided`.

### Processing stages (server)

`initialized → order_saved → invoice_upserted → payments_recorded → fulfillment_done → completed`.

---

## 11. Data Model

> *(Schema, relationships, and audit paths below are legacy code reference — not directly observable in browser UI.)*

### `.../orders/{id}`

`memberId`, `items[]` (`OrderLineSnapshot`), `subtotal`, `discount`, `total`, `status`, `paymentStatus`, `invoiceId`, `paymentIds[]`, `notes`, `createdBy`, `updatedBy`, `fulfillmentResults[]`, legacy `subscriptionId`/`memberSessionId`, `taxTotals` (GST), processing/fulfillment status, timestamps.

### `OrderLineSnapshot`

`lineId`, `kind`, `quantity`, `title`, `catalogRef`, `unitPrice`, `lineSubtotal`, `lineDiscount`, `lineTotal`, `metadata?`, `catalogSnapshot?` (session-plans and facility-plans include `assignment`, `accessPolicy`, `deliveryType`, `membershipRequirement`), `gstLineClassification?`, `taxSnapshot?`.

### Relationships

- Order → invoice (`invoiceId`, invoice `orderIds[]`).
- Order → payments (`paymentIds[]`, payment `orderAllocations[]`).
- Order → subscriptions / member-sessions / facility bookings / inventory movements (`fulfillmentResults`).

### Derived / audit

- `paymentStatus` derived from allocated amount vs total.
- `auditEvents/{id}` `payment.recorded` per payment.
- Idempotency mapping at `tenants/{tenantId}/saleIdempotency/{docId}`.

---

## 12. Business Calculations

> *(Formulas below are legacy code reference — not directly observable in browser UI.)*

### 12.1 Subtotal

Sum of `lineSubtotal` over resolved lines. (`handler.ts:480-500`)

### 12.2 Discount

`discount = sum(request.discounts.amount)`, clamped ≤ subtotal. (`handler.ts`, `validateSaleFinancials`)

### 12.3 Payable total

- Non-GST: `max(0, subtotal - discount)`.
- GST: `gstCtx.payableTotal` = `grandTotal` from `computeGstForOrderLines`. (`saleGstOrchestrator.ts`)

### 12.4 GST

Per-line CGST+SGST (intra-state) or IGST (inter-state) + cess; default service rate 18%; tax-inclusive prices reverse-calculated. (`gstTax.ts`)

### 12.5 Payment amount

`unpaid → 0`; `partial → partialPaymentAmount`; `full → total`. (`usePos.ts:691-698`)

---

## 13. Side Effects

> *(Backend side effects below are legacy code reference — not directly observable in browser UI.)*

| Operation          | Side effects                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Checkout           | Order, invoice, payment(s), entitlements, audit event, member entitlement recompute, payment-received push.                     |
| Order fully paid   | `onOrderWritten` → `ORDER_COMPLETED` push.                                                                                      |
| Cancel/void/refund | Fulfillment reversal (subs cancelled, sessions/facility entitlements reversed, inventory restock per policy), member recompute. |
| Inventory line     | Stock movement + cost/profit snapshot.                                                                                          |

---

## 14. Dependencies

**Upstream:** Plans/Session-plans/Fees catalog (`05`), Facility plans/assets (`19`), Products/Inventory (`11`/`12`), Members (`03`), Tenant GST config + `salesSettings.accessRequiresMembership` (`02`/`16`), permissions/tiers.

**Downstream:**

- **Subscriptions (`06`) / Member-sessions:** created here.
- **Invoices (`09`) / Payments (`08`):** created here.
- **Members (`03`):** entitlement recompute.
- **Reports (`15`):** revenue from orders/payments.
- **Notifications (`17`):** payment/order pushes.

---

## 15. Failure Conditions

| Scenario                                                  | Behavior                                 |
| --------------------------------------------------------- | ---------------------------------------- |
| Missing auth/perm                                         | `unauthenticated` / `permission-denied`. |
| Inactive/unavailable catalog item                         | Line resolution error.                   |
| Override without reason                                   | Validation error.                        |
| Discount > subtotal / overpayment                         | `validateSaleFinancials` throws.         |
| Session line without trainer (when `assignment` required) | Fulfillment throws.                      |
| Queue overlap (plan)                                      | HttpsError (see `06`).                   |
| Duplicate submit                                          | Idempotent replay (no duplicates).       |
| Cancel paid order                                         | Rejected (refund first).                 |
| Void invoice with payments                                | Rejected.                                |

---

## 16. Edge Cases

- **Mixed cart:** plan + session + fee + facility + product in one order; multiple facility/service lines allowed; each fulfilled independently; retry skips done lines.
- **Bill later:** order without invoice; statutory serial not allocated until invoiced.
- **Tenant-level invoice counter:** shared across branches (one serial sequence per FY token).
- **Backdated plan sale:** subscription created `expired` (see `06`).
- **Custom fee:** no catalog doc; priced from `pricingContext.unitPrice`.
- **Partial refund:** invoice → `partially_paid`/`refunded`; fulfillment reversal optional.

---

## 17. External Integrations

> *(Integrations below are legacy code reference — not directly observable in browser UI.)*

| Integration                      | Purpose                                        |
| -------------------------------- | ---------------------------------------------- |
| Firestore transactions           | Atomic counters, order/invoice/payment writes. |
| FCM                              | Payment-received / order-completed pushes.     |
| Browser print (`window.print()`) | Receipts/invoices (thermal/A4); no PDF SDK.    |
| WhatsApp share                   | Receipt sharing link.                          |
| GST engine                       | Statutory tax computation (internal).          |

> No external payment gateway (Razorpay/Stripe) is integrated; payments are manually recorded.

---

## 18. Known Functional Limitations

| Item | Status | Evidence |
| --- | --- | --- |
| Inactive default staff raw ID leak (`Services` tab) | **Live UI bug (`2026-12-30`)** | Selecting a service with inactive default staff leaks raw ID `tdyaTOiZ60cS3MZHwIHs` (also appears on invoice preview). |
| `Coupon code` rendered on Growth Plan | **Live UI quirk (`2026-12-30`)** | POS `New Sale` renders `Coupon code` textbox + `Apply` button on Growth Plan even though `/payments-workspace/coupons` is gated to the Max plan. |
| Price override + reason in POS cart | **Not visible in live UI (`2026-12-30`)** | Cart exposes `Remove item`, `Edit starts date`, `Edit ends date` only (backend rule BR-2 retained as legacy code reference). |
| `cheque` / `other` & invoice mode toggle in POS | **Not visible in live UI (`2026-12-30`)** | Quick picker shows `UPI`, `Cash`, `Card`, `Bank Transfer` only; no invoice mode toggle visible. |
| Legacy `/orders` route | **Redirects (`2026-12-30`)** | Redirects to `/sales/orders` inside unified `Sales` workspace. |
| Standalone Cancel / Void buttons | **Replaced in live UI (`2026-12-30`)** | Order Summary Drawer `More actions` shows `Edit notes` and `Correct sale`. |
| Online payment gateway | **Not implemented** | `/settings/payment-gateways` returns 404; Razorpay plugin is `Coming soon` at `/plugins/razorpay-payments`. |
| Line-level discount | **Not implemented *(legacy code reference)*** | `lineDiscount` always 0; discount is order-level. |
| PDF generation | **Not implemented *(legacy code reference)*** | Print via `window.print()` only. |
| `recordSalePayment` creating entities | **No *(legacy code reference)*** | Only records follow-up payments; `completeSale` creates entities. |
| Facility booking concurrency | **Booking path *(legacy code reference)*** | Facility sales use plan-first `facility-bookings`; unit assignment availability is validated when a unit is selected. |
| Fulfillment strategy registry | **Refactor only *(legacy code reference)*** | Registry dispatches by sellable category; financial layer unchanged. |
| Facility `membershipRequirement` POS guard | **Partial *(legacy code reference)*** | Server enforces at checkout; client pre-check for session lines only. |
| `adjustment` line kind | **Not implemented *(legacy code reference)*** | Not in POS or fulfillment. |
| Offers at POS | **Not wired *(legacy code reference)*** | Pricing uses catalog prices only (see `05`). |

---

## 19. Traceability

> *(Source file paths below are legacy code reference — not directly observable in browser UI.)*

| Behavior                      | Implementation                                                                                                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POS UI / cart                 | `src/features/sales/components/{NewPosDialog,PosCheckoutPanel,PosSubscriptionTab,PosSessionTab,PosFeeTab,PosFacilitiesTab,PosProductsTab}.tsx`, `hooks/usePos.ts`, `types.ts`, `pos/posItemDefinitions.ts` |
| POS tag filter                | `src/components/PosTagFilter.tsx`, `src/lib/catalogTags.ts`                                                                                                                                                |
| Idempotency key               | `src/features/sales/utils/posCheckoutIdempotency.ts`                                                                                                                                                       |
| GST estimate (client)         | `src/features/sales/utils/gstEstimate.ts`                                                                                                                                                                  |
| Order schema                  | `src/features/orders/model/schema.ts`, `src/configs/domainStatuses.ts`                                                                                                                                     |
| Checkout handler              | `functions/src/sales/handler.ts`                                                                                                                                                                           |
| Line resolution               | `functions/src/sales/lineResolver.ts` (incl. `catalogRef.type: 'facility-plan'`)                                                                                                                           |
| Facility plan fulfillment     | `functions/src/facilities/sales/facilityBookingStrategy.ts`                                                                                                                                                |
| Sale line policy              | `functions/src/sales/memberEntitlementGuard.ts`                                                                                                                                                            |
| Fulfillment                   | `functions/src/sales/fulfillment.ts`                                                                                                                                                                       |
| Fulfillment strategy registry | `functions/src/sales/{fulfillmentStrategyRegistry.ts,fulfillmentStrategies.ts}`                                                                                                                            |
| GST orchestration             | `functions/src/sales/{saleGstOrchestrator.ts,gstTax.ts}`                                                                                                                                                   |
| Financial validation          | `functions/src/sales/validateSaleFinancials.ts`                                                                                                                                                            |
| Repository / IDs / counters   | `functions/src/sales/{repository.ts,helpers.ts,saleSerials.ts}`                                                                                                                                            |
| Reversals                     | `functions/src/sales/{fulfillmentReversal.ts,voidCancelHandlers.ts,refundPaymentHandler.ts}`                                                                                                               |
| Order notifications           | `functions/src/triggers/paymentTriggers.ts`                                                                                                                                                                |
| Order UI                      | `src/features/orders/components/{OrdersPage,OrderDetailContent,OrderDetailCancelVoidActions}.tsx`                                                                                                          |
| Rules                         | `firestore.rules` (orders 1078-1092, invoices 1094-1109, payments 490-503)                                                                                                                                 |
