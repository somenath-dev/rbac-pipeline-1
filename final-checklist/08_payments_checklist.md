# 08 — Payments Manual & Automation QA Checklist

This checklist translates the ScoreFit Payments business specification (`docs/business-specification/08-payments.md`) and the comprehensive End-to-End test suites from `tests/payments/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/payments`, `/invoices/[id]/pay`, `/payments/refunds`
- **Coverage**: Payment Recording (Cash, UPI, Card, Net Banking), Partial Payments & Balance Tracking, Online Payment Gateway Webhooks, Refund Processing, Excess Refund Guards, and Ledger Integrity.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify accurate payment recording, partial payments, multiple payment methods, and refunds.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-POS-01` | Record Full Payment (Cash / UPI / Card) | Unpaid invoice exists (₹5,000). | 1. Open Invoice payment modal.<br>2. Select Mode: `UPI`, enter Reference/UTR number.<br>3. Submit payment. | Payment record created; invoice status updates to `paid`; balance due becomes `₹0.00`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`payment-positive-documentation.md`) |
| `TC-PAY-POS-02` | Record Partial Payment & Balance Due | Unpaid invoice for ₹10,000. | 1. Enter partial payment of ₹4,000.<br>2. Submit payment. | Payment recorded; invoice status updates to `partially_paid`; balance due displays `₹6,000.00`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-POS-03` | Subsequent Balance Settlement | Invoice with status `partially_paid`. | 1. Record second payment of ₹6,000.<br>2. Submit. | Invoice transitions from `partially_paid` to `paid`; balance clears to `₹0.00`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-POS-04` | Issue Valid Refund | Fully paid invoice exists. | 1. Navigate to Payment Details -> Click "Refund".<br>2. Enter refund amount (e.g. ₹2,000) and reason.<br>3. Confirm refund. | Refund is recorded in ledger; invoice status updates to `refunded`/`partially_refunded`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-POS-05` | Payment Receipt Modal & Print Trigger | Payment recorded. | 1. Inspect payment confirmation modal.<br>2. Click "Print Receipt". | Printable formatted receipt opens in browser print preview. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent excess refunds, negative payments, duplicate payments, and payments on voided invoices.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-NEG-01` | Excess Refund Amount Injection | Invoice paid amount is ₹1,000. | 1. Attempt to refund ₹1,001.<br>2. Click submit. | System blocks transaction: `"Refund amount cannot exceed invoice paid balance."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`payment-negative-documentation.md`) |
| `TC-PAY-NEG-02` | Negative Payment Amount Injection | Unpaid invoice. | 1. Enter `-500` in payment amount field.<br>2. Click submit. | Validation error: `"Payment amount must be greater than zero."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`payment-negative-documentation.md`) |
| `TC-PAY-NEG-03` | Payment on Already Fully Paid Invoice | Invoice status is `paid`. | 1. Attempt to dispatch payment request for already paid invoice. | Action blocked: `"Invoice is already fully paid."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-NEG-04` | Payment Amount Exceeding Remaining Due Balance | Balance due is ₹3,000. | 1. Attempt to enter ₹4,000 in payment amount. | Form validation warns: `"Amount exceeds outstanding balance of ₹3,000."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-NEG-05` | Refund on Cancelled or Voided Invoice | Invoice status is `void`. | 1. Attempt to process refund on voided invoice. | Action blocked with error: `"Cannot refund voided invoice."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify webhook idempotency, timeout recovery, and rapid payment submission debouncing.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-EDGE-01` | Payment Gateway Webhook Idempotency | Online gateway event (Razorpay/Stripe). | 1. Dispatch duplicate `payment.captured` webhook with identical `event_id`. | System processes event once; duplicate event is safely acknowledged without double ledger credit. | - [ ] Pass<br>- [ ] Fail | `Automated` (`payment-edge-documentation.md`) |
| `TC-PAY-EDGE-02` | Rapid Double Submit on "Record Payment" | Payment modal open. | 1. Enter valid amount.<br>2. Rapidly double-click "Record Payment". | Submit button debounces instantly; exactly 1 payment record is saved. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-EDGE-03` | Partial Refund on Split-Paid Invoice | Invoice paid via 50% Cash + 50% UPI. | 1. Process 25% refund. | Refund allocates accurately across payment ledger entries. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PAY-EDGE-04` | Gateway Timeout & Pending State Reconciliation | Payment initiated but client drops. | 1. Simulate gateway timeout.<br>2. Recheck payment status via background reconciliation job. | Status updates to `successful` once gateway confirms capture. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Payments

1. **Page Objects:** `PaymentModal.js` and `PaymentsLedgerPage.js`.
2. **Mocking Webhooks:** Use Playwright API request context to dispatch simulated Stripe/Razorpay signature-verified payloads to test webhook listeners.
