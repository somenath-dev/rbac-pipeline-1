# 09 — Invoices Manual & Automation QA Checklist

This checklist translates the ScoreFit Invoices business specification (`docs/business-specification/09-invoices.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

> **Test case IDs:** Checklist 12 (Inventory) also uses the `TC-INV-` prefix. Always quote the module number with these IDs, e.g. "09 / TC-INV-POS-01".

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/sales/orders` and `/payments-workspace/payments` (invoice preview), `/tenant-settings` (WhatsApp message and GST switches), `/billing-invoice` (ScoreFit plan invoices)
- **Coverage**: Invoice preview content, print and WhatsApp output, numbering, balances, GST rules, WhatsApp invoice message builder, and ScoreFit billing invoices.
- **Not in the product**: There is no `/invoices` page, PDF file generation, or email button. Invoices open in a preview modal.

> **Test data safety:** `/tenant-settings` changes affect the whole workspace. Run GST tests in a throwaway workspace. For WhatsApp tests, use a test member with a phone number you control. Do not pay or change a plan on `/billing-invoice`.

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

**Goal:** Verify that invoices are correct, numbered in order, and can be viewed, printed, and shared.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-POS-01` | Tax Invoice with GST Breakdown | Legacy | Throwaway workspace with a valid GSTIN and `Enable GST tax invoicing` ON; member in the same state as the gym. | 1. Complete a sale of an 18% taxable item.<br>2. Open the invoice preview. | Invoice shows the gym GSTIN and a CGST + SGST breakdown totalling 18%. *(GST is OFF on `Demogym`, where no GSTIN or tax breakdown is shown.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-02` | Print Invoice in Both Sizes | Live / Legacy | An invoice is open in the preview. | 1. Click `Thermal (80mm)`.<br>2. Click `A4 / Office`. | Each button opens a print view with the matching layout and complete content. *(There is no PDF download. Use the browser's save-as-PDF option if a file is needed.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/invoicemanagement/itc2-invoice-preview.spec.js` checks the content sent to print) |
| `TC-INV-POS-03` | Share Invoice on WhatsApp | Live / Legacy | Test member with a phone number you control. | 1. Open the invoice preview.<br>2. Click `WhatsApp`. | WhatsApp opens for the member's number with the correct invoice message. *(Email and SMS sending do not exist.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-POS-04` | Sequential Invoice Numbers | Legacy | No one else is selling in the workspace. | 1. Complete two sales one after the other.<br>2. Compare the invoice numbers. | The second number is exactly one higher, e.g. `INV260000000157` then `INV260000000158`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-05` | Open the Preview from Each Location | Live | One paid order. | 1. On `/sales/orders`, click `Download Invoice` on the row.<br>2. Open the order drawer and click `View invoice`.<br>3. On `/payments-workspace/payments`, click `View invoice` on the row.<br>4. Open the payment details drawer and click `View invoice`. | All 4 open the same invoice in the preview modal. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-POS-06` | Invoice Header and Details | Live | One paid order with staff. | 1. Open the preview.<br>2. Compare it with the order. | Shows the gym header, order, invoice, and payment IDs, dates, customer, mobile, staff, and payment method. All match the order. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-POS-07` | Items Table | Live | Order with a membership and a service. | 1. Open the preview and check the items. | Columns are `#`, `ITEM`, `RATE / ITEM`, `QTY`, `AMOUNT`. Both lines show `SAC: 999723`. Each amount equals rate × quantity. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-POS-08` | Totals and Footer | Live | One paid order. | 1. Open the preview and check the bottom section. | Shows `Subtotal`, `Total`, `Paid`, `Total amount (in words)`, `Terms and conditions`, and `Powered by ScoreFit`. Words match the total, e.g. ₹6,100 is `Six Thousand One Hundred Rupees Only`. *(The spec shows `INR` in front; the live app did not on `2027-01-01`.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-POS-09` | Invoice After a Full Payment | Legacy | Throwaway member and item. | 1. Complete a `Full paid` sale.<br>2. Check the sale confirmation. | Invoice is created and marked as paid. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`, `tests/posmanagement/postc1-saleserviceplan.spec.js`) |
| `TC-INV-POS-10` | Invoice with a Balance | Legacy | One partial and one unpaid test sale. | 1. Open both invoices.<br>2. Compare total, paid, and due amounts. | `Balance due` equals total minus paid. The partial invoice shows the amount paid so far. The unpaid invoice shows nothing paid. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/invoicemanagement/itc2-invoice-preview.spec.js` checks a part-paid invoice, not an unpaid one) |
| `TC-INV-POS-11` | Invoice with a Discount | Legacy | GST off; ₹1,000 item with ₹100 discount. | 1. Complete the sale.<br>2. Open the invoice. | Subtotal is ₹1,000, the discount is ₹100, and the total is ₹900. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-12` | WhatsApp Message Options | Live | Throwaway workspace. | 1. Open `/tenant-settings` → WhatsApp invoice message.<br>2. Switch each checkbox off and on. | 9 options exist: `Gym address`, `Gym phone`, `Gym email`, `GSTIN`, `Customer phone`, `Staff name`, `Order ID`, `Payment ID(s)`, `Payment method`. The preview updates after each change. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/invoicemanagement/itc3-invoice-settings.spec.js` switches 4 of the 9 options) |
| `TC-INV-POS-13` | Reorder Message Sections | Live | Throwaway workspace. | 1. Move one of the sections `Gym details`, `Customer details`, `Items`, `Totals`, `Footer note`.<br>2. Save and reload. | Preview follows the new order, and the order is kept after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-14` | Saved Message Is Used When Sharing | Live / Derived | Throwaway workspace; test member. | 1. Change the title, footer note, and closing line, then save.<br>2. Open an invoice and click `WhatsApp`. | The shared message matches the saved settings and the preview. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-15` | ScoreFit Billing Invoices | Live | Signed in as `Admin`; branch with billing history. | 1. Open `/billing-invoice`.<br>2. Open one past invoice. | The branch's ScoreFit plan invoices are listed and link to `https://rzp.io/rzp/...`. Member sale invoices are not listed here. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc3-invoice-settings.spec.js`) |

---

## 2. Negative Flow Checklist (Error Handling & Immutability)

**Goal:** Verify that invoices cannot be changed, invalid settings are blocked, and missing features are handled.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-NEG-01` | Edit an Issued Invoice | Live / Legacy | One paid order. | 1. Open the invoice preview.<br>2. Look for a way to change items, amounts, or the number. | Nothing in the invoice can be edited. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-NEG-02` | Void a Paid Invoice | Live / Legacy | One paid test order. | 1. Check the order drawer, payment details, and invoice preview for a void option. | A paid invoice cannot be voided. The payment must be refunded with `Correct sale` first. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-NEG-03` | Invoice for a Member with Missing Details | Derived | Throwaway member with only the required fields filled in. | 1. Complete a sale.<br>2. Open the invoice. | Invoice opens correctly. Missing details are left out, with no `undefined`, `null`, or broken layout. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-04` | `/invoices` Page Does Not Exist | Live | Signed in as `Admin`. | 1. Open `/invoices` directly. | No invoice list is shown. **Known defect:** the raw developer error page (`💿 Hey developer 👋`) appears instead of a branded 404 page. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-NEG-05` | Invalid GSTIN | Legacy | Throwaway workspace. | 1. In `/tenant-settings`, enter an invalid GSTIN and turn on GST invoicing.<br>2. Try to save.<br>3. If it saves, complete a sale. | Setting is rejected, or the sale produces a normal invoice without GST. An invalid GSTIN never appears on a tax invoice (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-06` | GST Price Switch While GST Is Off | Live | `Enable GST tax invoicing` is OFF. | 1. Open `/tenant-settings`.<br>2. Check `Catalog prices include GST (MRP-style)`. | The switch is disabled. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc3-invoice-settings.spec.js`) |
| `TC-INV-NEG-07` | WhatsApp Message Text Limits | Live | Throwaway workspace. | 1. Enter 21 characters in the title.<br>2. Enter 41 characters in the closing line.<br>3. Enter 4 lines, then more than 60 characters, in the footer note. | Limits hold: title 20, closing line 40, footer note 3 lines and 60 characters. Counters show the correct values. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc3-invoice-settings.spec.js`) |
| `TC-INV-NEG-08` | Controls Not in the Preview | Live | An invoice is open in the preview. | 1. Check all buttons and fields. | Only `Thermal (80mm)`, `A4 / Office`, and `WhatsApp` outputs exist. No separate print or email button and no notes field are shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-NEG-09` | `Trainer` Cannot View Invoices | Derived | Signed in as `Trainer`. | 1. Open `/payments-workspace/payments` directly.<br>2. Open `/sales/orders` directly. | Both are blocked and no invoice can be opened. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc1-invoice-rbac.spec.js`) |
| `TC-INV-NEG-10` | ScoreFit Billing Hidden from Other Roles | Derived | Signed in as `Manager`, `Receptionist`, then `Trainer`. | 1. Open `/billing-invoice` directly. | Access is blocked for all three roles. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc1-invoice-rbac.spec.js`) |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify GST rules, financial year numbering, simultaneous sales, refunds, and unusual content.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-EDGE-01` | Same-State and Different-State GST | Legacy | Throwaway workspace with GST on; gym in Karnataka; one member in Karnataka and one in Maharashtra, neither with a GSTIN. | 1. Sell the same 18% item to both.<br>2. Compare the invoices. | Karnataka member: CGST + SGST. Maharashtra member: IGST only. Total tax is the same. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-02` | Financial Year Number Change | Legacy | Sales on both sides of 1 April (`Asia/Kolkata`). Check with real data or a test environment that can change the server date. | 1. Compare the last invoice in March with the first in April. | The two digits after `INV` are the starting year of the financial year. For March 2027 they are `26`; for April 2027 they are `27`, with a new sequence. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-03` | Several Previews Opened at Once | Derived | Several orders exist. | 1. Open invoice previews in several tabs or by several users at the same time.<br>2. Print from each. | Every preview shows its own correct invoice. *(Replaces the former PDF load test; no PDF service exists.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-EDGE-04` | Trainer Name on a Service Line | Live | Service sold where the default staff member is inactive. | 1. Open the invoice preview and check the service line. | Trainer name should appear once. **Known defect:** it is repeated with a raw ID, e.g. `Trainer: Entazul Ali khan · Trainer: tdyaTOiZ60cS3MZHwIHs`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-EDGE-05` | Numbering Shared Across Branches | Legacy | Two branches; no one else is selling. | 1. Complete a sale in branch A, then in branch B. | Branch B's invoice number follows branch A's. No number is used twice in the workspace. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-06` | Invoice Number Format | Live / Legacy | Any new invoice. | 1. Check the invoice number. | Format is `INV`, two year digits, then 10 digits: 15 characters in total, e.g. `INV260000000157`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-EDGE-07` | Two Sales at the Same Moment | Legacy | Two sessions with items ready. | 1. Complete both sales at the same time. | Both succeed with different invoice numbers. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-08` | Invoice After a Refund | Legacy | Throwaway paid order. | 1. Refund the full amount with `Correct sale`.<br>2. Open the invoice. | Invoice keeps its number and original items. `Refunded` is shown and `Paid` is reduced. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/invoicemanagement/itc2-invoice-preview.spec.js`) |
| `TC-INV-EDGE-09` | GST State Priority | Legacy | GST on; gym in Karnataka; member address in Karnataka but with a Maharashtra GSTIN. | 1. Complete a sale and open the invoice. | The member's GSTIN state is used first, so IGST applies. With no GSTIN or address state, the gym's state is used. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-10` | Prices That Include GST | Legacy | GST on and `Catalog prices include GST (MRP-style)` on; ₹1,180 item at 18%. | 1. Complete a sale and open the invoice. | Total stays ₹1,180: taxable value ₹1,000 and tax ₹180. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-11` | Invoice with Two Payments | Live / Legacy | Order paid in two parts. | 1. Open the invoice.<br>2. Open the WhatsApp message with `Payment ID(s)` on. | Both payments are included and the paid amount is their sum. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-12` | Long Content in Print Views | Derived | Order with many items, long names, and a long customer name. | 1. Open `Thermal (80mm)`, then `A4 / Office`. | All text and amounts are readable. Nothing is cut off or overlaps. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-13` | Special Characters in the Message | Derived | Throwaway workspace. | 1. Use `&`, `₹`, an emoji, and `<b>x</b>` in the footer note and save.<br>2. Check the preview and the shared message. | Text is shown exactly as typed and is not treated as code. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/invoicemanagement/itc3-invoice-settings.spec.js` checks the preview only) |
| `TC-INV-EDGE-14` | Old Invoice After a Settings Change | Derived | Throwaway workspace with one issued invoice. | 1. Turn GST invoicing on.<br>2. Open the old invoice, then complete a new sale. | The old invoice keeps its original totals with no tax added. Only the new invoice has GST. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw staff ID on invoice | Trainer text is repeated and shows an internal ID. | `TC-INV-EDGE-04` | - [ ] |
| Staff name depends on the viewer | `Staff:` shows the signed-in user, so one invoice shows different names (found `2027-01-01`). | `TC-INV-POS-06` | - [ ] |
| Raw 404 page | `/invoices` shows the developer error page. | `TC-INV-NEG-04` | - [ ] |
| Limited preview controls | Only `Thermal (80mm)`, `A4 / Office`, and `WhatsApp` are available. | `TC-INV-NEG-08` | - [ ] |
| No PDF generation | Output uses the browser's print function (legacy code reference). | `TC-INV-POS-02` | - [ ] |
| Credit notes not modeled | Refunds change payments and the invoice status only (legacy code reference). | `TC-INV-EDGE-08` | - [ ] |
| GST not covered live | GST invoicing is OFF on `Demogym`, so no GST rule has been confirmed in the live UI. | `TC-INV-POS-01`, `EDGE-01`, `EDGE-09`, `EDGE-10` | - [ ] |

### Open Questions for the Product Team
1. **`Download Invoice` label:** On `/sales/orders` this action opens a preview and downloads nothing. Should it be renamed? (`TC-INV-POS-05`)
2. **Credit notes:** The spec says they are not modeled, but `tests/refundpermit/rtc1-refund.spec.js` expects credit note text in the Order Summary after a refund. Which is correct, and should a credit note have its own number? (`TC-INV-EDGE-08`)
3. **Invalid GSTIN:** This spec says the sale falls back to an invoice without GST. The Settings spec says saving gives a validation error. Which should happen? (`TC-INV-NEG-05`)
4. **SAC codes without GST:** `SAC: 999723` is shown although GST is off. Is this intended? What should products and charges show? (`TC-INV-POS-07`)
5. **Billing details:** Which member details are required on a tax invoice? (`TC-INV-NEG-03`)
6. **Role access:** Confirmed live on `2027-01-01`: `Admin`, `Manager`, and `Receptionist` can view invoices, `Trainer` cannot, and only `Admin` can open `/billing-invoice`. Should a `Manager` be able to change GST and invoice settings? (`TC-INV-NEG-09`, `NEG-10`)
7. **Staff name:** Should `Staff:` be the person who made the sale? (`TC-INV-POS-06`)

---

## 5. Playwright Automation Guidelines: Invoices

### Current state
| Spec in `tests/invoicemanagement/` | Covers |
| :--- | :--- |
| `itc1-invoice-rbac.spec.js` | Role access, 3 branches × 4 roles |
| `itc2-invoice-preview.spec.js` | Preview content, totals, print, WhatsApp, balances, and refunds |
| `itc3-invoice-settings.spec.js` | GST switch, WhatsApp message options and limits, and ScoreFit billing |

All of them are read-only: no sale, refund, message, or saved setting. The specs in `tests/posmanagement/` check that an invoice is paid after a sale.

Step-by-step manual cases, priorities, and the RBAC matrix are in [`test-cases/09_invoices_test_cases.md`](../test-cases/09_invoices_test_cases.md).

### Guidelines
1. **Reading an invoice:** Use `read()` in `pages/InvoicePreviewModal.js`. It returns every field, line, and amount.
2. **Select `All time` first:** Orders and Payments open on `This month`, which can be empty.
3. **Print and WhatsApp:** `itc2` replaces `window.open`, so nothing is printed or sent.
4. **Settings:** Never click `Save Changes` on `/tenant-settings` in the shared workspace.
5. **Known defects:** Wrap the failing check in `runKnownDefect()`. The test turns red when the defect is fixed.
6. **Still pending:** GST invoices, discounts, number sequence, and two payments. They need new sales or a separate workspace.

### Execution Commands
```bash
# All invoice tests (read-only)
npm run test:invoices

# Critical tests only
npm run test:invoices -- --grep "@critical"
```
