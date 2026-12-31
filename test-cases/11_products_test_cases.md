# 11 — Products: Manual Test Cases

Step-by-step manual test cases for the ScoreFit product catalog, categories, brands, and suppliers. IDs match the [checklist](../final-checklist/11_products_checklist.md). `RBAC`, `BND`, and `NEW` cases were added here.

- **Application:** `https://scorefit-dev.web.app`
- **Checked against the live app on:** 1 January 2027
- **Branches:** `Main Branch`, `max branch`, `basic branch`

## 1. Summary

| Class | Cases | Automated | Partly automated | Manual only |
| :--- | ---: | ---: | ---: | ---: |
| Critical | 11 | 10 | 0 | 1 |
| High | 16 | 15 | 0 | 1 |
| Medium | 16 | 10 | 3 | 3 |
| Low | 2 | 2 | 0 | 0 |
| Boundary | 11 | 9 | 0 | 2 |
| **Total** | **56** | **46** | **3** | **7** |

| Class | Meaning | When to run |
| :--- | :--- | :--- |
| Critical | Access, money, or the main job of the page. A failure blocks the release. | Every build |
| High | Important function with no easy way around it. | Every release |
| Medium | Secondary function or error handling. | Every release, if time allows |
| Low | Text, layout, or rare input. | Major releases |
| Boundary | Values at and just past a limit. | When the form or rule changes |

## 2. RBAC matrix

Same result in all 3 branches. ✅ full access · 👁️ view only · ❌ no access

| Page or action | Admin | Manager | Receptionist | Trainer | Test |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Products in the sidebar | ✅ | ✅ | ✅ | ❌ | RBAC-01 to 04 |
| Inventory (`/products/inventory`) | ✅ | ✅ | 👁️ | ❌ | RBAC-01 to 04 |
| Catalog (`/products/catalog`) | ✅ | ✅ | 👁️ | ❌ | RBAC-01 to 04 |
| Add product | ✅ | ✅ | ❌ | ❌ | POS-01 |
| Edit product | ✅ | ✅ | ❌ | ❌ | POS-02 |
| Delete product | ✅ | ❌ | ❌ | ❌ | POS-04, NEG-11 |
| Add category or brand | ✅ | ✅ | ❌ | ❌ | RBAC-01 to 03 |
| Delete category or brand | ✅ | ❌ | ❌ | ❌ | RBAC-02, 03 |
| Suppliers (`/products/suppliers`) | ✅ | ✅ | ❌ | ❌ | RBAC-01 to 04 |
| Delete supplier | ✅ | ❌ | ❌ | ❌ | RBAC-02 |
| Movements (`/products/movements`) | ✅ | ✅ | 👁️ | ❌ | RBAC-01 to 04 |
| Product reports (`/products/reports`) | ✅ | ✅ | ❌ | ❌ | RBAC-01 to 04 |

Sources: the app’s own `Staff → Roles` page and a check with each role’s login. The automated tests read the same rules from [`permissions-matrix.js`](../tests/data/permissions-matrix.js). If access changes, update both.

## 3. Before you start

- Use names that start with `QA-`. Delete only your own `QA-` records.
- Use `max branch` for create, edit, and delete tests. Its catalog is normally empty.
- Delete is permanent. Only `Admin` can delete, so Admin must clean up after Manager tests.
- A new category or brand is saved as soon as you choose it, even if you cancel the product. Delete it afterwards.

## 4. Critical cases

### TC-PROD-RBAC-01 — Admin has full Products access

- **Role:** Admin
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Admin login. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/products`. | Page moves to `/products/inventory`. Views `Inventory`, `Catalog`, `Suppliers`, `Movements` are shown. |
| 2 | Open `Catalog`. | `Add Product` is shown. Each row has `Edit` and `Delete`. |
| 3 | Open `Categories`, then `Brands`. | `Add Category` and `Add Brand` are shown. |
| 4 | Open `Suppliers`. | `Add supplier` is shown. Each row has `Edit` and `Delete`. |
| 5 | Open `/products/reports`. | Page moves to `/reports/products`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-RBAC-02 — Manager can add and edit, but not delete

- **Role:** Manager
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js), [`prtc2`](../tests/productmanagement/prtc2-product-crud.spec.js))
- **Before:** Manager login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `Catalog`. | `Add Product` is shown. Rows have `Edit` only. There is no `Delete`. |
| 2 | Open `Categories`, then `Brands`. | `Add Category` and `Add Brand` are shown. There is no `Delete`. |
| 3 | Open `Suppliers`. | `Add supplier` is shown. There is no `Delete`. |
| 4 | Open `/products/reports`. | Page moves to `/reports/products`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-RBAC-03 — Receptionist can only view

- **Role:** Receptionist
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Receptionist login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `Catalog`. | Products are listed. There is no `Add Product` and no `Actions` column. |
| 2 | Open `Categories`, then `Brands`. | Lists are shown with no add, edit, or delete. |
| 3 | Look at the top views. | `Suppliers` is not shown. |
| 4 | Open `/products/suppliers`, then `/products/reports`. | Both show `You don’t have access to this page`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-RBAC-04 — Trainer has no Products access

- **Role:** Trainer
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Trainer login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the sidebar. | `Products` is not listed. |
| 2 | Open `/products`, `/products/inventory`, `/products/catalog`, `/products/suppliers`, `/products/movements`, and `/products/reports` directly. | Each one shows `You don’t have access to this page` and the address is `/unauthorized`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-12 — Signed-out visitor cannot open Products

- **Role:** Signed out
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Private browser window, not signed in.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/products/catalog`, `/products/inventory`, and `/products/suppliers` directly. | Each one moves to `/signin`. No product data is shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-01 — Create a product with the required fields

- **Role:** Admin, Manager
- **Automation:** Automated ([`prtc2`](../tests/productmanagement/prtc2-product-crud.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`. Repeat as Manager and in each branch.
- **Test data:** Name `QA-Prod-<time>`, price `1499`, new category `QA-Cat-<time>`, new brand `QA-Brand-<time>`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Add Product`. | `Add product` dialog opens. |
| 2 | Enter the name and price. | Values are shown. |
| 3 | Type the new category and choose `Add “…”`. Do the same for the brand. | The new values stay in the fields. |
| 4 | Click `Save product`. | Dialog closes. Message `<name> added.` with `Add Stock` is shown. |
| 5 | Find the product in the list. | Row shows the name, `₹1499`, and `active`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-02 — Edit a product

- **Role:** Admin, Manager
- **Automation:** Automated ([`prtc2`](../tests/productmanagement/prtc2-product-crud.spec.js))
- **Before:** A `QA-` product exists.
- **Test data:** New name `<name>-Edited`, price `1599`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Edit` on the row. | `Edit product` opens with the saved values. |
| 2 | Change the name and price. Click `Save changes`. | Dialog closes. The row shows the new values. |
| 3 | Reload the page. | The new values are still shown. |
| 4 | Manual only: open `New Sale` for a test member → `Products`. | Same name and price are shown. Close without selling. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-04 — Delete a product

- **Role:** Admin
- **Automation:** Automated ([`prtc2`](../tests/productmanagement/prtc2-product-crud.spec.js))
- **Before:** A `QA-` product with no sales exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Delete` on the row. | Message: `Delete "<name>"? This cannot be undone.` |
| 2 | Click `Delete`. | Row disappears. |
| 3 | Reload the page. | Product is still gone. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-10 — Direct links are blocked for roles without access

- **Role:** Receptionist, Trainer
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Signed in as each role.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Trainer: open `/products/catalog`. | Blocked. No catalog data is shown. |
| 2 | Receptionist: open `/products/catalog`. | Opens as view only (see the RBAC matrix). |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-11 — Manager does not get Delete on their own product

- **Role:** Manager
- **Automation:** Automated ([`prtc2`](../tests/productmanagement/prtc2-product-crud.spec.js))
- **Before:** Manager has just created a `QA-` product.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the actions on the new row. | `Edit` is shown. `Delete` is not. |
| 2 | Clean up: sign in as Admin and delete the product. | Product is removed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-02 — Delete a product that was already sold

- **Role:** Admin
- **Automation:** Manual only
- **Before:** A `QA-` product with stock was sold to a test member.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Delete the product. | Product leaves the catalog. |
| 2 | Open the old order and its invoice. | Product name and amount are still shown. |
| 3 | Open `New Sale` → `Products`. | Product cannot be sold any more. |

Result: ☐ Pass ☐ Fail — Notes:

## 5. High cases

### TC-PROD-POS-18 — New product can be sold at POS

- **Role:** Admin
- **Automation:** Manual only
- **Before:** A `QA-` product with stock and a test member exist.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/members` and click `Sell` on the test member. | `New Sale` opens. |
| 2 | Open `Products`. | The product is listed with the catalog price. |
| 3 | Close the dialog. | No sale is made. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-07 — The four Products views open

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Inventory`, `Suppliers`, `Movements`, and `Catalog` in turn. | Each one opens its own address and stays selected. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-06 — Counts match the lists

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`. At least one product exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `Products`, `Categories`, and `Brands`. | The number on each tab equals the number of rows. An empty list shows no number. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-08 — Catalog table columns

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`. At least one product exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the table header. | Image, `PRODUCT`, `PRICE`, `SKU`, `STATUS`, and `ACTIONS`. |
| 2 | Look at one row. | `Edit` and `Delete` are shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-09 — `Add product` dialog fields

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Add Product`. | `Change Photo`, `Remove Photo`, 6 looks, `Product name`, `Selling price`, `Category`, `Brand`, and `Low-stock alert` are shown. |
| 2 | Click `More options`. | `SKU`, `Barcode`, `HSN code`, `Description`, and `Track stock` (ON) are shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-04 — Fields that must not exist

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open with `More options` expanded.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Check every field. | There is no variant, status, tax %, MRP, or cost price field. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-03 — Required fields

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open.
- **Test data:** All required fields filled except one

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Leave out `Product name` and save. | `Enter a product name`. Dialog stays open. |
| 2 | Leave out `Selling price` and save. | `Enter a price above ₹0` |
| 3 | Leave out `Category` and save. | `Choose or add a category` |
| 4 | Leave out `Brand` and save. | `Choose or add a brand` |
| 5 | Cancel and check the list. | No product was created. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-12 — Add a category and brand while creating a product

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`.
- **Test data:** New category and brand names starting with `QA-`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Create a product with a new category and brand. | Product is saved. |
| 2 | Open `Categories`, then `Brands`. | The new names are listed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-13 — Create a category

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`. `Categories` is open.
- **Test data:** `QA-Category-<time>`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Add Category`. | `Create Category` opens. `Sort order` is `0`. |
| 2 | Enter the name and click `Save`. | Category is listed. |
| 3 | Open `Add Product` and type the name in `Category`. | The category can be chosen. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-14 — Create a brand

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/catalog`. `Brands` is open.
- **Test data:** `QA-Brand-<time>`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Add Brand`, enter the name, and click `Save`. | Brand is listed. |
| 2 | Open `Add Product` and type the name in `Brand`. | The brand can be chosen. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-15 — Create a supplier

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** Signed in as `Admin`, branch `max branch`, on `/products/suppliers`.
- **Test data:** Name `QA-Supplier-<time>`, phone `9876543210`, email `qa.supplier@example.com`, GSTIN `29ABCDE1234F1Z5`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Add supplier`. | `Create Supplier` opens. Phone shows `+91`. |
| 2 | Fill all fields and click `Save`. | Supplier is listed with phone `+919876543210`, the email, and `active`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-16 — Edit and delete a supplier

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** A `QA-` supplier that is not used on any stock entry.
- **Test data:** New phone `9876543211`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Edit`, change the phone, and save. | The list shows the new phone. |
| 2 | Click `Delete` and confirm. | Supplier disappears and stays gone after a reload. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-17 — New product has one `Default` variant

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** A `QA-` product was just created.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/products/inventory` and find the product. | Exactly one row, variant `Default`, stock `0`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-03 — Stock is managed in Inventory

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** A `QA-` product exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the catalog row. | Only `Edit` and `Delete` are shown. |
| 2 | Look at the inventory row. | `Add stock` is shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-19 — Products works on each plan

- **Role:** Admin
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Admin login.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `Catalog` and `Suppliers` in all 3 branches. | Pages open with no upgrade message. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-11 — Product stays in its own branch

- **Role:** Admin, Manager
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** A `QA-` product was created in `max branch`.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Sign in as Manager of `basic branch` and open the catalog. | The product is not listed. |

Result: ☐ Pass ☐ Fail — Notes:

## 6. Medium cases

### TC-PROD-POS-05 — Product photo upload and removal

- **Role:** Admin
- **Automation:** Manual only
- **Before:** `Add product` is open.
- **Test data:** A small `.png` image

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Change Photo` and choose the image. Save the product. | The image is shown on the row. |
| 2 | Click `Edit`, `Remove Photo`, and save. | The image is no longer shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-10 — Default looks

- **Role:** Admin
- **Automation:** Partly automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js) checks that 6 looks are shown and saves with one)
- **Before:** `Add product` is open.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Choose each look in turn. | Photo changes to the chosen look. |
| 2 | Save a product with one look. | The row shows that look. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-POS-11 — Optional fields are saved

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open.
- **Test data:** Low-stock `5`, SKU `SKU<time>`, barcode `8901234567890`, HSN `21069099`, any description

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Fill every field and save. | Row shows the SKU. |
| 2 | Click `Edit` and expand `More options`. | Every value is the same as entered. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-01 — Duplicate SKU or barcode

- **Role:** Admin
- **Automation:** Partly automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js) checks SKU only)
- **Before:** A `QA-` product with a known SKU and barcode exists.
- **Test data:** Same SKU, then same barcode

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Create a second product with the same SKU. | It is not saved and an SKU message is shown. |
| 2 | Create a second product with the same barcode. | Write down what happens. No rule is documented. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-04 — Category or brand without a name

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** `Create Category`, then `Create Brand`, is open.
- **Test data:** Empty name, then 3 spaces

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Save` with each value. | Dialog stays open and nothing is added. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-05 — Supplier without a name or phone

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** `Create Supplier` is open.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Save` with all fields empty. | `Supplier name is required` and `Phone number is required`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-06 — Invalid supplier email and GSTIN

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** `Create Supplier` is open with a valid name and phone.
- **Test data:** Email `user@`; GSTIN `ABC123`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter the email and save. | `Invalid input`. Supplier is not saved. |
| 2 | Clear the email, enter the GSTIN, and save. | Should be rejected. **Known defect:** it is saved. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-07 — Cancel a deletion

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** A `QA-` product exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Delete` on the row, then `Cancel`. | Product stays in the list. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-08 — Cancel `Add product`

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter a name and price, then click `Cancel`. | No product is created. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEW-01 — Cancel should not leave a new category behind

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open.
- **Test data:** A new category name starting with `QA-`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Type the category and choose `Add “…”`. Click `Cancel`. | Dialog closes. |
| 2 | Open `Categories`. | The category should not be listed. **Known defect:** it is listed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEW-02 — Search by product name

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** A `QA-` product exists.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Type the full name in `Search product...`. | Only that product is listed. |
| 2 | Type `zz-no-such-product`. | No rows are listed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-09 — Wrong file type as photo

- **Role:** Admin
- **Automation:** Manual only
- **Before:** `Add product` is open.
- **Test data:** A `.pdf` and a `.txt` file

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Change Photo` and choose each file. | File is refused and the form still works. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-06 — Product with `Track stock` OFF

- **Role:** Admin
- **Automation:** Manual only
- **Before:** A `QA-` product and a test member exist.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Turn `Track stock` off and save. Sell 1 unit. | Sale is allowed with no stock. |
| 2 | Open `/products/movements`. | No stock movement is listed for this sale. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-09 — Double-click on Save

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is filled in.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Double-click `Save product`. | Only one product is created. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-10 — Delete a category in use

- **Role:** Admin
- **Automation:** Partly automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js) checks category only)
- **Before:** A `QA-` product uses a `QA-` category and brand.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Delete the category, then the brand. | Both are deleted (current behavior). |
| 2 | Click `Edit` on the product. | Product opens and still shows the category name. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-12 — Old reports link

- **Role:** Admin, Manager
- **Automation:** Automated ([`prtc1`](../tests/productmanagement/prtc1-product-rbac.spec.js))
- **Before:** Signed in as Admin.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/products/reports`. | Page moves to `/reports/products`. |

Result: ☐ Pass ☐ Fail — Notes:

## 7. Low cases

### TC-PROD-EDGE-05 — HSN code help text

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `More options` is expanded.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Read the text under `HSN code`. | `Needed to sell this product on a GST tax invoice.` |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-01 — Special characters and script text

- **Role:** Admin
- **Automation:** Automated ([`prtc3`](../tests/productmanagement/prtc3-product-functional.spec.js))
- **Before:** `Add product` is open.
- **Test data:** `QA-… 🥛 100% (Vanilla) & Co' <script>alert(1)</script>`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Save a product with this name. | Name is shown exactly as typed. No pop-up opens. |
| 2 | Reload the page. | Same result. |
| 3 | Manual only: look at the name in `New Sale` → `Products`. | Same result. |

Result: ☐ Pass ☐ Fail — Notes:

## 8. Boundary cases

### TC-PROD-BND-01 — Price: lowest allowed value

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is open.
- **Test data:** Empty, `0`, `-0.01`, `-150`, `abc`, `1`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Try to save with empty, `0`, `-0.01`, and `-150`. | `Enter a price above ₹0` each time. |
| 2 | Type `abc`. | Letters are not accepted. |
| 3 | Enter `1` and save. | No price message. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-02 — Price: smallest whole and very large value

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is open.
- **Test data:** `1`; `99999999`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Save one product with each price. | List shows `₹1` and `₹99999999`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-03 — Price with decimals

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is open.
- **Test data:** `150.5`; `0.01`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Save one product with each price. | List should show the exact price. **Known defect:** it shows `₹151` and `₹0`. |
| 2 | Manual only: check the price in `New Sale`. | Write down which price is charged. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-NEG-02 — Zero, negative, and text price

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** Same check as `TC-PROD-BND-01`.
- **Test data:** `0`, `-150`, `abc`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Follow `TC-PROD-BND-01`. | None of these prices can be saved. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-04 — HSN code: 8 characters

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `More options` is expanded.
- **Test data:** `12345678`, then one more digit

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Type 8 digits, then a 9th. | The 9th digit is not accepted. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-05 — Product name of only spaces

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is open.
- **Test data:** 5 spaces

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter 5 spaces as the name and save. | `Enter a product name` |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-03 — Very long name and description

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is open.
- **Test data:** Name of 200 characters; description of 1,000 characters

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Save the product, then click `Edit`. | Both values are kept in full. |
| 2 | Manual only: look at the list and dialog. | Text does not break the page. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-06 — Low-stock alert: 0 and −1

- **Role:** Admin
- **Automation:** Automated ([`prtc4`](../tests/productmanagement/prtc4-product-boundary.spec.js))
- **Before:** `Add product` is filled in.
- **Test data:** `-1`, `0`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter `-1` and save. | A message is shown and nothing is saved. |
| 2 | Enter `0` and save. | Product is saved. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-BND-07 — Supplier phone: exactly 10 digits

- **Role:** Admin
- **Automation:** Automated ([`prtc5`](../tests/productmanagement/prtc5-category-brand-supplier.spec.js))
- **Before:** `Create Supplier` is open.
- **Test data:** 3, 9, and 10 digits

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter 3 digits, then 9 digits, and save. | `Phone number must be exactly 10 digits` |
| 2 | Enter 10 digits and save with no name. | No phone message. Only the name message is shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-07 — Low-stock signal at the limit

- **Role:** Admin
- **Automation:** Manual only
- **Before:** A `QA-` product with `Low-stock alert` `5`.
- **Test data:** Stock `6`, `5`, `0`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Use `Adjust stock` to set `6`. | Not marked as low stock. |
| 2 | Set `5`, then `0`. | Marked as low stock both times. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-PROD-EDGE-08 — Low-stock alert empty or 0

- **Role:** Admin
- **Automation:** Manual only
- **Before:** A `QA-` product with no `Low-stock alert`.
- **Test data:** Stock `1`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Set stock to `1` and look at `SIGNAL`. | Not marked as low stock. |
| 2 | Set `Low-stock alert` to `0` and look again. | Not marked as low stock. |

Result: ☐ Pass ☐ Fail — Notes:

## 9. Known defects

Found in the live app on 1 January 2027. The automated tests for these are marked "expected to fail". When a defect is fixed, its test turns red. Then remove the `runKnownDefect` wrapper.

| Test | Current behavior | Fixed? |
| :--- | :--- | :--- |
| `TC-PROD-BND-03` | Decimal prices are rounded in the catalog: `150.5` shows `₹151`, and `0.01` shows `₹0`. | ☐ |
| `TC-PROD-NEG-06` | A supplier is saved with the invalid GSTIN `ABC123`. | ☐ |
| `TC-PROD-NEW-01` | A category typed in `Add product` stays in the list after `Cancel`. | ☐ |

## 10. Questions for the product team

1. Should decimal prices be allowed? If yes, the list should show them. If no, the form should refuse them.
2. Can a Receptionist sell products at POS? The Roles page gives view access to the catalog only.
3. A Receptionist sees `Add stock` on inventory rows, but the Roles page gives view access only. Should the button be hidden? (Not clicked during this check.)
4. Should a category or brand that is in use be deletable? Today it is, and the product keeps the old name.
