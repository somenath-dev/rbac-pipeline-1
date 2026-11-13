# 09 — Invoices

## 1. Module Overview

### Purpose

An **invoice** is the statutory billing document aggregating one or more orders for a payer, with GST tax breakdown, sequential numbering, and payment balances. Invoices are created and maintained **server-side only** during sales.

### Scope

- Invoice creation at `completeSale`.
- Statutory invoice numbering (Indian FY, tenant-scoped counter).
- GST tax totals and snapshots.
- Balance/status tracking via payments.
- Receipt rendering (thermal/A4/preview); no PDF library.

### Business Objectives

- GST-compliant invoice numbering (Rule 46: ≤16 chars).
- Accurate payable totals, tax breakdown, and balances.
- Single billing document per sale (or attach multiple orders).

### Responsibilities

- Allocate sequential invoice numbers per tenant FY.
- Persist totals, tax, payer snapshot, balances.
- Update balances/status as payments/refunds occur.

---

## 2. Business Concepts

| Concept             | Definition                                                                           |
| ------------------- | ------------------------------------------------------------------------------------ |
| **Invoice**         | `.../invoices/{id}`: billing doc with `orderIds[]`, totals, tax, balances, `status`. |
| **Invoice number**  | `INV + YY + 10-digit sequence` (15 chars).                                           |
| **FY token (YY)**   | Indian financial year, last 2 digits; Apr–Mar boundary (`Asia/Kolkata`).             |
| **Tax invoice**     | GST invoice when tenant has valid GSTIN + `taxInvoicingEnabled`.                     |
| **Payer**           | Customer snapshot (`{ type, payerId, snapshot }`).                                   |
| **Status**          | `draft` \| `issued` \| `partially_paid` \| `paid` \| `voided` \| `refunded`.         |
| **Place of supply** | State code determining intra/inter-state GST.                                        |

---

## 3. Actors

| Actor                                                               | Responsibilities / Permissions |
| ------------------------------------------------------------------- | ------------------------------ |
| **Staff with `invoices:read`** (or `orders:read` + `payments:read`) | View invoices.                 |
| **Cloud Functions**                                                 | Create/update all invoices.    |
| **Super Admin**                                                     | Full access.                   |
| **Member**                                                          | Indirect (receipt share).      |

---

## 4. Entry Points

| Entry point                                           | Type            | Trigger                                |
| ----------------------------------------------------- | --------------- | -------------------------------------- |
| `completeSale`                                        | Cloud Function  | Create/update invoice during checkout. |
| `recordSalePayment` / `refundPayment` / `voidInvoice` | Cloud Functions | Balance/status changes.                |
| Order detail invoice dialog                           | UI              | Preview/print/WhatsApp.                |
| `InvoicePreview`                                      | UI              | On-screen invoice.                     |
| `MakePaymentsDialog`, `PaymentsPage`, `OrdersPage`    | UI              | Show invoice number/status.            |

> There is **no `/invoices` route**; invoices are accessed in order/payment context.

---

## 5. Features

### 5.1 Invoice creation at sale

- **Purpose:** Produce the billing document.
- **Description:** `completeSale` builds invoice with `orderIds`, totals, GST fields, payer snapshot; `persistInvoiceWithStatutoryRules` allocates the serial unless draft/`bill_later`.
- **Preconditions:** Order(s) resolved; invoice mode ≠ `bill_later` for persistence.
- **Postconditions:** Invoice persisted with statutory number (if issued).

### 5.2 Statutory numbering

- **Purpose:** GST-compliant sequential numbers.
- **Description:** Tenant-scoped counter per FY token; doc ID often equals the statutory number.
- **Postconditions:** `invoiceNumber`, `serialSequence`, `serialScope: 'tenant'`, `issuedAt/By`.

### 5.3 GST tax breakdown

- **Purpose:** Statutory tax.
- **Description:** Per-line CGST/SGST or IGST + cess; `taxTotals` + seller/buyer snapshots + place of supply.

### 5.4 Balance tracking

- **Purpose:** Track receivables.
- **Description:** `amountPaid`/`amountDue`/`status` updated by payments/refunds/voids.

### 5.5 Receipt rendering

- **Purpose:** Output.
- **Description:** Thermal (80mm), A4/Office, on-screen, WhatsApp via `window.print()`; lines from `order.items`.

---

## 6. Business Workflows

### 6.1 Create invoice (primary)

1. `completeSale` computes `subtotalAmount`, `discountAmount`, `totalAmount`, GST fields.
2. Builds invoice with `orderIds`, payer snapshot, balances.
3. `persistInvoiceWithStatutoryRules` → `commitInvoiceWithStatutoryAllocation` assigns serial if not draft.
4. Payments in same checkout update balances/status.

### 6.2 Numbering allocation (alternate)

- **Pre-allocation:** `resolveSaleDocumentIds` reads/increments `invoiceCounters/{yy}` in tx; sets invoice doc ID `INV{yy}{seq}`.
- **At persist:** if doc ID parses as valid serial → reuse as `invoiceNumber`; else read counter, increment, generate.
- **Draft:** no serial; statutory fields stripped.

### 6.3 Attach to existing invoice (alternate)

- `attach_to_existing_invoice`: add order to existing GST invoice; merge totals.

### 6.4 Void / refund (exceptional)

- Void (`amountPaid == 0`): `status: voided`, orders `paymentStatus: voided`.
- Refund: reduce balances; `status: refunded`/`partially_paid`.

### 6.5 State Diagram

```
draft --issue (serial allocated)--> issued
issued --partial payment--> partially_paid --full payment--> paid
issued (amountPaid==0) --voidInvoice--> voided
paid --refund--> refunded (or partially_paid)
```

---

## 7. Business Rules

| #     | Rule                                                                                                    | Source                          |
| ----- | ------------------------------------------------------------------------------------------------------- | ------------------------------- |
| BR-1  | Clients cannot write invoices; `allow write: if false`.                                                 | `firestore.rules` 1094-1109     |
| BR-2  | Number format `INV{YY}{10-digit}` ≤16 chars (GST Rule 46).                                              | `saleSerials.ts:1-63`           |
| BR-3  | FY token: Jan–Mar → prev year YY; Apr–Dec → current YY (`Asia/Kolkata`).                                | `invoiceYearTokenFromDate`      |
| BR-4  | Counter `tenants/{tenantId}/invoiceCounters/{yy}.lastSequence`, tenant-scoped (shared across branches). | `repository.ts:648-710`         |
| BR-5  | Draft invoices get no serial; statutory fields stripped.                                                | `statutoryInvoice.ts:28-31`     |
| BR-6  | Existing `invoiceNumber` preserved on re-persist.                                                       | `repository.ts:735-827`         |
| BR-7  | Tax invoice only when tenant `taxInvoicingEnabled` + valid GSTIN.                                       | `gstTax.ts:85-108`              |
| BR-8  | Place of supply: buyer GSTIN state → member state → seller state.                                       | `resolvePlaceOfSupplyStateCode` |
| BR-9  | Intra-state → CGST+SGST; inter-state → IGST; default service rate 18%.                                  | `gstTax.ts`                     |
| BR-10 | Line items live on `order.items`, not on invoice.                                                       | `handler.ts`                    |
| BR-11 | `amountDue = max(0, totalAmount - amountPaid)`.                                                         | `helpers.ts`                    |
| BR-12 | Void only if `amountPaid == 0`.                                                                         | `voidCancelHandlers.ts:57-121`  |

---

## 8. Validation Rules

### Client

- `InvoiceSchema`: all fields optional + `.passthrough()`; `status` enum; `serialScope: 'tenant'`.

### Server

- Counter increment in transaction; serial format enforced.
- GSTIN validity gate for tax invoice.
- Void/refund balance preconditions.

### Firestore Rules

| Resource              | Read                                                             | Write   |
| --------------------- | ---------------------------------------------------------------- | ------- |
| invoices (~1094-1109) | superAdmin / `invoices:read` / (`orders:read` + `payments:read`) | `false` |

---

## 9. Permission Matrix

| Operation             | Staff                                                 | Member                  | Server | Super Admin      |
| --------------------- | ----------------------------------------------------- | ----------------------- | ------ | ---------------- |
| Read invoice          | ✅ `invoices:read` or (`orders:read`+`payments:read`) | ❌ (receipt share only) | ✅     | ✅               |
| Create/update invoice | ❌                                                    | ❌                      | ✅     | ❌ (rules block) |
| Void / refund         | ✅ (via callable perms)                               | ❌                      | ✅     | ✅               |

---

## 10. State Model

`draft → issued → partially_paid → paid`; `voided`; `refunded`. Draft has no statutory serial; issued+ carry `invoiceNumber`/`serialSequence`.

---

## 11. Data Model

### `.../invoices/{id}`

`orderIds[]`, `paymentIds[]`, `invoiceNumber`, `invoiceYearToken`, `serialSequence`, `serialScope: 'tenant'`, `issuedAt`, `issuedBy`, `status`, `payer`, `subtotalAmount`, `discountAmount`, `totalAmount`, `amountPaid`, `amountDue`, timestamps. GST (passthrough): `taxInvoice`, `taxableAmount`, `taxTotals` (`{ taxableAmount, cgstAmount, sgstAmount, igstAmount, cessAmount, totalTax, grandTotal }`), `sellerTaxSnapshot`, `buyerTaxSnapshot`, `placeOfSupplyStateCode`, `supplyStateCode`.

### Counters

`tenants/{tenantId}/invoiceCounters/{yy}` with `lastSequence`.
Idempotency cache: `tenants/{tenantId}/saleIdempotency/{key}`.

### Relationships

- Invoice ↔ orders (`orderIds[]` ↔ `order.invoiceId`).
- Invoice ↔ payments (`paymentIds[]` ↔ payment `invoiceId`).
- Payer snapshot → member.

### Derived

- `amountDue`, `status`, GST `taxTotals`, `grandTotal`.

---

## 12. Business Calculations

### 12.1 Invoice number

`INV + YY + zeroPad(sequence, 10)`. (`saleSerials.ts`)

### 12.2 Totals

`subtotalAmount` (sum of order line subtotals), `discountAmount`, `totalAmount` (= GST grandTotal when tax invoice, else `subtotal - discount`).

### 12.3 GST

Per-line CGST/SGST or IGST + cess; tax-inclusive prices reverse-calculated; merged when attaching orders. (`gstTax.ts`, `saleGstOrchestrator.ts:139-176`)

### 12.4 Balance

`amountDue = max(0, totalAmount - amountPaid)`; status from paid vs total.

---

## 13. Side Effects

| Operation      | Side effects                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Invoice issued | Counter incremented; serial allocated; linked subscription `invoiceId` set (`issueConsolidatedInvoice`). |
| Payment        | Invoice `amountPaid`/`amountDue`/`status`/`paymentIds` updated.                                          |
| Void           | Invoice `voided`; orders `paymentStatus: voided`; fulfillment reversal.                                  |
| Refund         | Balances reduced; `refunded`/`partially_paid`.                                                           |

---

## 14. Dependencies

**Upstream:** Sales/Orders (`07`), Tenant GST config (`02`/`16`, `taxId`/`taxInvoicingEnabled`/`taxInclusivePrices`), Members (payer/buyer snapshot), Payments (`08`).

**Downstream:**

- **Payments (`08`):** balance updates.
- **Subscriptions (`06`):** `invoiceId` linkage.
- **Reports (`15`):** revenue/tax reporting.
- **Receipts:** print/share surfaces.

---

## 15. Failure Conditions

| Scenario             | Behavior                                |
| -------------------- | --------------------------------------- |
| Counter contention   | Transaction retries (atomic increment). |
| Invalid GSTIN        | Falls back to non-tax invoice (no GST). |
| Void with payments   | Rejected.                               |
| Client write attempt | Rule denies.                            |
| Draft persistence    | No serial allocated.                    |

---

## 16. Edge Cases

- **FY boundary:** Jan–Mar sales use previous year's YY token.
- **Tenant-level counter:** branches share one sequence per FY.
- **Doc ID == number:** pre-allocated doc ID reused as statutory `invoiceNumber`.
- **Bill later:** order has no invoice until later issuance.
- **Attach to existing invoice:** GST totals merged across orders.
- **No line items on invoice doc:** receipts read `order.items`.

---

## 17. External Integrations

| Integration                      | Purpose                          |
| -------------------------------- | -------------------------------- |
| Firestore transactions           | Atomic counter + invoice writes. |
| Browser print (`window.print()`) | Thermal/A4 invoice output.       |
| WhatsApp share                   | Receipt delivery.                |
| GST engine (internal)            | Statutory tax computation.       |

---

## 18. Known Functional Limitations

| Item                               | Status              | Evidence                                              |
| ---------------------------------- | ------------------- | ----------------------------------------------------- |
| PDF generation                     | **Not implemented** | Print via `window.print()`; no jsPDF/html2canvas.     |
| `/invoices` route/list page        | **Not present**     | Accessed via order/payment context.                   |
| Invoice line items as separate doc | **Not modeled**     | Stored on `order.items`.                              |
| Branch-scoped numbering            | **Not used**        | Tenant-scoped only.                                   |
| Credit notes                       | **Not modeled**     | Refunds tracked via payment docs/invoice status only. |

---

## 19. Traceability

| Behavior             | Implementation                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| Schema               | `src/features/invoices/model/schema.ts`, `src/configs/domainStatuses.ts`                                    |
| Service              | `src/features/invoices/invoicesService.ts`                                                                  |
| Numbering            | `functions/src/sales/saleSerials.ts`, `repository.ts:648-827`                                               |
| Creation at sale     | `functions/src/sales/handler.ts:671-710`                                                                    |
| Statutory rules      | `functions/src/sales/statutoryInvoice.ts`                                                                   |
| GST                  | `functions/src/sales/{gstTax.ts,saleGstOrchestrator.ts}`                                                    |
| Consolidated invoice | `functions/src/sales/issueConsolidatedInvoice.ts`                                                           |
| Void/refund          | `functions/src/sales/{voidCancelHandlers.ts,refundPaymentHandler.ts}`                                       |
| Receipt rendering    | `src/features/sales/utils/posInvoiceReceipt.ts`, `orderInvoiceAdapters.ts`                                  |
| UI                   | `src/features/sales/components/InvoicePreview.tsx`, `src/features/orders/components/OrderDetailContent.tsx` |
| Rules                | `firestore.rules` 1094-1109                                                                                 |
