# 08 — Payments

## 1. Module Overview

### Purpose

Records money received against orders/invoices, tracks payment status, allocates amounts, and handles refunds. All payment writes are **server-only**.

### Scope

- Payment doc creation at checkout (`completeSale`) and follow-up (`recordSalePayment`).
- Allocation to orders/invoice; balance/status derivation.
- Refunds (`refundPayment`).
- Payment history UI; overdue notifications.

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

| Concept            | Definition                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| **Payment**        | `.../payments/{id}`: money received; `amount`, `paymentMethod`, `status`, links, `orderAllocations[]`. |
| **Refund**         | Negative-effect doc in same collection (`kind: 'refund'`, id `REF…`) referencing original payment.     |
| **Allocation**     | `orderAllocations: [{ orderId, amount }]` — how a payment maps to orders.                              |
| **Payment status** | `processing` \| `completed` \| `failed` (legacy `paid`→`completed`, `pending`→`processing`).           |
| **Payment method** | `cash` \| `upi` \| `card` \| `bank_transfer` \| `cheque` \| `other` (free-form string in schema).      |
| **Idempotency**    | `paymentId` derived from idempotency key; duplicate → no new write.                                    |

---

## 3. Actors

| Actor                             | Responsibilities / Permissions     |
| --------------------------------- | ---------------------------------- |
| **Staff with `payments:create`**  | Record payments at/after checkout. |
| **Staff with refund perm**        | Issue refunds.                     |
| **Linked member**                 | Read own payments.                 |
| **Cloud Functions**               | Own all payment writes.            |
| **Cron (`checkPendingPayments`)** | Overdue notifications.             |
| **Super Admin**                   | Full access.                       |

---

## 4. Entry Points

| Entry point                       | Type           | Trigger                                      |
| --------------------------------- | -------------- | -------------------------------------------- |
| `completeSale`                    | Cloud Function | Initial payment(s) at checkout.              |
| `recordSalePayment`               | Cloud Function | Follow-up payment on existing order/invoice. |
| `refundPayment`                   | Cloud Function | Refund.                                      |
| `/payments`, `/payments/:id`      | Routes         | List/detail.                                 |
| `MakePaymentsDialog`              | UI             | Collect balance → `recordSalePayment`.       |
| `checkPendingPayments`            | Cron (daily)   | Overdue alerts.                              |
| `sendPaymentReceivedNotification` | Inline         | Payment-received push.                       |

---

## 5. Features

### 5.1 Record payment at checkout

- **Purpose:** Capture money during sale.
- **Description:** `completeSale` creates payment doc(s) with `invoiceId`, updates invoice/order balances.
- **Preconditions:** `payments:create`; amount > 0; status `completed`.
- **Postconditions:** Payment persisted; balances/statuses updated; push sent.

### 5.2 Follow-up payment

- **Purpose:** Collect remaining balance later.
- **Description:** `recordSalePayment` adds a payment to an existing order/invoice (no new entities).
- **Preconditions:** Order exists with `memberId`; balance due; not voided/refunded.
- **Postconditions:** Invoice/order balances and status advanced; entitlement payment-status backfilled to `paid` when fully paid.

### 5.3 Refund

- **Purpose:** Return money.
- **Description:** Creates `REF…` doc, reduces invoice `amountPaid`/`amountDue`, may flip invoice to `refunded`/`partially_paid`; optional fulfillment reversal.
- **Preconditions:** Original payment exists; refundable amount.
- **Postconditions:** Refund recorded; balances adjusted.

### 5.4 Overdue notifications

- **Purpose:** Chase receivables.
- **Description:** Daily cron sends `PAYMENT_OVERDUE` to members and `ADMIN_PENDING_PAYMENTS_SUMMARY` to staff for partially-paid orders past due.

---

## 6. Business Workflows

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

| Operation                  | Staff                | Member | Server | Super Admin      |
| -------------------------- | -------------------- | ------ | ------ | ---------------- |
| Read payment               | ✅ `payments:read`   | ✅ own | ✅     | ✅               |
| Record payment             | ✅ `payments:create` | ❌     | ✅     | ✅               |
| Refund                     | ✅ refund perm       | ❌     | ✅     | ✅               |
| Write payment doc directly | ❌                   | ❌     | ✅     | ❌ (rules block) |

---

## 10. State Model

Payment `status`: `processing → completed → failed` (recorded payments are written as `completed`). Refund docs are `completed` of `kind: 'refund'`.

Downstream order/invoice payment statuses are derived from cumulative allocations (see `07`/`09`).

---

## 11. Data Model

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

### 12.1 Order allocation

`allocated = min(paymentAmount, maxOrderAllocation, invoiceAmountDue)`. (`computeRecordSalePaymentTransaction.ts:243`)

### 12.2 Invoice balance

`amountDue = max(0, totalAmount - amountPaid)`; status from paid vs total. (`helpers.ts`)

### 12.3 Refund balance

Reduces `amountPaid`/`amountDue`; invoice → `refunded` (full) or `partially_paid`. (`refundPaymentTransaction.ts`)

---

## 13. Side Effects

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

| Integration            | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| FCM                    | Payment-received, overdue, order-completed pushes. |
| Cloud Scheduler        | Daily overdue check.                               |
| Firestore transactions | Atomic payment+invoice+order+audit writes.         |

> No Razorpay/Stripe/UPI gateway integration. `/settings/payment-gateways` is a placeholder feature flag only.

---

## 18. Known Functional Limitations

| Item                                          | Status                | Evidence                                                        |
| --------------------------------------------- | --------------------- | --------------------------------------------------------------- |
| Online payment gateway                        | **Not implemented**   | `GymSettingsPaymentGateways` flag/placeholder; no SDK/webhooks. |
| `invoiceId`/`subscriptionId` in strict schema | **Not in Zod object** | Persisted via `.passthrough()` only.                            |
| Cheque clearing lifecycle                     | **Not modeled**       | Method recorded, no clearing states.                            |
| Standalone payment creation by client         | **Blocked**           | Rules `create/update/delete: false`.                            |

---

## 19. Traceability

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
