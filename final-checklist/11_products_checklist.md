# 11 — Products Manual & Automation QA Checklist

This checklist translates the ScoreFit Products (Catalog) business specification (`docs/business-specification/11-products.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/products` (redirects to `/products/inventory`), `/products/catalog`, `/products/suppliers`
- **Coverage**: Product create, edit, and delete, default looks and photos, `More options` fields, Categories, Brands, Suppliers, POS sellability, plan access, and role permissions.
- **Covered elsewhere**: Stock balances, `Add stock`, `Adjust stock`, and movements are in checklist 12. Product reports are in checklist 15.

> **Test data:** Deleting a product is documented as permanent. Create throwaway products, categories, brands, and suppliers with a clear prefix (e.g. `QA-`), and never edit or delete the shared `Demogym` catalog.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | A test in this repository performs and checks the scenario. |
| | `Partial` | A test covers only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that the catalog, categories, brands, and suppliers can be managed with valid data.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-POS-01` | Create Valid Product | Live / Legacy | `Admin` on `/products/catalog` → `Products`. | 1. Click `Add product`.<br>2. Enter `Product name`, `Selling price`, `Category`, and `Brand`.<br>3. Save. | Product is created and appears in the catalog with the entered price. *(There is no stock field in this dialog; add stock afterwards using checklist 12.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc2-product-crud.spec.js`) |
| `TC-PROD-POS-02` | Edit Existing Product | Live / Legacy | Throwaway product exists. | 1. Click `Edit` on its row.<br>2. Change the name and selling price, then save.<br>3. Open `New Sale` for a test member → `Products`. | Catalog shows the new values. POS shows the same name and price. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc2-product-crud.spec.js`) |
| `TC-PROD-POS-03` | Stock Is Managed from Inventory | Live | Throwaway product exists. | 1. On `/products/catalog`, check the row actions.<br>2. Open `/products/inventory` and find the product. | Catalog rows offer only `Edit` and `Delete`. `Add stock` and `Adjust stock` are on the Inventory row. *(Stock is no longer added from the catalog; see checklist 12.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-04` | Delete Product | Live / Legacy | Throwaway product with no sales. | 1. Click `Delete` on its row and confirm.<br>2. Reload the page. | Product is gone from the catalog and stays gone. Deletion is permanent, not an archive (see Open Question 1). | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc2-product-crud.spec.js`) |
| `TC-PROD-POS-05` | Product Photo Upload and Removal | Live / Legacy | `Add product` dialog is open. | 1. Click `Change Photo` and choose an image.<br>2. Fill the required fields and save.<br>3. Click `Edit`, then `Remove Photo`, and save. | The uploaded image shows on the catalog row. After removal, the uploaded image is no longer shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-06` | Browse by Products, Categories, and Brands | Live | On `/products/catalog`. | 1. Open the `Products`, `Categories`, and `Brands` sub-tabs in turn.<br>2. Compare each count with the number of rows. | Each sub-tab shows its own list and a matching count (`Products 9`, `Categories 7`, `Brands 7` at audit time). *(The former category and in-stock filters are not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-07` | Workspace Views and Default Landing | Live | Signed in as `Admin`. | 1. Open `/products`.<br>2. Switch between the four top views. | `/products` redirects to `/products/inventory`. Views are `Inventory`, `Catalog`, `Suppliers`, and `Movements`, and each one opens its own page. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-08` | Catalog Table Columns | Live | At least one product exists. | 1. Open `/products/catalog` → `Products`. | Table shows the image, `PRODUCT`, `PRICE`, `SKU`, `STATUS`, and `ACTIONS` with `Edit` and `Delete`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-09` | `Add product` Dialog Content | Live | On `/products/catalog`. | 1. Click `Add product`.<br>2. Expand `More options`. | Main fields: photo controls, `Product name *`, `Selling price *`, `Category *`, `Brand *`, `Low-stock alert`. `More options` shows `SKU`, `Barcode`, `HSN code`, `Description`, and `Track stock`, which is **ON** by default. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-10` | Default Look Presets | Live | `Add product` dialog is open. | 1. Select each preset in turn.<br>2. Save a product using one preset. | 6 presets are available: `Protein`, `Apparel`, `Bottle`, `Snacks`, `Gear`, `Generic`. The saved product shows the chosen look. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/productmanagement/prtc3-product-functional.spec.js` checks that 6 looks are shown and saves with one) |
| `TC-PROD-POS-11` | Save All Optional Fields | Live / Derived | `Add product` dialog is open. | 1. Fill the required fields plus `Low-stock alert`, `SKU`, `Barcode`, `HSN code`, and `Description`.<br>2. Save, then reopen with `Edit`. | Every value is kept. `SKU` also shows in the catalog table. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-12` | Add Category and Brand While Creating a Product | Live / Derived | `Add product` dialog is open. | 1. Type a new name in `Category` and add it.<br>2. Repeat for `Brand`.<br>3. Save the product and open the `Categories` and `Brands` sub-tabs. | Both fields accept a typed new value. The new category and brand are listed in their sub-tabs. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-13` | Create Category | Live | On `Categories` sub-tab. | 1. Open the `Create Category` dialog.<br>2. Check the default `Sort order`.<br>3. Enter a `Category name` and save. | `Sort order` defaults to `0`. Category is listed and can be selected in `Add product`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-POS-14` | Create Brand | Live | On `Brands` sub-tab. | 1. Open the `Create Brand` dialog.<br>2. Enter `Brand name` and `Description`, then save. | Brand is listed and can be selected in `Add product`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-POS-15` | Create Supplier | Live | On `/products/suppliers`. | 1. Click `Create Supplier`.<br>2. Fill `Supplier name`, `Contact person`, `Phone`, `Email`, `GSTIN`, `Address`, and `Notes`.<br>3. Save. | `Phone` shows the `+91` prefix. Supplier is listed under `SUPPLIER`, `PHONE`, `EMAIL`, `STATUS`, and `ACTIONS`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-POS-16` | Edit and Delete Supplier | Live / Derived | Throwaway supplier not used on any stock receipt. | 1. Click `Edit`, change the phone, and save.<br>2. Click `Delete` and confirm. | The change shows in the list. After deletion the supplier is gone and cannot be selected in `Add stock`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-POS-17` | New Product Has One `Default` Variant | Live / Legacy | Throwaway product was just created. | 1. Open `/products/inventory` and find the product. | Exactly one row exists for the product and `VARIANT` shows `Default`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-POS-18` | New Product Is Available at POS | Live / Legacy | Throwaway product with stock; test member exists. | 1. Open `/members` and click `Sell` on the test member.<br>2. Open the `Products` tab. | The product is listed with the catalog price. Close the dialog without completing the sale. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-19` | Access on `Growth Plan` | Live | `Admin` on a `Growth Plan` branch. | 1. Open `/products/catalog` and `/products/suppliers`. | Both pages load with no upgrade prompt. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc1-product-rbac.spec.js`) |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Verify required fields, invalid values, and role restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-NEG-01` | Duplicate SKU or Barcode | Derived | Throwaway product with a known `SKU` and `Barcode` exists. | 1. Create a second product with the same `SKU`.<br>2. Repeat with the same `Barcode`. | No uniqueness rule is documented. Record whether the save is blocked or allowed (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/productmanagement/prtc3-product-functional.spec.js` checks SKU only) |
| `TC-PROD-NEG-02` | Zero, Negative, or Non-Numeric Price | Derived | `Add product` dialog is open with other required fields filled. | 1. Enter `-150` as `Selling price` and try to save.<br>2. Repeat with `0` and `abc`. | None of them is saved. `0` and `-150` show `Enter a price above ₹0`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc4-product-boundary.spec.js`) |
| `TC-PROD-NEG-03` | Missing Required Product Fields | Live | `Add product` dialog is open. | 1. Fill all required fields except `Product name` and try to save.<br>2. Repeat, leaving out only `Selling price`, `Category`, then `Brand`. | Each save is blocked and the missing field is indicated. No product is created. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-NEG-04` | Category or Brand Without a Name | Legacy | `Create Category` dialog, then `Create Brand` dialog. | 1. Leave the name blank and try to save. | Save is blocked and nothing is added to the list. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-NEG-05` | Supplier Without a Name | Legacy | `Create Supplier` dialog is open. | 1. Fill only `Phone` and try to save. | Save is blocked and no supplier is created. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-NEG-06` | Invalid Supplier Contact Details | Derived | `Create Supplier` dialog is open with a valid name. | 1. Enter `user@` as `Email`.<br>2. Enter a 3-digit `Phone`.<br>3. Enter `ABC123` as `GSTIN`.<br>4. Try to save after each. | Invalid values are rejected. The spec defines no format rules, so record any value that is accepted (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc5-category-brand-supplier.spec.js`) |
| `TC-PROD-NEG-07` | Cancel Product Deletion | Derived | Throwaway product exists. | 1. Click `Delete` on its row.<br>2. Cancel the confirmation. | Product stays in the catalog unchanged. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-NEG-08` | Close `Add product` Without Saving | Derived | `Add product` dialog is open. | 1. Fill all fields.<br>2. Close or cancel the dialog. | No product is created and the `Products` count does not change. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-NEG-09` | Unsupported File as Product Photo | Derived | `Add product` dialog is open. | 1. Click `Change Photo` and choose a `.pdf` or `.txt` file. | The file is rejected and the form stays usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-10` | `Trainer` Cannot Open Products; `Receptionist` Is View Only | Derived | Signed in as each role. | 1. Check the sidebar for Products.<br>2. Open `/products/catalog` directly. | `Trainer`: Products is not in the sidebar and `/unauthorized` opens. `Receptionist`: catalog is listed without `Add Product`, `Edit`, or `Delete`, and `Suppliers` is blocked. *(Confirmed live on `2027-01-01`.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc1-product-rbac.spec.js`) |
| `TC-PROD-NEG-11` | `Manager` Can Add and Edit but Not Delete | Derived | Signed in as `Manager`; throwaway product exists. | 1. Open `/products/catalog`.<br>2. Check `Add product`, `Edit`, and `Delete`. | `Add product` and `Edit` work. `Delete` is not available. *(Confirmed live on `2027-01-01`.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc2-product-crud.spec.js`) |
| `TC-PROD-NEG-12` | Signed-Out Access | Derived | Signed out. | 1. Open `/products/catalog` directly. | User is redirected to `/signin` and no catalog data is shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc1-product-rbac.spec.js`) |

---

## 3. Edge Case Checklist (Boundaries & Data Integrity)

**Goal:** Verify unusual input, links to past sales, sellability, and fields that are intentionally missing.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-EDGE-01` | Product Name with Unicode, Emoji, and Script | Derived | `Add product` dialog is open. | 1. Save a product named `QA Protein 🥛 100% (Vanilla) & Co'`.<br>2. Save another named `<script>alert(1)</script>`.<br>3. Check the catalog and the POS `Products` tab. | Names show as plain text in both places. No script runs and the layout does not break. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-EDGE-02` | Delete a Product Used in a Past Sale | Legacy / Derived | Throwaway product already sold on a test order. | 1. Delete the product.<br>2. Open the past order and its invoice.<br>3. Check the POS `Products` tab. | Order and invoice still show the product name and amount. The product is no longer sellable at POS. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-03` | Very Long Description and Name | Derived | `Add product` dialog is open. | 1. Enter a 1,000-character `Description` and a 200-character `Product name`.<br>2. Save and check the catalog. | Values are saved in full or clearly limited. The table and dialog stay readable. *(No length limit is documented.)* | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc4-product-boundary.spec.js`) |
| `TC-PROD-EDGE-04` | Fields That Should Not Be in `Add product` | Live | `Add product` dialog is open. | 1. Expand `More options`.<br>2. Check all fields. | There is no variant editor, status picker, GST/tax `%` rate, MRP, or cost price field. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-EDGE-05` | HSN Code Guidance | Live | `More options` is expanded. | 1. Read the helper text under `HSN code`. | Shows `Needed to sell this product on a GST tax invoice.` | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-EDGE-06` | Product with `Track stock` Off | Live / Legacy | Throwaway product; test member exists; sale can be recorded safely. | 1. Turn `Track stock` off and save.<br>2. Sell 1 unit to the test member.<br>3. Check `/products/movements`. | Sale is allowed without stock. No stock movement is recorded for it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-07` | Low-Stock Alert Boundary | Legacy | Throwaway product with `Low-stock alert` set to `5`. | 1. Use `Adjust stock` to set the count to `6`, then `5`, then `0`.<br>2. Check `SIGNAL` on `/products/inventory` each time. | Not low at `6`. Low at `5` and at `0`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-08` | Low-Stock Alert Left Blank or Zero | Legacy | Throwaway product with no `Low-stock alert`. | 1. Set the stock count to `1`.<br>2. Repeat with `Low-stock alert` set to `0`. | Product is not flagged as low stock in either case. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-09` | Rapid Double-Click on Save | Derived | `Add product` dialog is filled with valid data. | 1. Click the save button several times rapidly. | Only one product is created. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-EDGE-10` | Delete a Category or Brand in Use | Derived | Throwaway category and brand are assigned to a throwaway product. | 1. Delete the category, then the brand.<br>2. Open the product. | Deletion is blocked with a reason, or the product still opens and can be edited. Record actual behavior (see Open Question 5). | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/productmanagement/prtc3-product-functional.spec.js` checks category only) |
| `TC-PROD-EDGE-11` | Branch Isolation | Legacy | `Admin` with access to two branches. | 1. Create a throwaway product in one branch.<br>2. Switch to the other branch and open the catalog. | Product is not listed in the other branch. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc3-product-functional.spec.js`) |
| `TC-PROD-EDGE-12` | Old Reports Link | Live | Signed in as `Admin`. | 1. Open `/products/reports`. | Redirects to `/reports/products`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/productmanagement/prtc1-product-rbac.spec.js`) |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Single variant only | Every catalog product has one `Default` variant and there is no variant editor. | `TC-PROD-POS-17`, `TC-PROD-EDGE-04` | - [ ] |
| No status control | The table shows `STATUS`, but `Add product` has no way to set inactive or archived. | `TC-PROD-EDGE-04` | - [ ] |
| No tax rate, MRP, or cost price | Only `HSN code` is available. | `TC-PROD-EDGE-04` | - [ ] |
| Permanent delete | Product is fully removed, although the message was documented as saying "archived" (legacy code reference). | `TC-PROD-POS-04` | - [ ] |
| Decimal prices are rounded | `150.5` is shown as `₹151` and `0.01` as `₹0` in the catalog (found `2027-01-01`). | `TC-PROD-NEG-02` | - [ ] |
| Supplier GSTIN not checked | A supplier is saved with GSTIN `ABC123` (found `2027-01-01`). | `TC-PROD-NEG-06` | - [ ] |
| Unused category or brand is kept | A name typed in `Add product` is saved even after `Cancel` (found `2027-01-01`). | `TC-PROD-POS-12` | - [ ] |
| Backorder not supported | A backorder field exists in code but has no effect (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **Delete or archive:** Should deleting a product be permanent? If so, what should the confirmation and success messages say? (`TC-PROD-POS-04`, `TC-PROD-EDGE-02`)
2. **Unique codes:** Must `SKU` and `Barcode` be unique? Per branch or per workspace? (`TC-PROD-NEG-01`)
3. **Validation rules:** Prices must be above `0`, supplier phones need exactly 10 digits, and invalid emails are refused. Should decimal prices be allowed, and should an invalid supplier `GSTIN` be refused? (`TC-PROD-NEG-02`, `NEG-06`)
4. **Role access:** Catalog access was confirmed live for all 4 roles. Two points are open: can a `Receptionist` sell products at POS, and should they see `Add stock` on inventory rows when their role has view access only? (`TC-PROD-NEG-10`)
5. **Categories and brands in use:** What should happen when one is deleted? (`TC-PROD-EDGE-10`)
6. **Status:** How can a product become inactive if there is no status control? (`TC-PROD-EDGE-04`)

---

## 5. Playwright Automation Guidelines: Products

### Current state
| Spec in `tests/productmanagement/` | Covers |
| :--- | :--- |
| `prtc1-product-rbac.spec.js` | Role access, 3 branches × 4 roles (read-only) |
| `prtc2-product-crud.spec.js` | Create, edit, and delete by `Admin` and `Manager` in each branch |
| `prtc3-product-functional.spec.js` | Lists, dialog fields, required fields, and other functions |
| `prtc4-product-boundary.spec.js` | Price, name, HSN code, and low-stock limits |
| `prtc5-category-brand-supplier.spec.js` | Categories, brands, and suppliers |

Step-by-step manual cases, priorities, and the RBAC matrix are in [`test-cases/11_products_test_cases.md`](../test-cases/11_products_test_cases.md).

### Guidelines
1. **Test data:** Use `qaName()` for every name and delete the records with `deleteQaRecords()`. Both are in `tests/support/workspace-helper.js`.
2. **Role rules:** Read them from `tests/data/permissions-matrix.js`. Do not write them in the spec.
3. **Known defects:** Wrap the failing check in `runKnownDefect()`. The test turns red when the defect is fixed.
4. **Still pending:** Photos, POS sale of a product, products already sold, `Track stock` off, and low-stock signals.

### Execution Commands
```bash
# All product tests (creates and deletes QA- records)
npm run test:products

# Critical tests only
npm run test:products -- --grep "@critical"

# Role access only (read-only)
npx playwright test tests/productmanagement/prtc1- --project=all-branches
```
