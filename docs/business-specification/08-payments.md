# 08 — Payments

> **Live UI Audit:** Audited `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). All backend/Firestore/Cloud Function/cron/schema details retained from prior source documentation are explicitly labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Records money received against orders/invoices, tracks payment status, allocates amounts, and handles refunds. In the live UI, this is organized under the **Payments Workspace** (`/payments-workspace/...`) with 3 view radios: **`Payments`**, **`Coupons`** (plan-gated to Max plan), and **`Refunds`**. All payment writes are **server-only** *(legacy code reference — not directly observable in browser UI)*.

### Scope

- Live Payments Workspace views: `Payments` (`/payments-workspace/payments`; legacy `/payments` redirects here), `Coupons` (`/payments-workspace/coupons`), and `Refunds` (`/payments-workspace/refunds`).
- Payment doc creation at checkout (`completeSale`) and follow-up (`recordSalePayment`) *(legacy code reference — not directly observable in browser UI)*.
- Allocation to orders/invoice; balance/status derivation *(legacy code reference — not directly observable in browser UI)*.
- Refunds (`New refund` member-picker wizard live; `refundPayment` callable *(legacy code reference — not directly observable in browser UI)*).
- Payment history UI & Payment details drawer; overdue notifications *(legacy code reference — not directly observable in browser UI)*.

### Business Objectives

- Accurate cash/receivables tracking.
- Idempotent, auditable payment capture.
- Manual multi-method recording (no gateway).

### Responsibilities

- Persist payment/refund docs.
- Update invoice/order balances and statuses.
- Notify on payment received and overdue.

---

## 2. Business Concepts

> *(Collection paths, wire enums, and idempotency keys below are legacy code reference — not directly observable in browser UI.)*

| Concept | Definition |
| --- | --- |
| **Payment** | `.../payments/{id}` *(legacy code reference)*: money received; `amount`, `paymentMethod`, `status`, links, `orderAllocations[]`. Live ID example: `#PAY1798615247660000`. |
| **Refund** | Live dedicated view at `/payments-workspace/refunds`. *(Legacy code reference)*: Negative-effect doc in same collection (`kind: 'refund'`, id `REF…`) referencing original payment. |
| **Coupon** | Live new module at `/payments-workspace/coupons`, gated to the **Max** plan (`Not on your plan` badge on Growth Plan). |
| **Allocation** | `orderAllocations: [{ orderId, amount }]` — how a payment maps to orders *(legacy code reference)*. |
| **Payment status** | *(Legacy code reference)*: `processing`, `completed`, `failed` (legacy `paid`→`completed`, `pending`→`processing`). |
| **Payment method** | Live `/payments-workspace/payments` filter pills: `All`, `Cash`, `UPI`, `Others`. Live POS picker: `UPI` (default per `/sales-access`), `Cash`, `Card`, `Bank Transfer`. *(Legacy code reference)*: `cash`, `upi`, `card`, `bank_transfer`, `cheque`, `other` (free-form string in schema). |
| **Idempotency** | `paymentId` derived from idempotency key; duplicate → no new write *(legacy code reference)*. |

---

## 3. Actors

| Actor | Responsibilities / Permissions |
| --- | --- |
| **Admin / Staff (`payments:create` — legacy code reference)** | Live `Admin` role views payments, refunds, and opens `Correct sale` / `New refund`. *(Legacy code reference — not directly observable in browser UI)*: `payments:create` and refund permission gating. |
| **Linked member** | Read own payments *(legacy code reference — not directly observable in browser UI)*. |
| **Cloud Functions** | Own all payment writes *(legacy code reference — not directly observable in browser UI)*. |
| **Cron (`checkPendingPayments`)** | Overdue alerts *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin** | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point | Type | Trigger / Live Observation |
| --- | --- | --- |
| `/payments-workspace/payments` *(legacy `/payments` redirects here)* | Live Route | View radio 1 of 3 (`Payments`). Filters: `All 33`, `Cash 6`, `UPI 25`, `Others 2`; Period: `Today`, `This month`, `All time`; CTA: `Export CSV`. |
| `/payments-workspace/coupons` | Live Route | View radio 2 of 3 (`Coupons`). **NEW module, plan-gated on Growth Plan** (`Not on your plan` badge → `"This feature requires the Max plan"` + `View Plans` button). |
| `/payments-workspace/refunds` | Live Route | View radio 3 of 3 (`Refunds`). **NEW dedicated view!** Heading `Refunds` / `Refund history`; CTA: `New refund` (member-picker wizard: `"Choose a member to see what they bought."`). |
| Payment details drawer (`#PAY1798615247660000`) | Live UI | Opened via `View payment details`. Includes `More actions` → `Correct sale` (`"Refund, cancel, return or fix a payment"`), `Transaction details`, `Linked order`, `Paid by`, WhatsApp link, footer `Linked order` & `View invoice`. |
| `/plugins/razorpay-payments` | Live Route | Razorpay plugin listed as `Coming soon`. *(Legacy `/settings/payment-gateways` returns raw React Router **404 Not Found**.)* |
| `/sales-access` | Live Route | Configures default POS payment method (observed: `UPI`). |
| `/payments/:id` | Legacy Route | *(Legacy code reference — not directly observable in browser UI)* Detail route referenced by prior docs. |
| `completeSale` | Cloud Function | Initial payment(s) at checkout *(legacy code reference — not directly observable in browser UI)*. |
| `recordSalePayment` | Cloud Function | Follow-up payment on existing order/invoice *(legacy code reference — not directly observable in browser UI)*. |
| `refundPayment` | Cloud Function | Refund *(legacy code reference — not directly observable in browser UI)*. |
| `MakePaymentsDialog` | Legacy UI | *(Legacy code reference — not directly observable in browser UI)* Collect balance → `recordSalePayment`. |
| `checkPendingPayments` | Cron (daily) | Overdue alerts *(legacy code reference — not directly observable in browser UI)*. |
| `sendPaymentReceivedNotification` | Inline | Payment-received push *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Payments Workspace views (live UI `2026-12-30`)

1. **`Payments` (`/payments-workspace/payments`):** Legacy `/payments` redirects here. Filter pills: `All 33`, `Cash 6`, `UPI 25`, `Others 2`. Period filter: `Today`, `This month`, `All time`. CTA: `Export CSV`. Columns: `CUSTOMER`, `AMOUNT`, `DATE`, `STATUS`, `ORDER` (`ORD...`/`INV...`), `METHOD`, `ACTIONS` (`View invoice`, `View payment details`).
2. **`Coupons` (`/payments-workspace/coupons`):** New module, **plan-gated on Growth Plan** (`Not on your plan` badge → `"This feature requires the Max plan"` + `View Plans` button). *(Live quirk: POS `New Sale` still renders `Coupon code` textbox + `Apply` button on Growth Plan.)*
3. **`Refunds` (`/payments-workspace/refunds`):** New dedicated view (`Refunds` / `Refund history`). CTA: `New refund` (member-picker wizard: `"Choose a member to see what they bought."`). Columns: `Date`, `Member`, `What`, `Refunded`, `Reason` (observed: `Customer request`, `Staff mistake`, `Wrong payment method`), `By`. Shows latest 100 refunds; row click opens note & order.
4. **Payment details drawer (`#PAY1798615247660000`):** `More actions` → `Correct sale` (`"Refund, cancel, return or fix a payment"`), `Transaction details`, `Linked order`, `Paid by`, WhatsApp link, footer `Linked order` & `View invoice`.

### 5.2 Record payment at checkout *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Capture money during sale.
- **Description:** `completeSale` creates payment doc(s) with `invoiceId`, updates invoice/order balances.
- **Preconditions:** `payments:create`; amount > 0; status `completed`.
- **Postconditions:** Payment persisted; balances/statuses updated; push sent.

### 5.3 Follow-up payment *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Collect remaining balance later.
- **Description:** `recordSalePayment` adds a payment to an existing order/invoice (no new entities).
- **Preconditions:** Order exists with `memberId`; balance due; not voided/refunded.
- **Postconditions:** Invoice/order balances and status advanced; entitlement payment-status backfilled to `paid` when fully paid.

### 5.4 Refund

- **Live UI:** Managed via `/payments-workspace/refunds` (`New refund` member-picker wizard) and Payment details / Order Summary `More actions` → `Correct sale`.
- **Purpose:** Return money.
- **Description:** *(Legacy code reference — not directly observable in browser UI)* Creates `REF…` doc, reduces invoice `amountPaid`/`amountDue`, may flip invoice to `refunded`/`partially_paid`; optional fulfillment reversal.
- **Preconditions:** Original payment exists; refundable amount.
- **Postconditions:** Refund recorded; balances adjusted.

### 5.5 Overdue notifications *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Chase receivables.
- **Description:** Daily cron sends `PAYMENT_OVERDUE` to members and `ADMIN_PENDING_PAYMENTS_SUMMARY` to staff for partially-paid orders past due.

---

## 6. Business Workflows

> *(Backend transaction workflows below are legacy code reference — not directly observable in browser UI.)*

### 6.1 Checkout payment (primary)

1. `completeSale` builds payment(s) for the paid amount.
2. Transaction writes payment + invoice balances + order `paymentStatus` + audit.
3. Payment-received push to member.

### 6.2 Follow-up (alternate)

1. Staff opens `MakePaymentsDialog`, enters amount/method, idempotency key.
2. `recordSalePayment` transaction: payment doc → order projection → invoice balances → audit.
3. If order now fully paid → entitlement `paymentStatus: 'paid'` backfill; push.

### 6.3 Refund (exceptional)

1. `refundPayment` validates refundable amount.
2. Transaction: refund doc + invoice/order balance reduction; optional fulfillment reversal (subs cancelled, etc.).

### 6.4 State Diagram — Order/Invoice payment status (driven by payments)

```
unpaid --partial payment--> partially_paid --remaining payment--> paid
paid --refundPayment--> refunded (or partially_paid)
unpaid (amountPaid==0) --voidInvoice--> voided
```

---

## 7. Business Rules

> *(Source-file rules below are legacy code reference — not directly observable in browser UI.)*

| #     | Rule                                                                                         | Source                                                      |
| ----- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| BR-1  | Clients cannot write payments; server-only.                                                  | `firestore.rules` 490-503                                   |
| BR-2  | Recorded payment status must be `completed`.                                                 | `recordSalePaymentHandler.ts:116-118`                       |
| BR-3  | Default method `cash` if omitted.                                                            | `recordSalePaymentHandler.ts:121-124`                       |
| BR-4  | Amount > 0; no overpayment beyond balance due.                                               | `computeRecordSalePaymentTransaction.ts:226-237`            |
| BR-5  | Allocation capped at `min(amount, maxOrderAllocation, invoiceAmountDue)`.                    | transaction:243                                             |
| BR-6  | Idempotent: duplicate `paymentId` → `created: false`, no write.                              | `repository.ts:1009-1010`                                   |
| BR-7  | Status derivation: invoice `issued→partially_paid→paid`; order `unpaid→partially_paid→paid`. | `helpers.ts:121-142`                                        |
| BR-8  | Voided/refunded invoice rejects new payments.                                                | transaction:218-238                                         |
| BR-9  | Refund only up to refundable amount; refund doc `kind: 'refund'`.                            | `refundPaymentHandler.ts`                                   |
| BR-10 | Payment-received push on every new payment.                                                  | `recordSalePaymentHandler.ts:174-180`, `handler.ts:790-799` |
| BR-11 | Payment doc carries `invoiceId` (or `orderId`) + `orderAllocations[]`.                       | `recordSalePaymentHandler.ts:126-145`                       |

---

## 8. Validation Rules

> *(Schema, server checks, and Firestore rules below are legacy code reference — not directly observable in browser UI.)*

### Client

- `PaymentSchema`: `memberId` (req), `amount` (number, req), `orderId`/`paymentMethod`/`status` optional; `.passthrough()`.
- UI enforces positive amount, method selection.

### Server

- Auth + `payments:create`.
- Order existence + `memberId`.
- Amount/overpayment/void checks; allocation cap.
- Refund amount within refundable.

### Firestore Rules

| Resource            | Read                                                                         | Write                           |
| ------------------- | ---------------------------------------------------------------------------- | ------------------------------- |
| payments (~490-503) | superAdmin / staff `payments:read` / linked member / app-user branch context | `create, update, delete: false` |

---

## 9. Permission Matrix

> *(Permission matrix reflects legacy code reference — not directly observable in browser UI; only `Admin` role was audited live.)*

| Operation                  | Staff                | Member | Server | Super Admin      |
| -------------------------- | -------------------- | ------ | ------ | ---------------- |
| Read payment               | ✅ `payments:read`   | ✅ own | ✅     | ✅               |
| Record payment             | ✅ `payments:create` | ❌     | ✅     | ✅               |
| Refund                     | ✅ refund perm       | ❌     | ✅     | ✅               |
| Write payment doc directly | ❌                   | ❌     | ✅     | ❌ (rules block) |

---

## 10. State Model

> *(State values below are legacy code reference — not directly observable in browser UI.)*

Payment `status`: `processing → completed → failed` (recorded payments are written as `completed`). Refund docs are `completed` of `kind: 'refund'`.

Downstream order/invoice payment statuses are derived from cumulative allocations (see `07`/`09`).

---

## 11. Data Model

> *(Schema, ID formats, relationships, and audit details below are legacy code reference — not directly observable in browser UI. Live payment ID format verified: `#PAY1798615247660000`.)*

### `.../payments/{id}`

Schema: `memberId` (req), `amount` (req), `orderId?`, `paymentMethod?`, `paymentDate?`, `status?`, timestamps; `.passthrough()`.
Server-written (passthrough): `tenantId`, `branchId`, `invoiceId`, `orderAllocations[]`, `referenceId`, `notes`, `createdBy`, plus refund fields (`kind`, `paymentKind`, `originalPaymentId`, `reasonCode`, `reasonNote`, `restockPolicy`).

### ID formats

- Payment: `PAY` + 13-digit ms (from idempotency key) + 3-digit index.
- Refund: `REF{ms}000`.

### Relationships

- `memberId` → member; `orderId`/`orderAllocations` → orders; `invoiceId` → invoice.
- `subscriptionId` is **not** stored on payment; subscription updated via order backfill.

### Audit

- `auditEvents/{id}` `payment.recorded` per payment (in transaction).

---

## 12. Business Calculations

> *(Formulas below are legacy code reference — not directly observable in browser UI.)*

### 12.1 Order allocation

`allocated = min(paymentAmount, maxOrderAllocation, invoiceAmountDue)`. (`computeRecordSalePaymentTransaction.ts:243`)

### 12.2 Invoice balance

`amountDue = max(0, totalAmount - amountPaid)`; status from paid vs total. (`helpers.ts`)

### 12.3 Refund balance

Reduces `amountPaid`/`amountDue`; invoice → `refunded` (full) or `partially_paid`. (`refundPaymentTransaction.ts`)

---

## 13. Side Effects

> *(Backend side effects below are legacy code reference — not directly observable in browser UI.)*

| Operation        | Side effects                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------- |
| New payment      | Invoice/order balance + status update; audit event; payment-received push.               |
| Order fully paid | Entitlement `paymentStatus: 'paid'` backfill; `ORDER_COMPLETED` push (`onOrderWritten`). |
| Refund           | Invoice/order balance reduction; optional fulfillment reversal + member recompute.       |
| Cron overdue     | Member + admin overdue pushes.                                                           |

---

## 14. Dependencies

**Upstream:** Sales/Orders (`07`, creates payments), Invoices (`09`, balances), Members (`03`).

**Downstream:**

- **Invoices (`09`):** balance/status updates.
- **Subscriptions/Member-sessions (`06`):** payment-status backfill; refund reversal.
- **Reports (`15`):** revenue (`revenueService`, `financialSelectors`).
- **Notifications (`17`):** received/overdue pushes.

---

## 15. Failure Conditions

| Scenario                           | Behavior                                 |
| ---------------------------------- | ---------------------------------------- |
| Missing auth/perm                  | `unauthenticated` / `permission-denied`. |
| Order missing / no `memberId`      | `failed-precondition`.                   |
| Amount ≤ 0                         | `invalid-argument`.                      |
| Overpayment                        | `invalid-argument`.                      |
| No balance due                     | `failed-precondition`.                   |
| Payment on voided/refunded invoice | `failed-precondition`.                   |
| Duplicate idempotency key          | Idempotent no-op.                        |
| Refund exceeds refundable          | Error.                                   |

---

## 16. Edge Cases

- **Legacy (no-invoice) order:** balance tracked on order `paymentIds`; separate validation path.
- **Partial payments:** multiple payment docs allocate to same order/invoice until paid.
- **Cheque/other methods:** recorded but no clearing workflow.
- **Refund without fulfillment reversal:** `markFulfillmentRefunded === false` keeps entitlements.
- **Legacy `onPaymentWritten` trigger removed** (v1.7.0) — projection now inline/`onOrderWritten`.

---

## 17. External Integrations

> *(Integrations below are legacy code reference — not directly observable in browser UI.)*

| Integration            | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| FCM                    | Payment-received, overdue, order-completed pushes. |
| Cloud Scheduler        | Daily overdue check.                               |
| Firestore transactions | Atomic payment+invoice+order+audit writes.         |

> **Live UI verification (`2026-12-30`):** No Razorpay/Stripe/UPI gateway integration is active. Legacy `/settings/payment-gateways` returns raw React Router **404 Not Found**. Razorpay plugin lives as `Coming soon` under `/plugins/razorpay-payments`. Default POS payment method is configured in `/sales-access`.

---

## 18. Known Functional Limitations

| Item | Status | Evidence |
| --- | --- | --- |
| Legacy `/payments` route | **Redirects (`2026-12-30`)** | Redirects to `/payments-workspace/payments`. |
| `Coupons` plan gating vs POS input | **Live UI quirk (`2026-12-30`)** | `/payments-workspace/coupons` shows `Not on your plan` (`"This feature requires the Max plan"`), yet POS `New Sale` still renders `Coupon code` input on Growth Plan. |
| Legacy `/settings/payment-gateways` | **404 Not Found (`2026-12-30`)** | Returns raw React Router 404; Razorpay plugin is `Coming soon` at `/plugins/razorpay-payments`. |
| Online payment gateway | **Not implemented** | No live gateway SDK/webhooks; Razorpay listed as `Coming soon`. |
| Refunds history cap | **Latest 100 (`2026-12-30`)** | `/payments-workspace/refunds` displays the latest 100 refunds. |
| `invoiceId`/`subscriptionId` in strict schema | **Not in Zod object *(legacy code reference)*** | Persisted via `.passthrough()` only. |
| Cheque clearing lifecycle | **Not modeled *(legacy code reference)*** | Method recorded, no clearing states. |
| Standalone payment creation by client | **Blocked *(legacy code reference)*** | Rules `create/update/delete: false`. |

---

## 19. Traceability

> *(Source file paths below are legacy code reference — not directly observable in browser UI.)*

| Behavior             | Implementation                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Schema               | `src/features/payments/model/schema.ts`, `src/configs/domainStatuses.ts`                                          |
| Service              | `src/features/payments/paymentsService.ts`                                                                        |
| Record payment       | `functions/src/sales/{recordSalePayment.ts,recordSalePaymentHandler.ts}`                                          |
| Transaction logic    | `functions/src/sales/computeRecordSalePaymentTransaction.ts`, `repository.ts:951-1023`                            |
| Checkout payments    | `functions/src/sales/handler.ts:725-799`                                                                          |
| Refund               | `functions/src/sales/{refundPaymentHandler.ts,refundPaymentTransaction.ts}`                                       |
| Received push        | `functions/src/sales/paymentReceivedNotification.ts`                                                              |
| Order-completed push | `functions/src/triggers/paymentTriggers.ts`                                                                       |
| Overdue cron         | `functions/src/checkPendingPayments.ts`                                                                           |
| UI                   | `src/features/payments/components/{PaymentsPage,PaymentDetailContent,PaymentsList}.tsx`, `MakePaymentsDialog.tsx` |
| Rules                | `firestore.rules` 490-503                                                                                         |
