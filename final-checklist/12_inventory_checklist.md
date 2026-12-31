# 12 — Inventory Manual & Automation QA Checklist

This checklist translates the ScoreFit Inventory (Stock) business specification (`docs/business-specification/12-inventory.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

> **Test case IDs:** Checklist 09 (Invoices) also uses the `TC-INV-` prefix. Always quote the module number with these IDs, e.g. `12 / TC-INV-POS-01`.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/products/inventory` (default view of `/products`), `/products/receive-stock`, `/products/movements`
- **Coverage**: Stock balances, `Add stock`, `Adjust stock` (`Add`, `Remove`, `Set count`), movement history, sale and refund effects on stock, average cost, low stock, and role permissions.
- **Covered elsewhere**: Product, category, brand, and supplier setup is in checklist 11. Product reports are in checklist 15.

> **Test data:** Stock receipts cannot be voided and movements cannot be deleted. Use a throwaway product (e.g. `QA-Stock-01`) with a known count and cost. Sales and refunds create real orders and payments in the test workspace, so use a test member.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that stock can be received, adjusted, sold, returned, and traced.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-POS-01` | Receive Stock (`Add stock` Dialog) | Live / Legacy | Throwaway product with a stock of `10`. | 1. On `/products/inventory`, click `Add stock` on the product row.<br>2. Set `QUANTITY` to `50` and enter `COST / UNIT`.<br>3. Optionally choose a `Supplier` and enter a `Bill no.`.<br>4. Submit. | `ON HAND` changes from `10` to `60`. A `Purchase` row with `+50` appears on `/products/movements`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-02` | Stock Falls After a POS Sale | Live / Legacy | Tracked throwaway product with a stock of `60`; test member. | 1. Sell 3 units in `New Sale` → `Products`.<br>2. Check `/products/inventory` and `/products/movements`. | `ON HAND` changes to `57`. A `Sale` row shows the product, the member, and `-3`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-03` | Remove Damaged Stock (`Adjust stock`) | Live / Legacy | Throwaway product with a stock of `57`. | 1. Click `Adjust stock` on the row.<br>2. Keep the default `Remove` mode.<br>3. Enter `Quantity` `2`, choose `Damaged`, and submit. | `ON HAND` changes to `55`. The change is listed on `/products/movements` with its reason. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-04` | Low-Stock Signal | Live / Legacy | Throwaway product with `Low-stock alert` set to `5` and a stock of `6`. | 1. Remove 1 unit with `Adjust stock`.<br>2. Check `SIGNAL`, the Dashboard `Low Stock` card, and `/reports/products` → `Low-stock watchlist`. | `SIGNAL` changes to show low stock and the product appears on the `Low Stock` card. The report may lag. *(No push or scheduled alert is sent; the former notification step was removed.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-05` | Inventory Page Content | Live | At least one product exists. | 1. Open `/products/inventory`. | Table shows the image, `PRODUCT`, `VARIANT`, `SELLABLE`, `ON HAND`, `AVG COST`, `STOCK VALUE`, `SIGNAL`, and `ACTIONS` with `Add stock` and `Adjust stock`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-06` | `Add stock` Defaults and Preview | Live | Product was received before at a known cost. | 1. Open `Add stock` for the product.<br>2. Change `QUANTITY` and `COST / UNIT`. | `QUANTITY` starts at `1`. `COST / UNIT` is prefilled with the last cost and a hint such as `Last paid ₹450`. The preview (e.g. `In stock 999 → 1000`) and `TOTAL` update with each change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-07` | Receive Several Products Together | Live / Legacy | Two throwaway products. | 1. Open `Add stock`.<br>2. Use `Find a product` to add both products.<br>3. Set a different quantity and cost on each line, then submit. | Both balances increase by their own quantity. Each product has its own `Purchase` movement. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-08` | Receive Stock from the Full Page | Live / Legacy | Throwaway product exists. | 1. Open `/products/receive-stock`.<br>2. Check the fields.<br>3. Add a product, set a quantity, and submit. | Page has the same fields as the `Add stock` dialog and updates stock in the same way. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-09` | Optional Receipt Details | Live / Derived | `Add stock` is open; a throwaway supplier exists. | 1. Choose a `Supplier` and enter a `Bill no.`.<br>2. Expand `Received today` and pick an earlier date.<br>3. Expand `Add note` and enter a note.<br>4. Submit. | Receipt is accepted. Record where the date, bill number, and note can be viewed afterwards (see Open Question 5). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-10` | Remove a Receipt Line | Live | `Add stock` is open with two products. | 1. Click `Remove` on one line.<br>2. Submit. | `TOTAL` excludes the removed line. Only the remaining product's stock changes. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-11` | Increase Stock with `Adjust stock` | Live / Legacy | Throwaway product with a stock of `10`. | 1. Open `Adjust stock` and select `Add`.<br>2. Enter `Quantity` `5`, choose `Entry error`, and submit. | `ON HAND` changes to `15`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-12` | Set an Exact Count | Live / Legacy | Throwaway product with a stock of `15`. | 1. Open `Adjust stock` and select `Set count`.<br>2. Check the default `Reason`.<br>3. Enter `12` in `Counted on shelf` and submit. | `Reason` defaults to `Physical count`. `ON HAND` becomes `12`, not `27`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-13` | `Adjust stock` Dialog Content | Live | On `/products/inventory`. | 1. Click `Adjust stock` on a row. | Shows the `Variant` field, a summary starting `In stock:` with `Avg cost`, and the modes `Add`, `Remove`, and `Set count`. `Remove` is selected by default. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-14` | Adjustment Reasons per Mode | Live | `Adjust stock` is open. | 1. Open the `Reason` list in `Remove`.<br>2. Open it in `Add`. | `Remove` has 10 reasons: `Entry error`, `Physical count`, `Damaged`, `Expired`, `Lost / theft`, `Dispute (note required)`, `Return to supplier`, `Internal use`, `Sold outside system`, `Other (note required)`. `Add` has 4: `Entry error`, `Physical count`, `Dispute (note required)`, `Other (note required)`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-15` | Movements Page Content | Live | At least one movement this month. | 1. Open `/products/movements`. | Table shows the image, `WHEN`, `TYPE`, `PRODUCT`, `MEMBER`, `QTY Δ`, `TOTAL`, and `REASON`. `This month` is selected by default. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-16` | Movement Period and Search | Live / Derived | Movements exist today and in earlier periods. | 1. Select `Today`, `Last 7 days`, `This month`, `Last 30 days`, and `Last 90 days` in turn.<br>2. Type a product name in `Search movement...`. | Only movements inside the selected period are listed. Search narrows the list to matching rows. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-17` | Member Link on a Sale Movement | Live / Derived | A `Sale` movement with a member exists. | 1. Click the name in the `MEMBER` column. | The correct member record opens. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-18` | Refund with Restock | Legacy | Completed test sale of 2 units of a tracked product. | 1. Refund the sale in full and choose to restock (see checklist 08).<br>2. Check the stock and the movements. | `ON HAND` increases by 2. A `Return` movement shows `+2`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-POS-19` | Average Cost and Stock Value After Receiving | Legacy | Throwaway product with 10 units at an average cost of `₹100`. | 1. Receive 10 units at `₹200`.<br>2. Check `AVG COST` and `STOCK VALUE`. | `AVG COST` becomes `₹150`. `STOCK VALUE` becomes `₹3,000` (20 × ₹150). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Verify that invalid quantities, missing notes, and unauthorized changes are blocked.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-NEG-01` | Remove More Than Available | Legacy / Derived | Throwaway product with a stock of `10`. | 1. Open `Adjust stock` in `Remove` mode.<br>2. Enter `15`, choose a reason, and submit. | Adjustment is blocked and stock stays at `10`. Stock never becomes negative. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-02` | Unauthorized Stock Change | Derived | Signed in as `Receptionist`, then `Trainer`. | 1. Check the sidebar for Products.<br>2. Open `/products/inventory` and `/products/receive-stock` directly. | No stock data or stock actions are available. *(Expectation comes from `tests/data/permissions-matrix.js`; see Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-03` | Missing Adjustment Reason or Note | Live / Derived | `Adjust stock` is open with a valid quantity. | 1. Submit without a reason, if the field can be left empty.<br>2. Choose `Dispute (note required)`, leave `Note` blank, and submit.<br>3. Repeat with `Other (note required)`.<br>4. Repeat steps 2–3 in `Add` mode. | Each submission is blocked until the missing value is entered. Stock does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-04` | Invalid Receipt Quantity | Legacy | `Add stock` is open with one product. | 1. Set `QUANTITY` to `0`, then `-5`, and try to submit. | Receipt is blocked. No stock change and no movement. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-05` | Negative Unit Cost | Legacy | `Add stock` is open with one product. | 1. Enter `-10` in `COST / UNIT` and try to submit. | Receipt is blocked. Average cost does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-06` | Receipt with No Product | Derived | `/products/receive-stock` is open. | 1. Leave the product list empty and try to submit. | Submission is blocked. No movement is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-07` | Invalid Adjustment Quantity | Derived | `Adjust stock` is open. | 1. In `Remove` and `Add`, enter `0`, then `-3`, and try to submit.<br>2. In `Set count`, enter `-1` and try to submit. | Every submission is blocked and stock does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-08` | Sell More Than Available | Legacy | Tracked throwaway product with a stock of `2`; test member. | 1. Try to sell 3 units in `New Sale`. | Sale is not completed. Stock stays at `2` and no payment is recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-09` | Refund Without Restock | Legacy | Completed test sale of a tracked product. | 1. Refund the sale and choose not to restock (see checklist 08). | Stock does not change and no `Return` movement is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-NEG-10` | Close a Stock Dialog Without Submitting | Derived | On `/products/inventory`. | 1. Fill `Add stock`, then close it.<br>2. Repeat with `Adjust stock`. | Stock and movements do not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify simultaneous changes, stock boundaries, untracked products, and controls that are intentionally missing.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INV-EDGE-01` | Two Sales Compete for the Last Units | Legacy | Tracked throwaway product with a stock of `2`; two sessions. | 1. Prepare a sale of 2 units in each session.<br>2. Complete both at the same time. | One sale succeeds and the other is rejected. Stock ends at `0`, never below. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-02` | No Batch or Expiry Tracking | Live | `Add stock` is open. | 1. Check all fields, then repeat on `/products/receive-stock`. | There are no batch, expiry, tax, discount, or payment-status fields. *(The former batch-by-expiry deduction does not exist; cost uses a weighted average.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-03` | Connection Lost While Saving | Legacy / Derived | `Adjust stock` is filled; note the current stock. | 1. Set the browser to offline and submit.<br>2. Go back online and reload. | Either both the stock and its movement are saved, or neither is. The change is never applied twice. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-04` | Remove All Stock | Derived | Throwaway product with a stock of `5`. | 1. Remove exactly `5` with `Adjust stock`. | Adjustment is accepted. `ON HAND` becomes `0`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-05` | Set Count to Zero | Derived | Throwaway product with stock. | 1. In `Set count`, enter `0` and submit. | Adjustment is accepted. `ON HAND` and `STOCK VALUE` become `0`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-06` | Set Count to the Current Value | Derived | Throwaway product with a stock of `12`. | 1. In `Set count`, enter `12` and submit. | Stock stays at `12`. Record whether a zero-change movement is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-07` | Untracked Product | Legacy | Throwaway product with `Track stock` off; test member. | 1. Sell 1 unit, then refund it. | Sale and refund complete with no stock change and no movement. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-08` | Low-Stock Boundary | Legacy | Throwaway product with `Low-stock alert` set to `5`. | 1. Set the count to `6`, `5`, and `4` in turn and check `SIGNAL`. | Not low at `6`. Low at `5` and `4`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-09` | Average Cost Does Not Change on Sale or Return | Legacy | Throwaway product with a known `AVG COST`. | 1. Sell 1 unit and check `AVG COST`.<br>2. Refund it with restock and check again. | `AVG COST` stays the same both times. `STOCK VALUE` follows the quantity. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-10` | Rapid Double-Click on Submit | Derived | `Add stock` is filled with a quantity of `1`. | 1. Click the submit button several times rapidly. | Stock increases by 1 only and one movement is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-11` | Controls That Should Not Be Present | Live | Signed in as `Admin`. | 1. Check `/products/inventory` for export and void.<br>2. Check `/products/movements` for export, void, and a movement-type filter. | None of these controls exist. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-12` | Movements Are Read-Only | Live / Legacy | At least one movement exists. | 1. Look for edit or delete actions on `/products/movements`. | Movements cannot be edited or deleted. Corrections are made with `Adjust stock`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-13` | Decimal and Very Large Quantities | Derived | `Add stock` is open for a throwaway product. | 1. Enter `1.5` as `QUANTITY`.<br>2. Enter `9999999`. | Values are accepted or blocked clearly. Preview and `TOTAL` never show an error value or break the layout. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INV-EDGE-14` | Branch Isolation | Legacy | `Admin` with access to two branches. | 1. Change stock in one branch.<br>2. Switch branch and check Inventory and Movements. | The other branch's stock and movements do not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| No CSV export | Neither Inventory nor Movements can be exported. | `TC-INV-EDGE-11` | - [ ] |
| No movement-type filter | Movements has only search and period options. | `TC-INV-EDGE-11` | - [ ] |
| No receipt void | A wrong receipt must be corrected with `Adjust stock`. | `TC-INV-EDGE-11` | - [ ] |
| Limited receipt fields | No tax, discount, batch, expiry, or payment status. | `TC-INV-EDGE-02` | - [ ] |
| No low-stock push alert | Low stock is shown in the UI only (legacy code reference). | `TC-INV-POS-04` | - [ ] |
| No reservations, branch transfers, or opening-stock screen | Not available to users (legacy code reference). | — | - [ ] |
| Return keeps the current cost | Average cost is not recalculated on a return (legacy code reference). | `TC-INV-EDGE-09` | - [ ] |

### Open Questions for the Product Team
1. **Adjustment type label:** Only `Sale`, `Purchase`, and `Return` were seen under `TYPE`. What label should an adjustment show? (`TC-INV-POS-03`, `POS-11`, `POS-12`)
2. **`SIGNAL` values:** What are the exact labels for normal, low, and out of stock? (`TC-INV-POS-04`, `EDGE-08`)
3. **Validation wording:** What are the approved messages for too much stock removed, a missing note, invalid quantity, and insufficient stock at POS? (`TC-INV-NEG-01`, `NEG-03`, `NEG-04`, `NEG-08`)
4. **Role access:** The spec does not list inventory access per role. The test matrix allows `Admin` and `Manager`, and blocks `Receptionist` and `Trainer`. Is that correct, and may a `Manager` adjust stock? (`TC-INV-NEG-02`)
5. **Receipt history:** Where can staff see a past receipt's supplier, bill number, date, and note? (`TC-INV-POS-09`)
6. **`Set count` reasons:** Which reasons are offered besides `Physical count`, and is a note required for `Dispute` and `Other` in this mode? (`TC-INV-POS-12`)

---

## 5. Playwright Automation Guidelines: Inventory

### Current state
- There are no inventory specs in this repository. The existing POS specs sell memberships and service plans, not products.
- `ProductsPage` in `pages/ProductsPage.js` has locators for the Inventory page and `Add stock`, but no test uses it.
- It has no locators for `Adjust stock`, `/products/receive-stock`, or the Movements table.

### Guidelines
1. **Update the `Add stock` locators:** The page object looks for a receipt date, "unit cost", a variant field, and an "Add line" button. The spec lists `Received today`, `COST / UNIT`, and `Find a product` instead. Check each one against the live dialog.
2. **Select the product:** `addStock()` does not choose a product or supplier. Open it from the correct row, or add a product step.
3. **Row actions:** Click `Add stock` inside the product's row. The current page-level locator can match several buttons.
4. **Assert before and after:** Read `ON HAND` first, make the change, then assert the new value and the matching movement row.
5. **Own your data:** Create a product per run and never depend on shared stock counts.
6. **Period filter:** Select `Today` on Movements to keep results small and stable.
7. **Session and branch:** Use `authenticateSession()` from `tests/support/auth-helper.js` and `BranchPage.ensureBranch()` before changing stock.
8. **Legacy scenarios:** Confirm `Legacy` behavior manually before automating it.

### Suggested automation order
1. `TC-INV-POS-05`, `POS-13`, `POS-14`, `POS-15`, `EDGE-02`, `EDGE-11` — read-only checks
2. `TC-INV-POS-01`, `POS-03`, `POS-06`, `POS-11`, `POS-12`, `NEG-03` — receiving and adjusting stock
3. `TC-INV-POS-02`, `NEG-08`, `POS-18` — sale and refund effects

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> There is no inventory test to run yet. Once a spec is added under `tests/`, run it by its path with `--project=all-branches`.
