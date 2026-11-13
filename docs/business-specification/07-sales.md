# 07 — Sales & Orders (POS)

## 1. Module Overview

### Purpose

The Sales module is the **point-of-sale (POS) checkout engine**. It turns a cart of catalog items (plans, session-plans, fees, facility plans, products) into an **order**, an **invoice**, **payment(s)**, and the resulting **entitlements** (subscriptions, member-sessions, facility bookings, inventory movements) — atomically and idempotently.

### Scope

- POS UI/cart (`src/features/sales/`).
- Initial checkout via `completeSale` Cloud Function.
- Follow-up payments via `recordSalePayment` (see `08`).
- Line resolution, pricing, GST, fulfillment.
- Order lifecycle: cancel, void, refund.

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

| Concept                 | Definition                                                                                                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Order**               | `.../orders/{id}`: record of a sale — line snapshots, totals, status, payment status, links.                                                                                                       |
| **Line (kind)**         | `subscriptionPlan` \| `sessionPlan` \| `fee` \| `facilityBooking` \| `product`. Wire kind `fee` is labeled **Charge** in POS UI.                                                                   |
| **Sellable category**   | POS grouping label mapped from wire kind: `subscriptionPlan` → Membership, `sessionPlan` → Service, `fee` → Charge, `facilityBooking` → Facility, `product` → Product (`POS_ITEM_CATEGORY_LABEL`). |
| **Facility catalogRef** | `facility-plan` only; POS facility sales fulfill to `facility-bookings`.                                                                                                                           |
| **Line snapshot**       | Server-resolved priced line stored on the order (`OrderLineSnapshot`).                                                                                                                             |
| **Invoice**             | Aggregated billing doc across one or more orders (see `09`).                                                                                                                                       |
| **Payment**             | Money received, allocated to order(s)/invoice (see `08`).                                                                                                                                          |
| **Fulfillment**         | Creation of entitlements per line.                                                                                                                                                                 |
| **Idempotency key**     | `pos_{memberId}_{ms}`; dedupes checkout + payments server-side.                                                                                                                                    |
| **Payment mode**        | `full` \| `partial` \| `unpaid`.                                                                                                                                                                   |
| **Invoice mode**        | `create_new_invoice` \| `attach_to_existing_invoice` \| `bill_later`.                                                                                                                              |

---

## 3. Actors

| Actor                                    | Responsibilities / Permissions                    |
| ---------------------------------------- | ------------------------------------------------- |
| **Staff with `sales`/`payments:create`** | Run POS checkout, record payments.                |
| **Staff with cancel/refund perms**       | Cancel orders, void invoices, refund payments.    |
| **Member**                               | Read own orders (read-only).                      |
| **Cloud Functions**                      | Own all order/invoice/payment/fulfillment writes. |
| **Super Admin**                          | Full access.                                      |

---

## 4. Entry Points

| Entry point                                     | Type            | Trigger                                                                                                                                                                                       |
| ----------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NewPosDialog` (opened with `memberId`)         | UI              | Start checkout from member UI; catalog tabs: Memberships, Services, Charges, Facilities, Products (`PosSubscriptionTab`, `PosSessionTab`, `PosFeeTab`, `PosFacilitiesTab`, `PosProductsTab`). |
| `completeSale`                                  | Cloud Function  | Create order+invoice+payments+fulfillment.                                                                                                                                                    |
| `recordSalePayment`                             | Cloud Function  | Follow-up payment on existing order/invoice (`08`).                                                                                                                                           |
| `cancelOrder` / `voidInvoice` / `refundPayment` | Cloud Functions | Reversals.                                                                                                                                                                                    |
| `/orders`, `/orders/:id`                        | Routes          | Order list/detail, cancel/void/refund UI.                                                                                                                                                     |
| `onOrderWritten` (`paymentTriggers`)            | Trigger         | Order-completed notification.                                                                                                                                                                 |

---

## 5. Features

### 5.1 POS checkout

- **Purpose:** Sell one or more catalog items to a member.
- **Description:** Cart with mixed line kinds; optional tag chips per catalog tab filter display only; cart line category labels from `POS_ITEM_CATEGORY_LABEL`; discount; payment mode/method; submit to `completeSale`.
- **Preconditions:** Member selected (prop); `payments:create`; lines valid/active; tier-gated modules allowed.
- **Postconditions:** Order `completed`, invoice (unless `bill_later`), payment(s), entitlements created; receipt available.

### 5.2 Line resolution & pricing

- **Purpose:** Authoritative server pricing.
- **Description:** Each line resolved from catalog; active/availability checks; optional override unit price (requires reason).
- **Postconditions:** Priced `OrderLineSnapshot` with `lineTotal`.

### 5.3 GST tax invoicing

- **Purpose:** Statutory tax compliance.
- **Description:** When tenant has valid GSTIN + `taxInvoicingEnabled`, compute CGST/SGST or IGST + cess per line; persist `taxTotals`.

### 5.4 Cancel / Void / Refund

- **Purpose:** Reverse a sale.
- **Description:** Cancel unpaid order; void zero-paid invoice; refund payment (full/partial) with optional fulfillment reversal.

### 5.5 Receipts

- **Purpose:** Provide invoice output.
- **Description:** Thermal (80mm), A4, on-screen preview, WhatsApp share via `window.print()` (no PDF library).

---

## 6. Business Workflows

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

### Client

- Cart non-empty; discount/payment amounts numeric; payment amount from mode; per-line validation (trainer, membership for sessions, facility dates/units).
- GST estimate mirrored for UI only.

### Server (`completeSale`)

- Auth + staff `payments:create`.
- Per-line catalog existence/active checks (`lineResolver`).
- `assertSaleLinePolicy` (tier module gates + member eligibility).
- `validateSaleFinancials` (discount ≤ subtotal; payments ≤ payable).

### Firestore Rules

- Orders: read by perm/branch; `create, delete: false`; update only `notes`+`updatedAt` (`isClientSafeOrderNotesUpdate`).
- Invoices/payments: read-only; all writes `false`.

---

## 9. Permission Matrix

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

### Order lifecycle (`status`)

`draft → processing → completed`; `failed`; `cancelled`.

### Order `paymentStatus`

`uninvoiced → unpaid → partially_paid → paid`; `refunded`; `voided`.

### Processing stages (server)

`initialized → order_saved → invoice_upserted → payments_recorded → fulfillment_done → completed`.

---

## 11. Data Model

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

| Item                                       | Status              | Evidence                                                                                                              |
| ------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Online payment gateway                     | **Not implemented** | Only a settings feature flag/placeholder.                                                                             |
| Line-level discount                        | **Not implemented** | `lineDiscount` always 0; discount is order-level.                                                                     |
| PDF generation                             | **Not implemented** | Print via `window.print()` only.                                                                                      |
| `recordSalePayment` creating entities      | **No**              | Only records follow-up payments; `completeSale` creates entities.                                                     |
| Facility booking concurrency               | **Booking path**    | Facility sales use plan-first `facility-bookings`; unit assignment availability is validated when a unit is selected. |
| Fulfillment strategy registry              | **Refactor only**   | Registry dispatches by sellable category; financial layer unchanged.                                                  |
| Facility `membershipRequirement` POS guard | **Partial**         | Server enforces at checkout; client pre-check for session lines only.                                                 |
| `adjustment` line kind                     | **Not implemented** | Not in POS or fulfillment.                                                                                            |
| Offers at POS                              | **Not wired**       | Pricing uses catalog prices only (see `05`).                                                                          |

---

## 19. Traceability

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
