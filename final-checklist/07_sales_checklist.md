# 07 — Sales & Orders (POS) Manual & Automation QA Checklist

This checklist translates the ScoreFit Sales & Orders business specification (`docs/business-specification/07-sales.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/sales/orders`, `/sales/memberships`, `/sales/services`, `/sales/facility-bookings`, `/orders` (redirects). The POS is **not** a route: it is the `New Sale` dialog, opened with `Sell` on a member. There is no `/pos` page in the spec.
- **Coverage**: `New Sale` catalog tabs, item options, cart, discounts, payment modes and methods, Orders list, Order Summary Drawer, `Correct sale` entry point, role access, and duplicate-sale safety.
- **Related checklists**: payments and refunds in 08, invoice content and numbering in 09.

> **Test data safety:** Every completed sale creates a real order, invoice, payment, and entitlement in the shared workspace, and may send a push to the member. Use throwaway members, plans, and products. Never enable GST or change `/sales-access` on `Demogym` without agreement; use a throwaway workspace.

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

**Goal:** Verify that staff can sell every item type and find, read, and manage the resulting orders.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-POS-01` | POS Checkout with GST | Legacy | Throwaway workspace with a valid GSTIN and `Enable GST tax invoicing` ON; tax-exclusive ₹10,000 plan at 18%; member in the same state as the gym. | 1. Open `New Sale` for the member.<br>2. Add the plan and complete a full paid sale.<br>3. Open the invoice. | Tax is CGST + SGST totalling ₹1,800 and the payable total is ₹11,800. *(GST is OFF on `Demogym`, where no tax is added.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-02` | Flat and Percentage Discount | Live / Legacy | Item priced ₹1,000 in the cart; GST off. | 1. Set `Discount amount (₹)` to 100.<br>2. Switch to `Discount percent (%)` and enter 10. | Payable total is ₹900 in both cases. *(Uses the discount toggle. Coupon codes are covered by `TC-POS-NEG-03` and `EDGE-07`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-03` | Mixed Cart Checkout | Legacy | Active plan, service, saved charge, and a product with stock. | 1. Add one of each, with product quantity 2.<br>2. Complete a full paid sale.<br>3. Check the order, member profile, and product stock. | One order holds all items. Membership and service are created for the member, and stock drops by 2. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-04` | Cart Kept When Switching Tabs | Live / Derived | `New Sale` is open. | 1. Add an item from `Services`.<br>2. Switch to `Products` and add an item.<br>3. Review the cart. | Both items stay in the cart and the total is correct. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-05` | Open POS for the Correct Member | Live / Legacy | Several members exist. | 1. Search for a member on `/members`.<br>2. Click `Sell` on that row. | `New Sale` opens for that member and shows the member's name. *(The spec has no member search inside the POS; the member is chosen first.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`) |
| `TC-POS-POS-06` | Sale Confirmation and Close | Legacy / Derived | An item is in the cart. | 1. Complete the sale.<br>2. Check the confirmation.<br>3. Close it.<br>4. Open `New Sale` again for the same member. | Confirmation shows the member and item sold, and closes cleanly. The new cart is empty. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/posmanagement/postc1-salemembership.spec.js` checks the confirmation and close, not the empty cart) |
| `TC-POS-POS-07` | Catalog Tabs | Live | Signed in as `Admin`. | 1. Open `New Sale`.<br>2. Open each tab. | 6 tabs are shown: `Packages`, `Memberships`, `Services`, `Facilities`, `Products`, `Charges`. `Memberships` is selected by default. | - [ ] Pass<br>- [ ] Fail | `Pending` (the POS tests open only `Memberships` and `Services`) |
| `TC-POS-POS-08` | Sell a Membership, Full Paid | Live / Legacy | Throwaway member with no active membership; active plan. | 1. Open `New Sale` for the member.<br>2. Add a plan with start date `Auto`.<br>3. Keep `Full paid` and complete the sale.<br>4. Find the member on `/members`. | Sale completes with order completed, payment paid, and invoice paid. The member's status is `Active`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`; Admin, Manager, Receptionist) |
| `TC-POS-POS-09` | Sell a Service with Staff | Live / Legacy | Active service plan and active staff member. | 1. Open `New Sale` → `Services`.<br>2. Pick a service and choose `Staff *`.<br>3. Complete a full paid sale.<br>4. Open the member's session plans. | Confirmation shows the service and chosen staff name. The service appears as active on the member. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-saleserviceplan.spec.js`; Admin, Manager, Receptionist) |
| `TC-POS-POS-10` | Sell a Facility | Live / Legacy | Facility plan with a free unit. | 1. Open `New Sale` → `Facilities`.<br>2. Pick a plan, start date, and a free unit in the grid.<br>3. Complete the sale.<br>4. Open `/sales/facility-bookings`. | Rent and refundable deposit are shown separately. A booking for the chosen unit is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-11` | Sell a Product | Live / Legacy | Active product with known stock. | 1. Open `New Sale` → `Products`.<br>2. Add 1 unit and complete the sale.<br>3. Check the stock. | Order contains the product and stock drops by 1. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-12` | Sell a Saved Charge and `Custom Charge` | Live | At least one saved charge. | 1. Open `New Sale` → `Charges`.<br>2. Add a saved charge.<br>3. Add a `Custom Charge` with any amount.<br>4. Complete the sale. | Both charges appear on the order with the correct amounts. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-13` | Sell a Package | Live / Derived | At least one package is available. | 1. Open `New Sale` → `Packages`.<br>2. Add a package and complete the sale.<br>3. Check the order and member profile. | Package is sold at its shown price and the member receives what it contains. Record the actual behavior (see Open Question 1). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-14` | Partial Payment | Live / Legacy | Item priced ₹1,000 in the cart. | 1. Select `Partial`.<br>2. Enter 400 in `Amount (₹)`.<br>3. Complete the sale and open the order. | Checkout shows `Collecting now` ₹400 and `Balance due` ₹600. The order is saved as partially paid with ₹600 due. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SalesPage.js` can select `Partial`; no test does) |
| `TC-POS-POS-15` | Unpaid Sale | Live / Legacy | An item is in the cart. | 1. Select `Unpaid` and complete the sale.<br>2. Find the order on `/sales/orders`. | Order is saved as unpaid with the full amount due. No payment is recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-16` | Payment Method Picker | Live | Default method in `/sales-access` is `UPI`. | 1. Add an item.<br>2. Check the payment methods. | `UPI`, `Cash`, `Card`, and `Bank Transfer` are shown. `UPI` is selected by default. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-17` | Tag Filters | Live | Plans with different tags exist. | 1. Open `New Sale` → `Memberships`.<br>2. Select each tag, then `All`. | Only plans with the selected tag are listed. `All` lists every plan. *(Tags observed: `All`, `Membership`, `Rbac`, `Standard`. They depend on workspace data.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-18` | `Custom Date` Start | Live | Throwaway member; active plan. | 1. Select a plan.<br>2. Choose `Custom Date` and pick a future date.<br>3. Complete the sale and open the membership. | Membership starts on the chosen date. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-19` | Edit Cart Items | Live | A membership and a charge are in the cart. | 1. Use `Edit starts date` and `Edit ends date` on the membership.<br>2. Use `Remove item` on the charge. | New dates are shown. The charge is removed and the total updates. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-20` | Sale Notes | Live | An item is in the cart. | 1. Enter text in `Notes (optional)`.<br>2. Complete the sale and open the order. | The same note is shown on the order. | - [ ] Pass<br>- [ ] Fail | `Pending` (the POS tests fill in notes but do not check them afterwards) |
| `TC-POS-POS-21` | Sales Workspace Tabs | Live | Signed in as `Admin`. | 1. Open `/sales/orders`.<br>2. Switch to `Memberships`, `Services`, `Facilities`, and back to `Orders`. | Routes are `/sales/memberships`, `/sales/services`, `/sales/facility-bookings`, and `/sales/orders`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-22` | Legacy `/orders` Redirect | Live | Signed in as `Admin`. | 1. Open `/orders` directly. | User lands on `/sales/orders`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-23` | Order Status Filters | Live | Orders in several states. | 1. Open `/sales/orders`.<br>2. Select `Completed`, `Payment Due`, `Cancelled`, `Draft`, then `All`. | Only matching orders are listed. Any count shown on a filter matches its rows. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-24` | Order Period Filter | Live | Orders from today, this month, and earlier. | 1. Select `Today`, `This month`, then `All time`. | Only orders in the selected period are listed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-25` | Orders Table Columns and Sorting | Live | At least 3 orders on different dates. | 1. Check the column headers.<br>2. Sort by `DATE` both ways. | Columns are `ORDER`, `DATE`, `CUSTOMER`, `PAYMENT`, `AMOUNT`, `ITEMS`, `STATUS`, `ACTIONS`. Rows sort correctly by date. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-26` | Export Orders | Live / Derived | Orders are listed. | 1. Set a status and period filter.<br>2. Click `Export CSV`. | A readable CSV downloads and its values match the table. Record whether it follows the filters (see Open Question 6). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-27` | Order Summary Drawer | Live | At least one paid order. | 1. Click `View Details` on the order.<br>2. Check each section and action. | Drawer shows `View invoice`, `More actions`, `Open full page`, `Bill details`, `Payments`, `Order details`, and a WhatsApp link. Data matches the row. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-28` | Edit Order Notes | Live | Test order. | 1. Open the drawer → `More actions` → `Edit notes`.<br>2. Change the note and save.<br>3. Reopen the order. | New note is kept. Amounts, items, and status do not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-POS-29` | `Correct sale` from an Order | Live / Legacy | `Admin`; throwaway completed, paid order. | 1. On `/sales/orders`, open the order drawer.<br>2. Click `More actions` → `Correct sale`.<br>3. Complete the correction. | The sale is reversed and the drawer shows the refund. Full refund checks are in checklist 08 (`TC-PAY-POS-04`). | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/refundpermit/rtc1-refund.spec.js` does this from the Payments table, not from `/sales/orders`) |
| `TC-POS-POS-30` | `Open full page` | Live / Legacy | At least one order. | 1. Open the drawer.<br>2. Click `Open full page`. | The same order opens as a full page. *(Expected route `/orders/:id` is a legacy reference.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify that invalid sales, invalid amounts, and unauthorized users are blocked.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-NEG-01` | Empty Cart | Legacy | `New Sale` is open with no items. | 1. Try to complete the sale. | Sale cannot be completed and no order is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-02` | No Sale Without a Member | Live / Derived | Signed in as `Admin`. | 1. Look for any way to open `New Sale` without choosing a member. | The POS always opens for one named member. If it can open without one, checkout is blocked. *(There is no member field in the documented POS.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-03` | Invalid or Expired Coupon | Live / Derived | Item in the cart. A valid test of expiry needs a branch on the `Max` plan with an expired coupon. | 1. Enter an unknown code in `Coupon code` and click `Apply`.<br>2. Repeat with an expired code. | Coupon is rejected with a clear message. The total does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-04` | Discount Greater Than Subtotal | Legacy | Item priced ₹3,000 in the cart. | 1. Enter `Discount amount (₹)` 5000.<br>2. Try to complete the sale.<br>3. Repeat with `Discount percent (%)` 101. | Payable total never goes below ₹0. The discount is either rejected or limited to the subtotal (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-05` | Coupon Not Valid for the Item | Derived | `Max` plan branch; a coupon limited to one item type, if the product supports that. | 1. Add an item the coupon does not cover.<br>2. Apply the coupon. | Coupon is not applied and the total does not change. *(Coupon restrictions are not in the spec. Mark as not applicable if they do not exist.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-06` | Trainer Cannot Sell | Derived | Signed in as `Trainer`. | 1. Open `/members`.<br>2. Check the member row and member details. | `Sell` is not shown in either place. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/posmanagement/postc1-salemembership.spec.js`, `tests/posmanagement/postc1-saleserviceplan.spec.js`) |
| `TC-POS-NEG-07` | Trainer Opens Sales Directly | Derived | Signed in as `Trainer`. | 1. Open `/sales/orders` directly.<br>2. Repeat for `/sales/memberships`. | Access is blocked and no order data is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` (rule exists in `tests/data/permissions-matrix.js`; no test opens the route) |
| `TC-POS-NEG-08` | Service Without Staff | Live / Legacy | Service that requires staff. | 1. Select the service.<br>2. Leave `Staff *` empty.<br>3. Try to add it and complete the sale. | Sale is blocked until a staff member is chosen. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-09` | Inactive Catalog Items | Legacy | One inactive plan, service plan, facility plan, and product. | 1. Look for each item in `New Sale`.<br>2. Add an active item to the cart, make it inactive in another session, then complete the sale. | Inactive items cannot be sold. In step 2 no order is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-10` | Partial Amount Above Total | Legacy | Item priced ₹1,000 in the cart. | 1. Select `Partial` and enter 1001.<br>2. Try to complete the sale. | Sale is blocked. No order or payment is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-11` | Invalid Partial Amounts | Legacy / Derived | Item in the cart; `Partial` selected. | 1. Try blank, `0`, `-100`, and `abc` in `Amount (₹)`. | Each value is rejected. No payment is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-12` | No Standalone Cancel or Void | Live / Legacy | One paid and one unpaid test order. | 1. Open each order drawer and its `More actions`. | Only `Edit notes` and `Correct sale` are shown. A paid order cannot be cancelled without a refund. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-13` | Membership Required for a Service or Facility | Legacy | Service and facility plan set to require a membership; member without one. | 1. Try to sell each item to the member. | Both sales are blocked. *(For facilities the block may appear only after submitting.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-14` | No Price Override in the Cart | Live | An item is in the cart. | 1. Check the item controls. | Only `Remove item`, `Edit starts date`, and `Edit ends date` are available. The catalog price cannot be changed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-15` | Options Not Offered in the POS | Live | An item is in the cart. | 1. Check the payment and invoice options. | No cheque or other payment method, no online gateway, and no invoice mode choice are shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-NEG-16` | `Correct sale` Hidden for Other Roles | Derived | Signed in as `Manager`, then `Receptionist`; branch has an order. | 1. Open an Order Summary.<br>2. Open `More actions` if it is shown. | `Correct sale` is not available. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/refundpermit/rtc1-refund.spec.js`) |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Network Safety)

**Goal:** Verify duplicate protection, stock and unit conflicts, date handling, and known live defects.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-POS-EDGE-01` | Network Failure During Checkout | Legacy | Throwaway member; browser dev tools open. | 1. Complete the sale and go offline before the response arrives.<br>2. Go online and retry from the same dialog.<br>3. Check orders, payments, and the member. | Exactly one order, invoice, payment, and membership exist. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-02` | Rapid Double-Click on Checkout | Legacy | Item in the cart. | 1. Click the complete-sale button several times rapidly. | Only one order and one payment are created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-03` | Cart Changed After a Discount | Live / Derived | Two items in the cart with a 10% discount. | 1. Remove one item.<br>2. Add another item. | Discount and total recalculate after each change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-04` | Last Unit Sold Twice | Legacy | Throwaway product with stock 1; two sessions. | 1. Add the product to the cart in both sessions.<br>2. Complete both sales at the same time. | One sale succeeds. The other fails for insufficient stock (see checklist 12). Stock never goes below 0. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-05` | High-Value Sale | Derived | Items totalling ₹5,00,000 or more. | 1. Complete the sale.<br>2. Compare the POS, order, and invoice. | Totals are identical in all three places with no rounding drift. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-06` | Inactive Default Staff on a Service | Live | Service whose default staff member is inactive. | 1. Open `New Sale` → `Services`.<br>2. Select the service and check `Staff *`. | A staff name or an empty field should be shown. **Known defect:** a raw internal ID is shown, e.g. `tdyaTOiZ60cS3MZHwIHs`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-07` | Coupon Field on Growth Plan | Live | Branch on `Growth Plan`. | 1. Open `New Sale` and add an item.<br>2. Check the discount area.<br>3. Enter any code and click `Apply`. | **Known quirk:** `Coupon code` and `Apply` are shown although coupons need the `Max` plan. No discount should be given. Record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-08` | Renewal Before Expiry | Live / Legacy | Member with an active membership. | 1. Sell another plan with start date `Auto`. | POS shows `Starts after the current subscription`. The new membership is upcoming and dates do not overlap. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-09` | Backdated Membership | Legacy | Throwaway member; short plan. | 1. Sell the plan with a `Custom Date` far enough back that it has already ended. | Membership is created as expired and the member does not become active from it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-10` | Facility Deposit Is Not Billed | Live | Facility plan with rent and deposit. | 1. Select the plan and add it to the cart.<br>2. Check the total. | Only rent is billed. The deposit is marked `not billed`. Observed example: rent ₹400, deposit ₹40, so the total is ₹400. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-11` | Facility Unit Already Taken | Legacy | One free unit; two sessions. | 1. Select the same unit and dates for two members.<br>2. Complete both sales. | Only one booking is created for the unit. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-12` | Two Services with Different Staff | Legacy | Two service plans and two active staff. | 1. Add both services with different staff.<br>2. Complete the sale and open the member. | Both services are created, each with its own staff member. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-13` | 100% Discount | Derived | Item in the cart. | 1. Set `Discount percent (%)` to 100.<br>2. Try to complete the sale. | Total is ₹0. The sale is either completed cleanly or blocked with a clear message. Record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-14` | Charge Gives No Access | Legacy | Member with no active items. | 1. Sell only a charge to the member. | Order is created. The member gets no membership or service and does not become active. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-POS-EDGE-15` | Sale Stays in Its Branch | Derived | User with access to two branches. | 1. Complete a sale in one branch.<br>2. Switch branch and open `/sales/orders`. | The order is listed only in the branch where it was sold. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw staff ID in POS | A service with inactive default staff shows an internal ID. It also appears on the invoice. | `TC-POS-EDGE-06` | - [ ] |
| Coupon field on Growth Plan | `Coupon code` and `Apply` are shown although coupons need the `Max` plan. | `TC-POS-EDGE-07` | - [ ] |
| No price override | The cart has no price change or reason field. | `TC-POS-NEG-14` | - [ ] |
| No online gateway | Payments are recorded manually. | `TC-POS-NEG-15` | - [ ] |
| No item-level discount | Discounts apply to the whole order (legacy code reference). | `TC-POS-POS-02` | - [ ] |
| Offers not used at the POS | Catalog prices are used even when an offer exists (legacy code reference). | `TC-POS-POS-08` | - [ ] |
| Late facility membership check | The POS does not pre-check the membership requirement for facilities (legacy code reference). | `TC-POS-NEG-13` | - [ ] |

### Open Questions for the Product Team
1. **Packages:** What can a package contain, and what should the member receive after buying one? The spec only confirms that the tab exists. (`TC-POS-POS-13`)
2. **Coupons:** Should `Coupon code` be hidden below the `Max` plan? What are the coupon rules and messages? (`TC-POS-NEG-03`, `NEG-05`, `EDGE-07`)
3. **Excess discount:** The spec says both that a discount is limited to the subtotal and that it causes an error. Which is correct? (`TC-POS-NEG-04`)
4. **Unpaid orders:** The spec marks unpaid sales as completed orders. Should they appear under `Completed`, `Payment Due`, or both? (`TC-POS-POS-15`, `POS-23`)
5. **Status after correction:** Does a fully refunded order stay `Completed` or move to `Cancelled` on `/sales/orders`? (`TC-POS-POS-29`)
6. **CSV export:** Should the file follow the active filters, and which columns must it contain? (`TC-POS-POS-26`)
7. **Role access:** Only `Admin` was audited. The test data says `Receptionist` can sell but has no Sales access, yet does not list `/sales` as blocked. What should a `Receptionist` see on `/sales/orders`? (`TC-POS-NEG-07`)
8. **Validation messages:** What is the approved wording for an empty cart, missing staff, invalid amounts, and excess discount? (`TC-POS-NEG-01`, `NEG-04`, `NEG-08`, `NEG-10`, `NEG-11`)
9. **GST and discounts:** Is GST calculated before or after the order discount? (`TC-POS-POS-01`, `POS-02`)

---

## 5. Playwright Automation Guidelines: Sales & POS

### Current state
- `tests/posmanagement/postc1-salemembership.spec.js` and `tests/posmanagement/postc1-saleserviceplan.spec.js` sell one item, full paid, as Admin, Manager, and Receptionist in 3 branches. They also check that Trainer has no `Sell` button.
- `tests/refundpermit/rtc1-refund.spec.js` covers `Correct sale` from the Payments table.
- Both POS specs request `Cash` but do not assert the saved payment method.
- `pages/SalesPage.js` holds the `New Sale` locators and checkout methods. `pages/OrdersPage.js` covers `/sales/orders`, but no test uses it.
- `tests/api/rbac-endpoints.spec.js` calls `/api/v1/orders`. The spec does not list that endpoint, so it is not evidence for any case here.

### Guidelines
1. **Test data:** The current specs reuse an existing member and create real sales on every run. Create a dedicated member for new tests.
2. **Reuse checkout:** Use `sellMembershipInPos()` and `sellServiceInPos()`. Both accept `Full paid`, `Partial`, and `Unpaid`, but have no input for the partial amount; add one for `TC-POS-POS-14`.
3. **Avoid silent skips:** The checkout helper skips a payment option if its button is not visible. Assert that the option is selected before completing the sale.
4. **Labels from code:** Button names such as `Complete Sale` and `Done` come from `pages/SalesPage.js`, not the spec. Confirm them when a locator fails.
5. **Idempotency:** For `TC-POS-EDGE-01`, use `page.route()` to let the first checkout request reach the server but drop its response. Then retry in the UI and assert there is one order. Aborting the request before it is sent does not test duplicates.
6. **Counts:** Never hard-code filter counts. Compare them with the table.
7. **Branch changes:** Admin tests switch the active branch on a shared account. Keep one worker, as configured.
8. **Verify `OrdersPage.js` first:** It looks for filters as buttons, while the newer payments page object uses radios. Check the locators against the live page.

### Suggested automation order
1. `TC-POS-POS-14`, `POS-15`, `NEG-08`, `NEG-10`, `NEG-11` — payment modes and validation
2. `TC-POS-POS-07`, `POS-16`, `POS-19`, `NEG-14`, `NEG-15`, `EDGE-07` — POS content; no sale needs to be completed
3. `TC-POS-POS-21` to `POS-27`, `NEG-07` — Orders page and access; mostly read-only
4. `TC-POS-EDGE-01`, `EDGE-02`, `EDGE-04` — duplicate and stock safety

### Execution Commands
```bash
# List the tests without running them
npx playwright test tests/posmanagement --project=all-branches --list --reporter=list

# Run both POS suites (creates real sales in the shared workspace)
npx playwright test tests/posmanagement --project=all-branches

# Run only the Trainer restriction checks (creates no sales)
npx playwright test tests/posmanagement --project=all-branches --grep "@rbac-restriction"
```

> Shortcut: `npm run test:sales` runs both POS sale tests. There is no separate Orders spec yet.
