# 12 — Inventory Manual & Automation QA Checklist

This checklist translates the ScoreFit Inventory & Stock Management business specification (`docs/business-specification/12-inventory.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/inventory`, `/inventory/adjustments`, `/inventory/alerts`
- **Coverage**: Stock Inwarding, POS Auto-Deductions, Stock Adjustments (Damaged/Expired), Low Stock Threshold Alerts, Batch/Expiry Tracking, and Inventory Audit Trails.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify stock adjustments, automated sale deductions, low-stock notifications, and audit logging.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-POS-01` | Stock Inwarding (Receive Shipment) | Product exists with stock = 10. | 1. Navigate to `/inventory` -> "Stock Inward".<br>2. Enter Quantity (+50), Supplier Name, and PO number.<br>3. Save inward record. | Stock count increases from 10 to 60; Inward transaction logged in ledger. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-POS-02` | Automated Stock Deduction on POS Sale | Product stock = 60. | 1. Complete POS sale of 3 units of product. | Product stock automatically decrements to 57 immediately upon sale completion. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-POS-03` | Stock Adjustment (Damaged / Expired Goods) | Product stock = 57. | 1. Click "Adjust Stock".<br>2. Deduct 2 units with reason "Damaged in transit".<br>3. Confirm adjustment. | Stock updates to 55; Adjustment reason and staff user ID recorded in audit log. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-POS-04` | Low Stock Alert Generation | Low stock threshold set to 5 units. | 1. Sell product until stock count drops to 4 units. | System triggers Low Stock alert badge on Dashboard and dispatches notification to Inventory Manager. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent negative stock adjustments exceeding available inventory and block unauthorized adjustments.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-NEG-01` | Negative Stock Adjustment Exceeding Available Count | Available stock is 10 units. | 1. Attempt to adjust/deduct 15 units. | Validation error: `"Adjustment quantity cannot exceed available stock (10)."`; transaction blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-NEG-02` | Unauthorized Stock Adjustment | Staff with `inventory:read` only. | 1. Attempt to open Adjustment modal or post adjustment API request. | Adjustment controls hidden; API responds with HTTP `403 Forbidden`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-NEG-03` | Missing Adjustment Reason | Navigated to Adjust Stock modal. | 1. Enter quantity deduction without selecting/entering reason.<br>2. Click Confirm. | Submission blocked: `"Reason for adjustment is mandatory."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify simultaneous checkout race conditions, batch FIFO deductions, and multi-branch stock transfers.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-EDGE-01` | Concurrent POS Checkouts on Low Stock | Stock count = 2 units. | 1. Two cashiers sell 2 units simultaneously on separate terminals. | First transaction succeeds (stock = 0); second transaction fails with `"Insufficient stock available"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-INV-EDGE-02` | Batch Expiry Tracking & FIFO Auto-Deduction | Product has 2 batches (Batch A expires in 1 month, Batch B in 6 months). | 1. Complete sale of product. | System deducts inventory from Batch A first based on FIFO principles. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-03` | Stock Adjustment Rollback on Database Timeout | Adjustment triggered during network glitch. | 1. Inject timeout during child ledger update. | Firestore transaction rolls back; stock count remains integer intact. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Inventory

1. **Page Objects:** `InventoryDashboardPage.js` and `StockAdjustmentModal.js`.
2. **Transaction Verifications:** Assert both the UI stock count and the backend ledger records after every inward and adjustment action.
