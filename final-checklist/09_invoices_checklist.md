# 09 — Invoices Manual & Automation QA Checklist

This checklist translates the ScoreFit Invoices & Taxation business specification (`docs/business-specification/09-invoices.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/invoices`, `/invoices/[id]`, `/invoices/[id]/pdf`
- **Coverage**: Tax Invoice Generation, GST Breakdown (CGST/SGST/IGST), Sequential Numbering (`INV-YYYY-XXXX`), PDF Downloads, Email Dispatch, and Immutability Safeguards.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify invoice creation, tax calculations, sequential numbering, PDF generation, and dispatch.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-POS-01` | Generate Tax Invoice with GST Breakdown | POS sale completed. | 1. Navigate to `/invoices/[id]`.<br>2. Inspect tax section. | Displays compliant GST invoice with Business GSTIN, Customer details, HSN/SAC codes, CGST (9%), and SGST (9%). | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-POS-02` | Download Compliant Invoice PDF | Finalized invoice exists. | 1. Click "Download PDF". | PDF downloads with correct layout, high-res logo, itemized table, tax breakdown, and terms. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-POS-03` | Send Invoice via Email & SMS | Member with valid email & phone. | 1. Click "Send Invoice".<br>2. Select Email and WhatsApp/SMS. | Dispatch dispatches PDF link; delivery status updates to `sent`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-04` | Sequential Invoice Numbering Sequence | Tenant active. | 1. Create Invoice 1 (`INV-2026-0001`).<br>2. Create Invoice 2 immediately after. | Next invoice strictly increments sequence (`INV-2026-0002`) without gaps. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Immutability)

**Goal:** Ensure invoice immutability, prevent unauthorized modifications, and validate GST numbers.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-NEG-01` | Edit Finalized / Paid Invoice | Invoice in `paid` or `finalized` status. | 1. Attempt to edit line items or amounts via UI or API. | Immutability guard blocks edit; invoice records cannot be altered once finalized. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-NEG-02` | Void Paid Invoice Without Processing Refund | Invoice status is `paid`. | 1. Attempt to set status to `void` directly. | Action is blocked: `"Paid invoices must be refunded or credited before voiding."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-NEG-03` | Generate Invoice with Incomplete Member Details | Member missing address/phone. | 1. Generate tax invoice. | System prompts to update required billing details or issues non-tax receipt. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify inter-state vs intra-state tax rules, financial year turnover sequences, and heavy PDF concurrency.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-EDGE-01` | Inter-State (IGST) vs Intra-State (CGST+SGST) | Member state differs from gym state. | 1. Process sale for member in Maharashtra at gym located in Karnataka. | System automatically applies IGST (18%) instead of CGST+SGST (9%+9%). | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-EDGE-02` | Financial Year Transition Sequence Reset | March 31 to April 1 turnover. | 1. Transition system clock across financial year. | Invoice sequence resets to `INV-2627-0001` based on tenant fiscal config. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-EDGE-03` | Concurrency on PDF Generation Cloud Function | 50 users click "Download PDF" concurrently. | 1. Trigger concurrent PDF rendering requests. | Cloud Function handles load via autoscaling; all PDFs download within 5 seconds without timeout. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Invoices

1. **Page Objects:** `InvoiceDetailPage.js` and `InvoicesTablePage.js`.
2. **PDF Verification:** Intercept the download event using `page.waitForEvent('download')` and assert that the downloaded file is a non-empty valid PDF format.
