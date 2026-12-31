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
| **Automation Status** | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that the catalog, categories, brands, and suppliers can be managed with valid data.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-POS-01` | Create Valid Product | Live / Legacy | `Admin` on `/products/catalog` → `Products`. | 1. Click `Add product`.<br>2. Enter `Product name`, `Selling price`, `Category`, and `Brand`.<br>3. Save. | Product is created and appears in the catalog with the entered price. *(There is no stock field in this dialog; add stock afterwards using checklist 12.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-02` | Edit Existing Product | Live / Legacy | Throwaway product exists. | 1. Click `Edit` on its row.<br>2. Change the name and selling price, then save.<br>3. Open `New Sale` for a test member → `Products`. | Catalog shows the new values. POS shows the same name and price. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-03` | Stock Is Managed from Inventory | Live | Throwaway product exists. | 1. On `/products/catalog`, check the row actions.<br>2. Open `/products/inventory` and find the product. | Catalog rows offer only `Edit` and `Delete`. `Add stock` and `Adjust stock` are on the Inventory row. *(Stock is no longer added from the catalog; see checklist 12.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-04` | Delete Product | Live / Legacy | Throwaway product with no sales. | 1. Click `Delete` on its row and confirm.<br>2. Reload the page. | Product is gone from the catalog and stays gone. Deletion is permanent, not an archive (see Open Question 1). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-05` | Product Photo Upload and Removal | Live / Legacy | `Add product` dialog is open. | 1. Click `Change Photo` and choose an image.<br>2. Fill the required fields and save.<br>3. Click `Edit`, then `Remove Photo`, and save. | The uploaded image shows on the catalog row. After removal, the uploaded image is no longer shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-06` | Browse by Products, Categories, and Brands | Live | On `/products/catalog`. | 1. Open the `Products`, `Categories`, and `Brands` sub-tabs in turn.<br>2. Compare each count with the number of rows. | Each sub-tab shows its own list and a matching count (`Products 9`, `Categories 7`, `Brands 7` at audit time). *(The former category and in-stock filters are not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-07` | Workspace Views and Default Landing | Live | Signed in as `Admin`. | 1. Open `/products`.<br>2. Switch between the four top views. | `/products` redirects to `/products/inventory`. Views are `Inventory`, `Catalog`, `Suppliers`, and `Movements`, and each one opens its own page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-08` | Catalog Table Columns | Live | At least one product exists. | 1. Open `/products/catalog` → `Products`. | Table shows the image, `PRODUCT`, `PRICE`, `SKU`, `STATUS`, and `ACTIONS` with `Edit` and `Delete`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-09` | `Add product` Dialog Content | Live | On `/products/catalog`. | 1. Click `Add product`.<br>2. Expand `More options`. | Main fields: photo controls, `Product name *`, `Selling price *`, `Category *`, `Brand *`, `Low-stock alert`. `More options` shows `SKU`, `Barcode`, `HSN code`, `Description`, and `Track stock`, which is **ON** by default. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-10` | Default Look Presets | Live | `Add product` dialog is open. | 1. Select each preset in turn.<br>2. Save a product using one preset. | 6 presets are available: `Protein`, `Apparel`, `Bottle`, `Snacks`, `Gear`, `Generic`. The saved product shows the chosen look. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-11` | Save All Optional Fields | Live / Derived | `Add product` dialog is open. | 1. Fill the required fields plus `Low-stock alert`, `SKU`, `Barcode`, `HSN code`, and `Description`.<br>2. Save, then reopen with `Edit`. | Every value is kept. `SKU` also shows in the catalog table. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-12` | Add Category and Brand While Creating a Product | Live / Derived | `Add product` dialog is open. | 1. Type a new name in `Category` and add it.<br>2. Repeat for `Brand`.<br>3. Save the product and open the `Categories` and `Brands` sub-tabs. | Both fields accept a typed new value. The new category and brand are listed in their sub-tabs. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-13` | Create Category | Live | On `Categories` sub-tab. | 1. Open the `Create Category` dialog.<br>2. Check the default `Sort order`.<br>3. Enter a `Category name` and save. | `Sort order` defaults to `0`. Category is listed and can be selected in `Add product`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-14` | Create Brand | Live | On `Brands` sub-tab. | 1. Open the `Create Brand` dialog.<br>2. Enter `Brand name` and `Description`, then save. | Brand is listed and can be selected in `Add product`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-15` | Create Supplier | Live | On `/products/suppliers`. | 1. Click `Create Supplier`.<br>2. Fill `Supplier name`, `Contact person`, `Phone`, `Email`, `GSTIN`, `Address`, and `Notes`.<br>3. Save. | `Phone` shows the `+91` prefix. Supplier is listed under `SUPPLIER`, `PHONE`, `EMAIL`, `STATUS`, and `ACTIONS`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-16` | Edit and Delete Supplier | Live / Derived | Throwaway supplier not used on any stock receipt. | 1. Click `Edit`, change the phone, and save.<br>2. Click `Delete` and confirm. | The change shows in the list. After deletion the supplier is gone and cannot be selected in `Add stock`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-17` | New Product Has One `Default` Variant | Live / Legacy | Throwaway product was just created. | 1. Open `/products/inventory` and find the product. | Exactly one row exists for the product and `VARIANT` shows `Default`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-18` | New Product Is Available at POS | Live / Legacy | Throwaway product with stock; test member exists. | 1. Open `/members` and click `Sell` on the test member.<br>2. Open the `Products` tab. | The product is listed with the catalog price. Close the dialog without completing the sale. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-19` | Access on `Growth Plan` | Live | `Admin` on a `Growth Plan` branch. | 1. Open `/products/catalog` and `/products/suppliers`. | Both pages load with no upgrade prompt. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Verify required fields, invalid values, and role restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-NEG-01` | Duplicate SKU or Barcode | Derived | Throwaway product with a known `SKU` and `Barcode` exists. | 1. Create a second product with the same `SKU`.<br>2. Repeat with the same `Barcode`. | No uniqueness rule is documented. Record whether the save is blocked or allowed (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-02` | Zero, Negative, or Non-Numeric Price | Derived | `Add product` dialog is open with other required fields filled. | 1. Enter `-150` as `Selling price` and try to save.<br>2. Repeat with `0` and `abc`. | Negative and non-numeric prices are not saved. Record the behavior for `0` (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-03` | Missing Required Product Fields | Live | `Add product` dialog is open. | 1. Fill all required fields except `Product name` and try to save.<br>2. Repeat, leaving out only `Selling price`, `Category`, then `Brand`. | Each save is blocked and the missing field is indicated. No product is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-04` | Category or Brand Without a Name | Legacy | `Create Category` dialog, then `Create Brand` dialog. | 1. Leave the name blank and try to save. | Save is blocked and nothing is added to the list. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-05` | Supplier Without a Name | Legacy | `Create Supplier` dialog is open. | 1. Fill only `Phone` and try to save. | Save is blocked and no supplier is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-06` | Invalid Supplier Contact Details | Derived | `Create Supplier` dialog is open with a valid name. | 1. Enter `user@` as `Email`.<br>2. Enter a 3-digit `Phone`.<br>3. Enter `ABC123` as `GSTIN`.<br>4. Try to save after each. | Invalid values are rejected. The spec defines no format rules, so record any value that is accepted (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-07` | Cancel Product Deletion | Derived | Throwaway product exists. | 1. Click `Delete` on its row.<br>2. Cancel the confirmation. | Product stays in the catalog unchanged. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-08` | Close `Add product` Without Saving | Derived | `Add product` dialog is open. | 1. Fill all fields.<br>2. Close or cancel the dialog. | No product is created and the `Products` count does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-09` | Unsupported File as Product Photo | Derived | `Add product` dialog is open. | 1. Click `Change Photo` and choose a `.pdf` or `.txt` file. | The file is rejected and the form stays usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-10` | `Receptionist` and `Trainer` Cannot Open Products | Derived | Signed in as each role. | 1. Check the sidebar for Products.<br>2. Open `/products/catalog` directly. | Products is not in the sidebar and no catalog data is shown on direct access. *(Expectation comes from `tests/data/permissions-matrix.js`; see Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-11` | `Manager` Can Add and Edit but Not Delete | Derived | Signed in as `Manager`; throwaway product exists. | 1. Open `/products/catalog`.<br>2. Check `Add product`, `Edit`, and `Delete`. | `Add product` and `Edit` work. `Delete` is not available. *(Expectation comes from `tests/data/permissions-matrix.js`; see Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-NEG-12` | Signed-Out Access | Derived | Signed out. | 1. Open `/products/catalog` directly. | User is redirected to `/signin` and no catalog data is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Data Integrity)

**Goal:** Verify unusual input, links to past sales, sellability, and fields that are intentionally missing.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-EDGE-01` | Product Name with Unicode, Emoji, and Script | Derived | `Add product` dialog is open. | 1. Save a product named `QA Protein 🥛 100% (Vanilla) & Co'`.<br>2. Save another named `<script>alert(1)</script>`.<br>3. Check the catalog and the POS `Products` tab. | Names show as plain text in both places. No script runs and the layout does not break. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-02` | Delete a Product Used in a Past Sale | Legacy / Derived | Throwaway product already sold on a test order. | 1. Delete the product.<br>2. Open the past order and its invoice.<br>3. Check the POS `Products` tab. | Order and invoice still show the product name and amount. The product is no longer sellable at POS. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-03` | Very Long Description and Name | Derived | `Add product` dialog is open. | 1. Enter a 1,000-character `Description` and a 200-character `Product name`.<br>2. Save and check the catalog. | Values are saved in full or clearly limited. The table and dialog stay readable. *(No length limit is documented.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-04` | Fields That Should Not Be in `Add product` | Live | `Add product` dialog is open. | 1. Expand `More options`.<br>2. Check all fields. | There is no variant editor, status picker, GST/tax `%` rate, MRP, or cost price field. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-05` | HSN Code Guidance | Live | `More options` is expanded. | 1. Read the helper text under `HSN code`. | Shows `Needed to sell this product on a GST tax invoice.` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-06` | Product with `Track stock` Off | Live / Legacy | Throwaway product; test member exists; sale can be recorded safely. | 1. Turn `Track stock` off and save.<br>2. Sell 1 unit to the test member.<br>3. Check `/products/movements`. | Sale is allowed without stock. No stock movement is recorded for it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-07` | Low-Stock Alert Boundary | Legacy | Throwaway product with `Low-stock alert` set to `5`. | 1. Use `Adjust stock` to set the count to `6`, then `5`, then `0`.<br>2. Check `SIGNAL` on `/products/inventory` each time. | Not low at `6`. Low at `5` and at `0`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-08` | Low-Stock Alert Left Blank or Zero | Legacy | Throwaway product with no `Low-stock alert`. | 1. Set the stock count to `1`.<br>2. Repeat with `Low-stock alert` set to `0`. | Product is not flagged as low stock in either case. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-09` | Rapid Double-Click on Save | Derived | `Add product` dialog is filled with valid data. | 1. Click the save button several times rapidly. | Only one product is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-10` | Delete a Category or Brand in Use | Derived | Throwaway category and brand are assigned to a throwaway product. | 1. Delete the category, then the brand.<br>2. Open the product. | Deletion is blocked with a reason, or the product still opens and can be edited. Record actual behavior (see Open Question 5). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-11` | Branch Isolation | Legacy | `Admin` with access to two branches. | 1. Create a throwaway product in one branch.<br>2. Switch to the other branch and open the catalog. | Product is not listed in the other branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-EDGE-12` | Old Reports Link | Live | Signed in as `Admin`. | 1. Open `/products/reports`. | Redirects to `/reports/products`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Single variant only | Every catalog product has one `Default` variant and there is no variant editor. | `TC-PROD-POS-17`, `TC-PROD-EDGE-04` | - [ ] |
| No status control | The table shows `STATUS`, but `Add product` has no way to set inactive or archived. | `TC-PROD-EDGE-04` | - [ ] |
| No tax rate, MRP, or cost price | Only `HSN code` is available. | `TC-PROD-EDGE-04` | - [ ] |
| Permanent delete | Product is fully removed, although the message was documented as saying "archived" (legacy code reference). | `TC-PROD-POS-04` | - [ ] |
| Backorder not supported | A backorder field exists in code but has no effect (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **Delete or archive:** Should deleting a product be permanent? If so, what should the confirmation and success messages say? (`TC-PROD-POS-04`, `TC-PROD-EDGE-02`)
2. **Unique codes:** Must `SKU` and `Barcode` be unique? Per branch or per workspace? (`TC-PROD-NEG-01`)
3. **Validation rules and wording:** Is a price of `0` allowed? What are the formats for supplier `Email`, `Phone`, and `GSTIN`, and the approved error messages? (`TC-PROD-NEG-02` to `NEG-06`)
4. **Role access:** The spec does not list product access per role. The test matrix lets `Manager` add and edit but not delete, and blocks `Receptionist` and `Trainer`. Is that correct, and can a `Receptionist` still sell products at POS? (`TC-PROD-NEG-10`, `NEG-11`)
5. **Categories and brands in use:** What should happen when one is deleted? (`TC-PROD-EDGE-10`)
6. **Status:** How can a product become inactive if there is no status control? (`TC-PROD-EDGE-04`)

---

## 5. Playwright Automation Guidelines: Products

### Current state
- There are no product specs in this repository.
- `pages/ProductsPage.js` contains `ProductsPage` (inventory) and `ProductCatalogPage` (catalog). No test uses either class.
- `tests/data/permissions-matrix.js` has product flags such as `canAddProduct` and `canDeleteProduct`, but no test checks them.

### Guidelines
1. **Verify locators first:** `ProductCatalogPage` looks for the top views as buttons, with test IDs as the first choice. The spec describes them as radios. `ProductsPage` already falls back to radios.
2. **Open `More options`:** `fillProductForm()` fills `SKU` and `Barcode` without expanding `More options`. Click `moreOptionsButton` first.
3. **Add missing locators:** `HSN code`, `Description`, and `Track stock`, plus the Category, Brand, and Supplier dialogs.
4. **Category and brand helpers:** `selectCategory()` and `selectBrand()` can match the first option in the list when the requested name is missing. Assert the chosen value before saving.
5. **Assert the result:** `saveProduct()` does not fail if the dialog stays open. Assert that the dialog is hidden and the row is visible.
6. **Unique data:** Use names and SKUs such as `QA-${Date.now()}` and delete them in cleanup.
7. **Session and branch:** Use `authenticateSession()` from `tests/support/auth-helper.js` and `BranchPage.ensureBranch()` before creating data.

### Suggested automation order
1. `TC-PROD-POS-07`, `POS-08`, `POS-09`, `POS-19`, `EDGE-04`, `EDGE-05`, `EDGE-12` — read-only checks
2. `TC-PROD-POS-01`, `POS-02`, `POS-04`, `POS-11`, `NEG-03`, `NEG-08` — product create, edit, and delete
3. `TC-PROD-NEG-10`, `NEG-11` — role access, once Open Question 4 is answered
4. `TC-PROD-POS-13` to `POS-16` — categories, brands, and suppliers

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> There is no product test to run yet. Once a spec is added under `tests/`, run it by its path with `--project=all-branches`.
