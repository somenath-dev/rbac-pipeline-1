# 08 — Payments Manual & Automation QA Checklist

This checklist translates the ScoreFit Payments business specification (`docs/business-specification/08-payments.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/payments-workspace/payments`, `/payments-workspace/coupons`, `/payments-workspace/refunds`, `/payments` (redirects), `/sales-access`, `/plugins/razorpay-payments`
- **Coverage**: Recording full and partial payments, balance collection, Payments list and details, refunds and `Correct sale`, refund history, `Coupons` plan gate, role access, and duplicate-payment safety.
- **Not in the product**: There is no online payment gateway. Payments are recorded manually, so there are no webhooks to test.
- **Related checklists**: POS checkout in 07, invoices in 09.

> **Test data safety:** Refunds and corrections cannot be assumed reversible. They change real orders, invoices, and memberships in the shared workspace. Use throwaway members and orders. Payments and overdue checks may send real notifications to members.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | A test in this repository performs and asserts the scenario. Run it to get the current result. |
| | `Partial` | Existing code exercises only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that payments and refunds are recorded correctly and can be found and read in the Payments Workspace.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-POS-01` | Record a Full Payment by Each Method | Live / Legacy | Throwaway member and item. | 1. In `New Sale`, complete a `Full paid` sale with `UPI`.<br>2. Repeat with `Cash`, `Card`, and `Bank Transfer`.<br>3. Find each payment on `/payments-workspace/payments`. | Each sale creates one completed payment with the correct amount and method. Order and invoice are paid with nothing due. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` checks payment and invoice are paid for one sale, but not the saved method or the Payments list) |
| `TC-PAY-POS-02` | Record a Partial Payment | Live / Legacy | Item priced ₹10,000. | 1. In `New Sale`, select `Partial` and enter 4000 in `Amount (₹)`.<br>2. Complete the sale.<br>3. Open the order and invoice. | A ₹4,000 payment is recorded. Order and invoice are partially paid with ₹6,000 due. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-03` | Collect the Remaining Balance | Legacy | Order from `TC-PAY-POS-02`. | 1. Find the option to collect the balance *(UI entry point unconfirmed; see Open Question 1)*.<br>2. Record ₹6,000. | A second payment is linked to the same order and invoice. Both become paid with nothing due. No new order or membership is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-04` | Full Refund with `Correct sale` | Live / Legacy | `Admin`; throwaway completed, paid order. | 1. On `/payments-workspace/payments`, open the order from its row.<br>2. In the Order Summary, click `More actions` → `Correct sale`.<br>3. Confirm the refund. | The order shows as refunded with the amount refunded. *(There is no standalone refund button. Refunds start from `Correct sale` or `New refund`.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/refundpermit/rtc1-refund.spec.js`) |
| `TC-PAY-POS-05` | Open the Receipt from a Payment | Live | At least one payment. | 1. Click `View invoice` on the payment row.<br>2. Check the output buttons.<br>3. Click `Thermal (80mm)`, then `A4 / Office`. | Invoice preview opens for the correct order. Each button gives a printable layout. See checklist 09 for content. | - [ ] Pass<br>- [ ] Fail | `Pending` (`PaymentsPage.openInvoice()`) |
| `TC-PAY-POS-06` | Legacy `/payments` Redirect | Live | Signed in as `Admin`. | 1. Open `/payments` directly. | User lands on `/payments-workspace/payments`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-07` | Workspace Views | Live | Signed in as `Admin`. | 1. Switch between `Payments`, `Coupons`, and `Refunds`. | The 3 views open at `/payments-workspace/payments`, `/payments-workspace/coupons`, and `/payments-workspace/refunds`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-08` | Method Filters | Live | Payments by cash, UPI, and another method. | 1. Select `Cash`, `UPI`, `Others`, then `All`. | Only matching payments are listed. Counts match the rows, and `All` equals the other three added together. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/refundpermit/rtc1-refund.spec.js` selects `All` only and does not check the filter result) |
| `TC-PAY-POS-09` | Period Filter | Live | Payments from today, this month, and earlier. | 1. Select `Today`, `This month`, then `All time`. | Only payments in the selected period are listed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-10` | Payments Table | Live | At least one payment. | 1. Check the columns and one row's actions. | Columns are `CUSTOMER`, `AMOUNT`, `DATE`, `STATUS`, `ORDER`, `METHOD`, `ACTIONS`. Actions are `View invoice` and `View payment details`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-11` | Export Payments | Live / Derived | Payments are listed. | 1. Set a method and period filter.<br>2. Click `Export CSV`. | A readable CSV downloads and its values match the table. Record whether it follows the filters (see Open Question 7). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-12` | Payment Details Drawer | Live | At least one payment. | 1. Click `View payment details`. | Drawer shows the payment ID (e.g. `#PAY1798615247660000`), `Transaction details`, `Linked order`, `Paid by`, `More actions`, and a WhatsApp link. Data matches the row. | - [ ] Pass<br>- [ ] Fail | `Pending` (`PaymentsPage.openPaymentDetails()`) |
| `TC-PAY-POS-13` | Links in Payment Details | Live | Payment details drawer is open. | 1. Click `Linked order` in the footer.<br>2. Return and click `View invoice`. | The correct order and invoice open. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-14` | `Correct sale` from Payment Details | Live | `Admin`; throwaway payment. | 1. Open the payment details drawer.<br>2. Click `More actions`. | `Correct sale` is shown with `Refund, cancel, return or fix a payment`, and opens the correction for this sale. | - [ ] Pass<br>- [ ] Fail | `Pending` (the refund test starts from the Order Summary instead) |
| `TC-PAY-POS-15` | Refund History | Live | At least one refund. | 1. Open `/payments-workspace/refunds`. | Shows `Refunds`, `Refund history`, and `New refund`. Columns are `Date`, `Member`, `What`, `Refunded`, `Reason`, `By`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-16` | `New refund` Wizard | Live / Legacy | `Admin`; throwaway member with a paid order. | 1. Click `New refund`.<br>2. Choose the member under `Choose a member to see what they bought.`<br>3. Select the purchase and complete the refund. | Only that member's purchases are listed. The refund appears in the history with the correct member, amount, reason, and user. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-17` | Open a Refund Record | Live | At least one refund with a note. | 1. Click a row in the refund history. | The refund note and its order are shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-18` | Refund Appears in the Payments List | Derived | Refund from `TC-PAY-POS-04`. | 1. Search for the order on `/payments-workspace/payments`. | A negative entry linked to the same order is listed beside the original payment. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/refundpermit/rtc1-refund.spec.js`) |
| `TC-PAY-POS-19` | Default Payment Method | Live | Throwaway workspace, or agreement to change the setting. | 1. In `/sales-access`, change the default POS payment method.<br>2. Open `New Sale` and add an item.<br>3. Restore the original value. | The new default is selected in the POS. *(Observed default: `UPI`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-20` | Payment Received Notification | Legacy | Test member who can receive push notifications. | 1. Record a payment for the member. | Member receives one payment notification with the correct details. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-POS-21` | Overdue Payment Notifications | Legacy | Test member with a partially paid order past its due date; the daily check has run. | 1. Check the member's and staff's notifications. | Member receives an overdue notice and staff receive a pending payments summary. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify that invalid amounts, invalid states, and unauthorized users are blocked.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-NEG-01` | Refund Above the Paid Amount | Legacy | Throwaway order with ₹1,000 paid. | 1. Start a refund.<br>2. If the amount can be edited, enter 1001 and submit. | Refund is blocked and no refund is recorded. If the amount cannot be edited, it never exceeds ₹1,000. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-02` | Negative Payment Amount | Legacy | Item in the cart; `Partial` selected. | 1. Enter `-500` in `Amount (₹)`.<br>2. Try to complete the sale. | Payment is blocked and nothing is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-03` | Payment on a Fully Paid Order | Legacy | Fully paid order. | 1. Open the order and payment details.<br>2. Look for a way to collect more money. | No further payment can be recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-04` | Payment Above the Balance Due | Legacy | Order with ₹3,000 due. | 1. Try to collect ₹4,000 *(entry point as in `TC-PAY-POS-03`)*. | Payment is blocked. Balance stays at ₹3,000. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-05` | Payment or Refund on a Voided or Refunded Invoice | Legacy | One voided and one fully refunded throwaway order. | 1. Try to record a payment on each.<br>2. Try to refund each. | New payments are rejected. No further refund is possible because nothing is refundable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-06` | `Manager` and `Receptionist` Cannot Refund | Derived | Signed in as each role; branch has an order. | 1. Open `/payments-workspace/payments`.<br>2. Open an Order Summary and its `More actions`, if shown. | Payments are visible, but `Correct sale` is not available. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/refundpermit/rtc1-refund.spec.js`) |
| `TC-PAY-NEG-07` | `Trainer` Cannot Open Payments | Derived | Signed in as `Trainer`. | 1. Check the navigation.<br>2. Open `/payments-workspace/payments` directly. | Payments is not in the navigation. The route is blocked and no payment data is shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/refundpermit/rtc1-refund.spec.js`) |
| `TC-PAY-NEG-08` | Other Refund Entry Points by Role | Derived | Signed in as `Manager`, `Receptionist`, then `Trainer`. | 1. Open a payment details drawer → `More actions`, where accessible.<br>2. Open `/payments-workspace/refunds` directly. | None of these roles can start a refund from either place. | - [ ] Pass<br>- [ ] Fail | `Pending` (`tests/refundpermit/rtc1-refund.spec.js` checks only the Order Summary) |
| `TC-PAY-NEG-09` | `Coupons` Locked on Growth Plan | Live | Branch on `Growth Plan`. | 1. Open `/payments-workspace/coupons`. | Shows `Not on your plan`, `This feature requires the Max plan`, and a `View Plans` button. No coupon can be created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-10` | Zero Payment Amount | Legacy | Item in the cart; `Partial` selected. | 1. Enter `0` in `Amount (₹)`.<br>2. Try to complete the sale. | A ₹0 payment is never recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-11` | Old Payment Gateway Route | Live | Signed in as `Admin`. | 1. Open `/settings/payment-gateways` directly. | No gateway settings are shown. **Known defect:** a raw `404 Not Found` page appears instead of a branded one. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-NEG-12` | Razorpay Not Available | Live | Signed in as `Admin`. | 1. Open `/plugins/razorpay-payments`. | Plugin is listed as `Coming soon` and cannot be used to take payments. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify duplicate protection, split payments, repeated refunds, and list limits.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PAY-EDGE-01` | Retry of the Same Payment | Legacy | Throwaway sale; browser dev tools open. | 1. Submit a payment and drop the connection before the response arrives.<br>2. Reconnect and retry from the same screen.<br>3. Check the Payments list and balance. | Only one payment is recorded and the balance is reduced once. *(Replaces the former webhook test; no gateway exists.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-02` | Rapid Double Submit | Legacy | Payment is ready to submit. | 1. Click the submit button several times rapidly. | Exactly one payment is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-03` | Refund on an Order with Two Payments | Legacy / Derived | Order paid by two payments with different methods. | 1. Refund one payment, or part of the total if the UI allows it.<br>2. Check the order, invoice, and refund history. | Refunded and remaining amounts add up to the original total. The invoice becomes partially paid, or refunded if everything was returned. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-04` | No Payment Left Processing | Legacy | Several test payments recorded. | 1. Check the `STATUS` of new payments.<br>2. Wait and refresh. | Recorded payments are completed at once. None waits for outside confirmation. *(Replaces the former gateway timeout test; no gateway exists.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-05` | Refund History Limit | Live | More than 100 refunds exist. | 1. Open `/payments-workspace/refunds`. | Only the latest 100 refunds are shown. **Known limitation.** | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-06` | Repeated Partial Refunds | Legacy | Throwaway order with ₹1,000 paid; partial refund is available. | 1. Refund ₹600.<br>2. Try to refund ₹500.<br>3. Refund ₹400. | Step 2 is blocked. After step 3 the full ₹1,000 is refunded and no more is refundable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-07` | Refund and Member Access | Legacy | Two throwaway paid memberships. | 1. Refund one with cancellation of the membership.<br>2. Refund the other while keeping it, if the UI offers this choice. | First membership is cancelled and the member's status updates. Second membership stays. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-08` | Refund of a Product Sale | Legacy | Throwaway product sale with known stock. | 1. Refund the sale with a return to stock, if offered.<br>2. Check the stock. | Stock changes only as chosen in the refund. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-09` | Order Paid in Several Parts | Legacy | Unpaid ₹1,000 order. | 1. Record ₹300, ₹300, then ₹400 *(entry point as in `TC-PAY-POS-03`)*. | Order stays partially paid until the last payment, then becomes paid. All 3 payments are linked to it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-10` | What `Others` Includes | Live / Derived | One `Card` and one `Bank Transfer` payment. | 1. Select the `Others` filter. | Both payments are listed. Neither appears under `Cash` or `UPI`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PAY-EDGE-11` | Payments Stay in Their Branch | Derived | User with access to two branches. | 1. Record a payment in one branch.<br>2. Switch branch and open Payments and Refunds. | The payment is listed only in its own branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw 404 page | `/settings/payment-gateways` shows a raw `404 Not Found` page. | `TC-PAY-NEG-11` | - [ ] |
| Coupon mismatch | `Coupons` is locked on `Growth Plan`, but the POS still shows `Coupon code` and `Apply`. | `TC-PAY-NEG-09`, 07 / `TC-POS-EDGE-07` | - [ ] |
| No online gateway | Razorpay is `Coming soon`. All payments are recorded manually. | `TC-PAY-NEG-12` | - [ ] |
| Refund history limit | Only the latest 100 refunds are shown. | `TC-PAY-EDGE-05` | - [ ] |
| No cheque clearing | A cheque can only be recorded, with no clearing steps (legacy code reference). The POS does not offer it. | 07 / `TC-POS-NEG-15` | - [ ] |

### Open Questions for the Product Team
1. **Collecting a balance:** Where in the live UI can staff record a follow-up payment? The spec has only a legacy dialog reference. (`TC-PAY-POS-03`, `NEG-04`, `EDGE-09`)
2. **Partial refunds:** Can the user enter a refund amount in `Correct sale` and `New refund`, or is it always the full amount? (`TC-PAY-NEG-01`, `EDGE-03`, `EDGE-06`)
3. **Correction options:** The menu says `Refund, cancel, return or fix a payment`. What are the steps and results of each? (`TC-PAY-POS-14`, `EDGE-07`, `EDGE-08`)
4. **Credit notes:** The existing refund test expects credit note text after a refund, but the invoice spec says credit notes are not modeled. Which is correct? (`TC-PAY-POS-04`)
5. **Refund permission:** The tests expect only `Admin` to refund. The spec only says that a refund permission is needed. Is `Admin` only the approved rule? (`TC-PAY-NEG-06`, `NEG-08`)
6. **Blocked route:** Should `Trainer` land on `/unauthorized` or `/dashboard`? The existing test accepts both. (`TC-PAY-NEG-07`)
7. **CSV export:** Should the file follow the active filters and include refunds? (`TC-PAY-POS-11`)
8. **Older refunds:** How can staff see refunds beyond the latest 100? (`TC-PAY-EDGE-05`)
9. **Refund reasons:** What is the full list? Only `Customer request`, `Staff mistake`, and `Wrong payment method` were observed. (`TC-PAY-POS-16`)
10. **Validation messages:** What is the approved wording for invalid amounts, overpayment, and excess refunds? (`TC-PAY-NEG-01`, `NEG-02`, `NEG-04`, `NEG-10`)

---

## 5. Playwright Automation Guidelines: Payments

### Current state
- `tests/refundpermit/rtc1-refund.spec.js` is the only payments spec. In 3 branches it covers a full refund as Admin, hidden `Correct sale` for Manager and Receptionist, and blocked access for Trainer.
- `tests/posmanagement/postc1-salemembership.spec.js` and `tests/posmanagement/postc1-saleserviceplan.spec.js` create full payments and check the sale confirmation only.
- `pages/PaymentsPage.js` covers the Payments view, filters, details drawer, invoice dialog, and `Correct sale`. It has buttons to switch to `Coupons` and `Refunds`, but no locators for their content.

### Guidelines
1. **Refund data:** The refund test picks an existing paid order and refunds it. If none exists, it creates a sale first. Change it to always create its own order so it never refunds someone else's data.
2. **Page Objects:** Extend `PaymentsPage.js` with the refund history, `New refund` wizard, and locked `Coupons` state.
3. **Amounts:** Assert the refunded amount and remaining balance, not only the refund text. The current test does not check amounts.
4. **Trainer block:** Assert one exact destination once Open Question 6 is answered.
5. **No webhooks:** Do not write gateway or webhook tests. For `TC-PAY-EDGE-01`, use `page.route()` to drop the response after the server has received the request, then retry in the UI.
6. **Counts:** Never hard-code filter counts. Compare them with the table.
7. **Plan gate:** Check the active branch's plan before `TC-PAY-NEG-09`, because `Coupons` is available on `Max`.
8. **Notifications:** Test `TC-PAY-POS-20` and `POS-21` manually with a test member.

### Suggested automation order
1. `TC-PAY-POS-06` to `POS-10`, `NEG-09`, `NEG-11`, `NEG-12` — read-only pages and routes
2. `TC-PAY-POS-01`, `POS-02`, `NEG-02`, `NEG-10` — payment recording and amounts
3. `TC-PAY-POS-12`, `POS-13`, `POS-15`, `NEG-08` — details, refund history, and access
4. `TC-PAY-POS-16`, `EDGE-02`, `EDGE-06` — refunds with dedicated data

### Execution Commands
```bash
# List the tests without running them
npx playwright test tests/refundpermit --project=all-branches --list --reporter=list

# Run only the role restriction checks (no refunds are made)
npx playwright test tests/refundpermit --project=all-branches --grep "@rbac-restriction"

# Run the full suite (refunds real orders in the shared workspace)
npx playwright test tests/refundpermit --project=all-branches
```

> Shortcut: `npm run test:refunds` runs the refund tests. There is no separate Payments spec yet.
