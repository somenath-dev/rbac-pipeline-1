# 07 — Sales & Orders (POS) Manual & Automation QA Checklist

This checklist translates the ScoreFit Sales & Point-of-Sale business specification (`docs/business-specification/07-sales.md`) and the comprehensive End-to-End test suites from `tests/orders/`, `tests/sign-in/`, and `tests/sign-up/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/pos`, `/orders`, `/orders/[id]`
- **Coverage**: POS Drawer Checkout, Multi-Item Carts (Plans, Services, Products), Discount Coupons, Member Selection, GST/Tax Computation, Idempotent Transaction Safety, and Split Payments.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify seamless POS cart operations, item additions, coupon applications, checkout completion, and receipt generation.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-POS-01` | POS Checkout with GST Calculations | Taxable plan in cart (18% GST). | 1. Open POS drawer (`/pos`).<br>2. Select active member.<br>3. Add 18% GST taxable item (Base ₹10,000).<br>4. Complete checkout. | Net total, CGST (9% = ₹900), SGST (9% = ₹900), and Gross total (₹11,800) calculate accurately. | - [ ] Pass<br>- [ ] Fail | `Automated` (`order-positive-documentation.md`) |
| `TC-POS-POS-02` | Apply Percentage & Flat Discount Coupon | Active discount coupon exists. | 1. Add plan to cart.<br>2. Apply 10% coupon code (e.g. `SAVE10`).<br>3. Verify cart recalculates. | Discount is deducted before tax calculation: Net = `(Base - Discount) * (1 + GST)`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-POS-03` | Multi-Item Cart Checkout (Mixed Plans & Products) | Plans and physical products exist. | 1. Add 1 Membership Plan and 2 Whey Protein units to cart.<br>2. Select member and complete payment. | Order contains all items; inventory is auto-deducted; subscription is activated. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-POS-04` | Switch Between Services and Products Tabs | POS drawer open. | 1. Switch to "Services" tab, select personal training.<br>2. Switch to "Products" tab, select water bottle.<br>3. Review cart. | Cart retains items from both tabs seamlessly. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-POS-POS-05` | Quick Member Search in POS Drawer | Multiple members in database. | 1. Open POS drawer.<br>2. Type member phone number in search dropdown.<br>3. Select matching member. | Member profile binds to cart; existing credits/discounts populate. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_positive.spec.js`) |
| `TC-POS-POS-06` | POS Order Receipt & "Done" Modal Flow | Order checkout completed. | 1. Click "Complete Sale".<br>2. Inspect generated Payment Receipt dialog.<br>3. Click "Done". | Modal dismisses cleanly, cart resets, and user returns to parent directory. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent empty checkouts, unassigned sales, invalid coupons, and duplicate billing.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-NEG-01` | Empty Cart Checkout Prevention | POS drawer open with 0 items. | 1. Click "Open POS".<br>2. Attempt to click "Complete Sale" with empty cart. | "Complete Sale" button is disabled or alerts: `"Cart cannot be empty."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`order-negative-documentation.md`) |
| `TC-POS-NEG-02` | Checkout Without Selecting Member | Items added to POS cart. | 1. Add item to cart.<br>2. Leave member/customer unselected.<br>3. Click "Complete Sale". | System prompts user: `"Please select a member before completing checkout."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn_negative.spec.js`) |
| `TC-POS-NEG-03` | Expired or Invalid Discount Coupon | Navigated to POS cart. | 1. Apply coupon `EXPIRED100` or `INVALIDCODE`.<br>2. Click Apply. | Error message: `"Invalid or expired coupon code."` Cart total remains unchanged. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_negative.spec.js`) |
| `TC-POS-NEG-04` | Excess Discount Greater than Cart Total | Flat discount coupon ₹5,000. | 1. Apply to item priced at ₹3,000. | System caps discount to cart value or blocks coupon with warning. Cart total cannot be negative. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-NEG-05` | Applying Incompatible Service Coupon to Products | Coupon restricted to Personal Training. | 1. Add Product item to cart and attempt to apply coupon. | Validation blocks application: `"Coupon not valid for selected items."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Network Safety)

**Goal:** Verify network interruption idempotency, rapid double checkout, and inventory race conditions.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-EDGE-01` | Network Failure & Idempotent Checkout | POS checkout initiated. | 1. Click "Complete Sale".<br>2. Simulate network disconnect mid-flight.<br>3. Re-submit the transaction payload. | Server detects duplicate client transaction ID; prevents double-charging and returns existing order/invoice. | - [ ] Pass<br>- [ ] Fail | `Automated` (`order-edge-documentation.md`) |
| `TC-POS-EDGE-02` | Rapid Double-Click on "Complete Sale" | POS cart populated. | 1. Rapidly double-click "Complete Sale" button. | UI disables button on first click with loading state; only 1 transaction is processed. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-EDGE-03` | Cart Item Modification After Coupon Applied | Coupon applied to cart. | 1. Apply 10% coupon.<br>2. Remove an item or add a new item to cart. | Cart automatically recalculates discount and taxes in real-time. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-EDGE-04` | Simultaneous POS Sale on Last Inventory Unit | Product stock = 1 unit. | 1. Two POS terminals attempt checkout on last unit at same second. | Terminal 1 succeeds; Terminal 2 receives `"Item out of stock"` notification. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-POS-EDGE-05` | High-Value Transaction GST Precision | Cart total ₹5,00,000. | 1. Complete sale with multiple line items. | Tax amounts calculate with exact 2 decimal precision without floating point inaccuracies. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Sales & POS

1. **Page Objects:** `PosDrawer.js` and `OrdersPage.js`.
2. **Idempotency Testing:** Use Playwright's `page.route()` to intercept the first checkout request, abort the connection, retry the request with identical payload, and assert HTTP 200/cached resource.
