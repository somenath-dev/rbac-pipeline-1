# 11 — Products Manual & Automation QA Checklist

This checklist translates the ScoreFit Product Catalog business specification (`docs/business-specification/11-products.md`) and the End-to-End test suites from `tests/product-catalog/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/products`, `/products/catalog`, `/products/new`
- **Coverage**: Product Creation, SKU/Barcode Association, In-Modal Stock Management, Product Category Filtering, Soft Deletion/Archiving, and Pricing Constraints.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify product creation, image uploading, category classification, inventory adjustment, and catalog management.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-POS-01` | Create Valid Product | Admin on `/products/catalog`. | 1. Click "Add Product".<br>2. Enter Name ("Whey Protein Isolate 1kg"), SKU ("WPI-001"), Category ("Supplements"), Price (₹3,500), and Stock (20).<br>3. Save Product. | Product is created successfully and appears in catalog data grid with correct price and stock badge. | - [ ] Pass<br>- [ ] Fail | `Automated` (`product-positive-documentation.md`) |
| `TC-PROD-POS-02` | Edit Existing Product Details | Product exists. | 1. Click "Edit" on product row.<br>2. Modify price and category.<br>3. Save changes. | Product details update immediately; success toast displays; POS reflects new price. | - [ ] Pass<br>- [ ] Fail | `Automated` (`product-positive-documentation.md`) |
| `TC-PROD-POS-03` | In-Catalog Quick Stock Management | Product exists. | 1. Click "Add Stock" modal from catalog grid.<br>2. Add 15 units.<br>3. Submit. | Stock count increases accurately (20 + 15 = 35) in real-time. | - [ ] Pass<br>- [ ] Fail | `Automated` (`product-positive-documentation.md`) |
| `TC-PROD-POS-04` | Delete / Archive Product from Catalog | Product with no pending orders. | 1. Click "Delete Product" -> Confirm in dialog. | Product is safely removed from active catalog grid; status set to archived. | - [ ] Pass<br>- [ ] Fail | `Automated` (`product-positive-documentation.md`) |
| `TC-PROD-POS-05` | Product Image Upload | Product creation modal open. | 1. Upload product thumbnail image (JPG/PNG).<br>2. Save. | Image uploads to cloud storage and renders as thumbnail in catalog and POS drawer. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-PROD-POS-06` | Product Category & Stock Filter | Multiple products across categories. | 1. Select Category filter "Apparel".<br>2. Toggle "In Stock Only". | Grid filters accurately to show only matching apparel products in stock. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Block duplicate SKUs, negative prices, missing mandatory fields, and invalid barcodes.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-NEG-01` | Duplicate Product SKU / Barcode | Product with SKU `PROD-101` exists. | 1. Attempt to create new product with same SKU `PROD-101`. | System displays validation error: `"A product with this SKU already exists."` Creation blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PROD-NEG-02` | Zero or Negative Product Price | Navigated to Add Product modal. | 1. Enter `-150` or `0` in Price field.<br>2. Submit form. | Validation error: `"Product price must be greater than zero."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PROD-NEG-03` | Missing Product Name or Category | Navigated to Add Product modal. | 1. Leave Name or Category unselected.<br>2. Click Save. | Empty fields highlight with required validation alerts: `"Product name is required."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify extreme input lengths, non-standard characters, and soft deletion of products tied to past sales.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-PROD-EDGE-01` | Product Name with Unicode & Emojis | Navigated to Add Product modal. | 1. Enter `Optimum Nutrition 🥛 100% Gold Standard (Vanilla)`.<br>2. Save. | Name saves and renders accurately without breaking POS drawer layout. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PROD-EDGE-02` | Delete Product Tied to Past Historical Invoices | Product was sold on Invoice #102. | 1. Admin deletes product from catalog. | Soft delete preserves historical line items in past invoices while removing from active POS drawer. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-PROD-EDGE-03` | Extreme Length in Description (>500 Chars) | Navigated to Add Product modal. | 1. Paste 1000 character description.<br>2. Save. | UI truncates gracefully with expandable "Read More" without table clipping. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Products

1. **Page Objects:** `ProductCatalogPage.js` and `AddProductModal.js`.
2. **Dynamic SKUs:** Use `SKU_${Date.now()}` to ensure SKU uniqueness across automated runs.
