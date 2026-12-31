# 11 — Products (Catalog)

> **Live UI Audit:** Verified `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`).
>
> **Note on backend references:** Firestore paths, Zod schemas, Cloud Functions, security rules, and source file references preserved from the prior specification are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

The Products module is the **retail catalog**: products, their sellable units (variants), categories, brands, and suppliers. Variants carry price, SKU, barcode, HSN tax code, and denormalized stock for POS. Stock quantities themselves are owned by the Inventory module (`12`).

### Scope

- Product / category / brand / supplier catalog inside the unified Products workspace (`Inventory` | `Catalog` | `Suppliers` | `Movements`).
- Accessible on **Growth Plan** (live verified — no longer restricted exclusively to Enterprise tier).
- POS sellability denormalization *(legacy code reference — not directly observable in browser UI)*.

> Stock movements, balances, purchases, adjustments, and cost are covered in `12 — Inventory`. Product analytics live at `/reports/products` (`15 — Reports`).

### Business Objectives

- Maintain a retail catalog sold via POS.
- Snapshot cost/profit onto sales for reporting *(legacy code reference — not directly observable in browser UI)*.

### Responsibilities

- Persist catalog entities (branch-scoped) *(legacy code reference — not directly observable in browser UI)*.
- Keep variant denorm fields (`sellable`, `availableQuantity`, `isLowStock`) in sync *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept           | Definition                                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product**       | Catalog item with name, category, brand, photo (or default look), optional low-stock alert, SKU, barcode, HSN code, description, and `Track stock` flag. *(Legacy schema: `.../products/{id}` — not directly observable in browser UI.)* |
| **Variant**       | Sellable unit carrying price/SKU/barcode/tax fields and denorm stock. In live UI, all 9 observed catalog rows show **`Default`** (no multi-variant UI). *(Legacy schema: `.../product-variants/{id}` — not directly observable in browser UI.)* |
| **Category**      | Catalog grouping with name and sort order. *(Legacy schema: `.../product-categories/{id}` with optional `parentCategoryId` — not directly observable in browser UI.)* |
| **Brand**         | Product brand with name and description. *(Legacy schema: `.../product-brands/{id}` — not directly observable in browser UI.)* |
| **Supplier**      | Stock source used by purchases, storing contact, phone, email, GSTIN, address, and notes. *(Legacy schema: `.../suppliers/{id}` — not directly observable in browser UI.)* |
| **Sellable**      | Variant flag = product active AND variant active *(legacy code reference — not directly observable in browser UI)*. |
| **Denorm fields** | Variant copies of product/stock data for POS queries *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                                                 | Responsibilities / Permissions |
| ----------------------------------------------------- | ------------------------------ |
| **Admin (live tested)**                               | Full access to Catalog, Suppliers, Inventory, and Movements on `Growth Plan`. |
| **Staff with `products:*`**                           | Manage products *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `product-categories/brands/variants:*`** | Manage those catalogs *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `suppliers:*`**                          | Manage suppliers *(legacy code reference — not directly observable in browser UI)*. |
| **POS staff**                                         | Read sellable variants *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin**                                       | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                                        | Type     | Live Behavior / Notes |
| -------------------------------------------------- | -------- | --------------------- |
| `/products`                                        | Route    | **Redirects to `/products/inventory`** (default landing view). Top view radios across the Products workspace: `Inventory`, `Catalog`, `Suppliers`, `Movements`. |
| `/products/catalog`                                | Route    | Sub-tabs: `Products 9`, `Categories 7`, `Brands 7` (counts reflect live `Demogym` data). |
| `/products/suppliers`                              | Route    | Supplier list + `Create Supplier` / `Edit` / `Delete`. |
| `/products/inventory`, `/products/receive-stock`, `/products/movements` | Routes | Inventory workspace (`12 — Inventory`). |
| `/products/reports`                                | Route    | **Redirects to `/reports/products`** (`15 — Reports`). |
| `PosProductsTab`                                   | UI       | Sell variants *(legacy code reference — not directly observable in browser UI)*. |
| `productsApi`, `productVariantsApi`, etc.          | Services | CRUD *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Product catalog CRUD (`/products/catalog` → `Products` tab)

- **Purpose:** Manage retail products.
- **Live table columns:** Image, `PRODUCT`, `PRICE`, `SKU`, `STATUS`, `ACTIONS` (`Edit`, `Delete`).
- **`Add product` dialog fields (live verified):**
  - `Photo`: `Change Photo`, `Remove Photo`, and 6 default look presets: `Protein`, `Apparel`, `Bottle`, `Snacks`, `Gear`, `Generic`.
  - `Product name *`
  - `Selling price *` (₹)
  - `Category *` (autocomplete; type to add)
  - `Brand *` (autocomplete; type to add)
  - `Low-stock alert` (optional)
  - Expandable `More options`:
    - `SKU`
    - `Barcode`
    - **`HSN code`** (helper text: `"Needed to sell this product on a GST tax invoice."`)
    - `Description`
    - `Track stock` switch (default **ON**)
- **Not present in live dialog:** Multi-variant UI (all 9 rows show `Default`), status picker, GST/tax `%` rate field (only `HSN code`), MRP/cost price field.
- **Preconditions:** Accessible on **Growth Plan**; requires `products:*` *(legacy code reference — not directly observable in browser UI)*.
- **Postconditions:** Product + single `'Default'` variant persisted; denorm updated *(legacy code reference — not directly observable in browser UI)*.

### 5.2 Categories & brands (`/products/catalog` → `Categories` / `Brands` tabs)

- **Purpose:** Organize catalog.
- **`Create Category` dialog (live verified):** `Category name`, `Sort order` (default `0`). *(Legacy schema also defines optional `parentCategoryId` and `status` — not directly observable in browser UI.)*
- **`Create Brand` dialog (live verified):** `Brand name`, `Description`. *(Legacy schema also defines `status` — not directly observable in browser UI.)*

### 5.3 Suppliers (`/products/suppliers`)

- **Purpose:** Stock sources for purchases.
- **Live table columns:** `SUPPLIER`, `PHONE`, `EMAIL`, `STATUS`, `ACTIONS` (`Edit`, `Delete`).
- **`Create Supplier` dialog (live verified):**
  - `Supplier name`
  - `Contact person`
  - `Phone` (`+91`)
  - `Email`
  - `GSTIN`
  - `Address`
  - `Notes`

### 5.4 POS sellability

- **Purpose:** Expose only valid variants for sale.
- **Description:** `useSellablePosVariants()` filters `sellable == true`; `useLowStockVariants()` filters `isLowStock == true` *(legacy code reference — not directly observable in browser UI)*.

---

## 6. Business Workflows

### 6.1 Create product (primary)

1. Staff clicks `Add product` on `/products/catalog`.
2. Staff enters `Product name *`, `Selling price *`, `Category *`, `Brand *`, optional photo/default look, optional `Low-stock alert`, and optionally expands `More options` (`SKU`, `Barcode`, `HSN code`, `Description`, `Track stock`).
3. *(Legacy code reference — not directly observable in browser UI)* `createProductWithDefaultVariant` writes product, then a `'Default'` variant with price/SKU/barcode + denorm fields + inventory balance.

### 6.2 Update product (alternate)

1. Staff clicks `Edit` on a catalog row.
2. *(Legacy code reference — not directly observable in browser UI)* Updates product doc and `syncAllVariantsForProduct` refreshes denorm (`productName`, `productImageUrl`, `sellable`, etc.).

### 6.3 Delete product (alternate)

1. Staff clicks `Delete` on a catalog row.
2. *(Legacy code reference — not directly observable in browser UI)* `productsApi.useDelete` performs hard `deleteDoc` (UI toast previously said "archived" without soft-delete).

### 6.4 Sell variant (downstream)

1. POS lists sellable variants; sale decrements stock (`12`/`07`) *(legacy code reference — not directly observable in browser UI)*.

### 6.5 State Diagram — Product/Variant status

```text
active  <-->  inactive  <-->  archived   (legacy enum supports all; live UI lacks status picker)
```

---

## 7. Business Rules

| #    | Rule                                                                                                                     | Source / Verification |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| BR-1 | Live `Add product` requires `Product name *`, `Selling price *`, `Category *`, and `Brand *`; `Track stock` defaults ON. *(Legacy schema: `name` required, `status` default `active`, price/SKU/barcode on variant.)* | Live UI (`2026-12-30`); *(legacy: `products/model/schema.ts`)* |
| BR-2 | Variant requires `productId` + `price`; `status` default `active`; `costMethod` `weighted_average`. | *(Legacy code reference — not directly observable in browser UI: `ProductVariantSchema`)* |
| BR-3 | `sellable = productStatus=='active' && variantStatus=='active'`. | *(Legacy code reference — not directly observable in browser UI: `variantDenorm.ts:60`)* |
| BR-4 | Catalog create makes one `'Default'` variant (all 9 live inventory rows display `Default`). | Live UI (`2026-12-30`); *(legacy: `productCatalogActions.ts:25`)* |
| BR-5 | Product update resyncs variant denorm fields. | *(Legacy code reference — not directly observable in browser UI: `ProductsCatalogPage.tsx:421-432`)* |
| BR-6 | Product delete is a hard delete. | *(Legacy code reference — not directly observable in browser UI: `createResource.ts:393-399`)* |
| BR-7 | All product collections are branch-scoped and permission-gated. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules:884-908`)* |
| BR-8 | **Updated:** Products workspace is live and accessible on **Growth Plan** (contradicts legacy `workspaceTiers.ts` claim of Enterprise-only). | Live UI (`2026-12-30`, `Demogym` / `Growth Plan`) |
| BR-9 | Low-stock flag: `lowStockThreshold>0 && availableQuantity<=lowStockThreshold`. | *(Legacy code reference — not directly observable in browser UI: `variantDenorm.ts`)* |

---

## 8. Validation Rules

### Client (Live UI & Legacy Zod)

- **Live `Add product`:** Required markers (`*`) on `Product name`, `Selling price`, `Category`, `Brand`; `HSN code` noted as needed for GST tax invoices.
- *(Legacy code reference — not directly observable in browser UI)* `ProductSchema`: `name` ≥1; `status` enum; `imageUrl` URL or empty.
- *(Legacy code reference — not directly observable in browser UI)* `ProductVariantSchema`: `productId`, `price` required; status enum; tax fields optional.
- *(Legacy code reference — not directly observable in browser UI)* `ProductCategorySchema`/`ProductBrandSchema`/`SupplierSchema`: `name` ≥1; status enum.

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

| Collection (perm index) | Read                      | Create/Update/Delete            |
| ----------------------- | ------------------------- | ------------------------------- |
| products (28)           | `products:read`           | `products:create/update/delete` |
| product-categories (29) | `product-categories:read` | …/create/update/delete          |
| product-brands (30)     | `product-brands:read`     | …                               |
| product-variants (31)   | `product-variants:read`   | …                               |
| suppliers (33)          | `suppliers:read`          | …                               |

All require `activeTenantClaim()==tenantId` + `activeBranchId==branchId`.

---

## 9. Permission Matrix

| Operation          | Staff                   | Super Admin |
| ------------------ | ----------------------- | ----------- |
| Manage products    | `products:*` *(legacy)* | ✅ *(legacy)* |
| Manage categories  | `product-categories:*` *(legacy)* | ✅ *(legacy)* |
| Manage brands      | `product-brands:*` *(legacy)* | ✅ *(legacy)* |
| Manage variants    | `product-variants:*` *(legacy)* | ✅ *(legacy)* |
| Manage suppliers   | `suppliers:*` *(legacy)* | ✅ *(legacy)* |
| Sell variant (POS) | `product-sales` feature *(legacy)* | ✅ *(legacy)* |

Tier: Live verified accessible on **Growth Plan** (previously documented as enterprise-only via legacy `workspaceTiers.ts`).

---

## 10. State Model

Product / variant / category / brand / supplier: `active`, `inactive`, `archived` *(legacy enum — not directly observable in browser UI)*. Live UI displays a `STATUS` column but provides no status picker on `Add product`.

---

## 11. Data Model *(legacy code reference — not directly observable in browser UI)*

### `.../products/{id}`

`name`, `description?`, `categoryId?`, `brandId?`, `status`, `trackInventory`, `imageUrl?`, `searchKeywords?`, audit (`createdBy`/`updatedBy`), timestamps.

### `.../product-variants/{id}`

`productId`, `variantName`, `displayName?`, `sku?`, `barcode?`, `price`, `mrp?`, `averageCost?`, `lastPurchaseCost?`, `costMethod`, `hsnCode?`, `gstRatePercent?`, `cessRatePercent?`, `trackInventory`, `allowBackorder`, `status`. Denorm: `productName`, `productImageUrl`, `productStatus`, `productTrackInventory`, `sellable`, `availableQuantity`, `lowStockThreshold`, `isLowStock`, `posSearchText`, `categoryId`, `brandId`, `searchKeywords`.

### `.../product-categories/{id}`, `product-brands/{id}`, `suppliers/{id}`

`name`, `status` (+ `parentCategoryId`/`sortOrder` for categories; `description?` for brands; live Supplier UI captures `contact person`, `phone`, `email`, `GSTIN`, `address`, `notes`).

### Relationships

- Variant → product (`productId`).
- Variant → inventory-balance (`12`) by variant id.
- Product → category/brand.
- Variant sold → order line (`07`) with cost/profit snapshot.

### Derived

- `sellable`, `availableQuantity`, `isLowStock` (denorm from inventory + status).

---

## 12. Business Calculations *(legacy code reference — not directly observable in browser UI)*

### 12.1 Sellability

`sellable = productStatus=='active' && variantStatus=='active'`. (`variantDenorm.ts:60`)

### 12.2 Low-stock flag

`isLowStock = lowStockThreshold>0 && availableQuantity<=lowStockThreshold`. (`buildStockDenormPatch`)

> Cost/profit (weighted average, gross profit) is computed in Inventory/Sales (`12`/`07`).

---

## 13. Side Effects *(legacy code reference — not directly observable in browser UI)*

| Operation       | Side effects                                             |
| --------------- | -------------------------------------------------------- |
| Create product  | Default variant + inventory balance created; denorm set. |
| Update product  | Variant denorm resynced.                                 |
| Sale of variant | Inventory movement + cost/profit snapshot (`12`/`07`).   |

---

## 14. Dependencies

**Upstream:** Tenant (branch scope, plan access), Authentication/permissions.

**Downstream:**

- **Inventory (`12`):** balances/movements keyed by variant.
- **Sales (`07`):** sells variants; `HSN code` used for GST tax invoices.
- **Reports (`15`):** `/reports/products` (`productSalesReporting.ts` legacy ref).

---

## 15. Failure Conditions *(legacy code reference — not directly observable in browser UI)*

| Scenario                            | Behavior                     |
| ----------------------------------- | ---------------------------- |
| Missing perm                        | Rule denies.                 |
| Tier without product module         | `WorkspaceGate` blocks page. |
| Invalid image URL                   | Zod validation error.        |
| Variant without `productId`/`price` | Validation error.            |

---

## 16. Edge Cases

- **Single-variant only (live confirmed):** All 9 catalog rows show `Default`; no multi-variant UI exists in `Add product`.
- **No GST/tax `%` rate field (live confirmed):** Only `HSN code` is exposed under `More options`; MRP/cost price is also absent from `Add product`.
- **No status picker (live confirmed):** Inactive/archived cannot be chosen in `Add product`.
- **Hard delete:** *(Legacy code reference — not directly observable in browser UI)* toast says "archived" but doc is removed.
- **Plan access discrepancy:** Legacy `workspaceTiers.ts` listed products as Enterprise-only, whereas live `2026-12-30` audit confirmed full access on **Growth Plan**.

---

## 17. External Integrations

| Integration      | Purpose                                   |
| ---------------- | ----------------------------------------- |
| Firebase Storage | Product image upload *(legacy code reference — not directly observable in browser UI)*. |
| Firestore        | Catalog storage; denormalization for POS *(legacy code reference — not directly observable in browser UI)*. |

---

## 18. Known Functional Limitations

| Item                             | Status                                      | Evidence |
| -------------------------------- | ------------------------------------------- | -------- |
| Multi-variant catalog UI         | **Schema-ready, UI single `'Default'`**     | Live UI (`2026-12-30`, all 9 rows show `Default`); *(legacy: `productCatalogActions.ts`)*. |
| Product status editing           | **Not present in `Add product`**            | Live UI (`2026-12-30`). |
| GST/tax `%` rate & MRP/cost price fields | **Not present in `Add product`**    | Live UI (`2026-12-30`); only `HSN code` present. |
| Soft delete / archive            | **Not implemented** *(legacy code ref)*     | *(Legacy: hard delete in `createResource.ts`.)* |
| Backorder (`allowBackorder`)     | **Field only** *(legacy code ref)*          | *(Legacy: no backorder logic.)* |

---

## 19. Traceability *(legacy code reference — not directly observable in browser UI)*

| Behavior      | Implementation |
| ------------- | -------------- |
| Schemas       | `src/features/products/model/schema.ts` |
| Services      | `src/features/products/{productsService,productVariantsService,productCategoriesService,productBrandsService,suppliersService}.ts` |
| Create/denorm | `src/features/products/services/productCatalogActions.ts`, `utils/variantDenorm.ts` |
| Catalog UI    | `src/features/products/components/ProductsCatalogPage.tsx`, `ProductsOverviewPage.tsx` |
| POS variants  | `src/features/sales/components/PosProductsTab.tsx` |
| Tier features | `src/configs/features.ts`, `workspaceTiers.ts` |
| Rules         | `firestore.rules` 884-908 (+ categories/brands/variants/suppliers) |
