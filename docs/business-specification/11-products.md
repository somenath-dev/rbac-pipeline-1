# 11 — Products (Catalog)

## 1. Module Overview

### Purpose

The Products module is the **retail catalog**: products, their variants (the sellable units), categories, brands, and suppliers. Variants carry price, tax classification, and denormalized stock for POS. Stock quantities themselves are owned by the Inventory module (`12`).

### Scope

- Product / variant / category / brand / supplier catalog.
- POS sellability denormalization.
- Tier-gated product sub-modules (enterprise).

> Stock movements, balances, purchases, and cost are covered in `12 — Inventory`.

### Business Objectives

- Maintain a retail catalog sold via POS.
- Snapshot cost/profit onto sales for reporting.

### Responsibilities

- Persist catalog entities (branch-scoped).
- Keep variant denorm fields (`sellable`, `availableQuantity`, `isLowStock`) in sync.

---

## 2. Business Concepts

| Concept           | Definition                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Product**       | `.../products/{id}`: catalog item — name, category, brand, status, `trackInventory`, image. No price on the product. |
| **Variant**       | `.../product-variants/{id}`: the sellable unit — `price`, `sku`, `barcode`, tax fields, status; FK `productId`.      |
| **Category**      | `.../product-categories/{id}`: optional hierarchy (`parentCategoryId`).                                              |
| **Brand**         | `.../product-brands/{id}`.                                                                                           |
| **Supplier**      | `.../suppliers/{id}`: stock source (used by purchases).                                                              |
| **Sellable**      | Variant flag = product active AND variant active.                                                                    |
| **Denorm fields** | Variant copies of product/stock data for POS queries.                                                                |

---

## 3. Actors

| Actor                                                 | Responsibilities / Permissions |
| ----------------------------------------------------- | ------------------------------ |
| **Staff with `products:*`**                           | Manage products.               |
| **Staff with `product-categories/brands/variants:*`** | Manage those catalogs.         |
| **Staff with `suppliers:*`**                          | Manage suppliers.              |
| **POS staff**                                         | Read sellable variants.        |
| **Super Admin**                                       | Full access.                   |

---

## 4. Entry Points

| Entry point                                                           | Type     | Trigger                          |
| --------------------------------------------------------------------- | -------- | -------------------------------- |
| `/products` (`ProductsOverviewPage`)                                  | Route    | KPIs, low-stock watchlist.       |
| `/products/catalog*` (`ProductsCatalogPage`)                          | Route    | Products/Categories/Brands CRUD. |
| `/products/suppliers*`                                                | Route    | Supplier CRUD.                   |
| `/products/inventory*`, `/receive-stock*`, `/movements*`, `/reports*` | Routes   | Inventory (`12`).                |
| `PosProductsTab`                                                      | UI       | Sell variants.                   |
| `productsApi`, `productVariantsApi`, etc.                             | Services | CRUD.                            |

---

## 5. Features

### 5.1 Product catalog CRUD

- **Purpose:** Manage retail products.
- **Description:** Create product + a single `'Default'` variant (name, description, category, brand, image, price, SKU, barcode, lowStockThreshold, trackInventory). Update product + variant denorm resync.
- **Preconditions:** `products:*`; product module tier access (enterprise).
- **Postconditions:** Product + variant persisted; denorm updated.

### 5.2 Categories & brands

- **Purpose:** Organize catalog.
- **Description:** Full CRUD with status; categories support `parentCategoryId` + `sortOrder`.

### 5.3 Suppliers

- **Purpose:** Stock sources for purchases.
- **Description:** CRUD with status.

### 5.4 POS sellability

- **Purpose:** Expose only valid variants for sale.
- **Description:** `useSellablePosVariants()` filters `sellable == true`; `useLowStockVariants()` filters `isLowStock == true`.

---

## 6. Business Workflows

### 6.1 Create product (primary)

1. Staff fills `ProductForm` (only on create) and submits.
2. `createProductWithDefaultVariant` writes product, then a `'Default'` variant with price/SKU/barcode + denorm fields + inventory balance.

### 6.2 Update product (alternate)

1. Update product doc.
2. `syncAllVariantsForProduct` refreshes denorm (`productName`, `productImageUrl`, `sellable`, etc.).

### 6.3 Delete product (alternate)

1. `productsApi.useDelete` → hard `deleteDoc` (UI toast says "archived" but no soft-delete occurs).

### 6.4 Sell variant (downstream)

1. POS lists sellable variants; sale decrements stock (`12`/`07`).

### 6.5 State Diagram — Product/Variant status

```
active  <-->  inactive  <-->  archived   (enum supports all; UI lacks status picker)
```

---

## 7. Business Rules

| #    | Rule                                                                                                                     | Source                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| BR-1 | Product requires `name`; `status` default `active`; `trackInventory` default true; price/SKU/barcode are on the variant. | `products/model/schema.ts`        |
| BR-2 | Variant requires `productId` + `price`; `status` default `active`; `costMethod` `weighted_average`.                      | `ProductVariantSchema`            |
| BR-3 | `sellable = productStatus=='active' && variantStatus=='active'`.                                                         | `variantDenorm.ts:60`             |
| BR-4 | Catalog create always makes one `'Default'` variant.                                                                     | `productCatalogActions.ts:25`     |
| BR-5 | Product update resyncs variant denorm fields.                                                                            | `ProductsCatalogPage.tsx:421-432` |
| BR-6 | Product delete is a hard delete.                                                                                         | `createResource.ts:393-399`       |
| BR-7 | All product collections are branch-scoped and permission-gated.                                                          | `firestore.rules:884-908`         |
| BR-8 | Product modules are enterprise-tier only (not in lower tier module lists).                                               | `workspaceTiers.ts`               |
| BR-9 | Low-stock flag: `lowStockThreshold>0 && availableQuantity<=lowStockThreshold`.                                           | `variantDenorm.ts`                |

---

## 8. Validation Rules

### Client (Zod)

- `ProductSchema`: `name` ≥1; `status` enum; `imageUrl` URL or empty.
- `ProductVariantSchema`: `productId`, `price` required; status enum; tax fields optional.
- `ProductCategorySchema`/`ProductBrandSchema`/`SupplierSchema`: `name` ≥1; status enum.

### Firestore Rules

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
| Manage products    | `products:*`            | ✅          |
| Manage categories  | `product-categories:*`  | ✅          |
| Manage brands      | `product-brands:*`      | ✅          |
| Manage variants    | `product-variants:*`    | ✅          |
| Manage suppliers   | `suppliers:*`           | ✅          |
| Sell variant (POS) | `product-sales` feature | ✅          |

Tier: all product features enterprise-only (or bypassed when no plan set / `gateActive` false).

---

## 10. State Model

Product / variant / category / brand / supplier: `active`, `inactive`, `archived` (enum). UI currently only sets `active`; no status picker → inactive/archived not reachable via UI.

---

## 11. Data Model

### `.../products/{id}`

`name`, `description?`, `categoryId?`, `brandId?`, `status`, `trackInventory`, `imageUrl?`, `searchKeywords?`, audit (`createdBy`/`updatedBy`), timestamps.

### `.../product-variants/{id}`

`productId`, `variantName`, `displayName?`, `sku?`, `barcode?`, `price`, `mrp?`, `averageCost?`, `lastPurchaseCost?`, `costMethod`, `hsnCode?`, `gstRatePercent?`, `cessRatePercent?`, `trackInventory`, `allowBackorder`, `status`. Denorm: `productName`, `productImageUrl`, `productStatus`, `productTrackInventory`, `sellable`, `availableQuantity`, `lowStockThreshold`, `isLowStock`, `posSearchText`, `categoryId`, `brandId`, `searchKeywords`.

### `.../product-categories/{id}`, `product-brands/{id}`, `suppliers/{id}`

`name`, `status` (+ `parentCategoryId`/`sortOrder` for categories; `description?` for brands/suppliers).

### Relationships

- Variant → product (`productId`).
- Variant → inventory-balance (`12`) by variant id.
- Product → category/brand.
- Variant sold → order line (`07`) with cost/profit snapshot.

### Derived

- `sellable`, `availableQuantity`, `isLowStock` (denorm from inventory + status).

---

## 12. Business Calculations

### 12.1 Sellability

`sellable = productStatus=='active' && variantStatus=='active'`. (`variantDenorm.ts:60`)

### 12.2 Low-stock flag

`isLowStock = lowStockThreshold>0 && availableQuantity<=lowStockThreshold`. (`buildStockDenormPatch`)

> Cost/profit (weighted average, gross profit) is computed in Inventory/Sales (`12`/`07`).

---

## 13. Side Effects

| Operation       | Side effects                                             |
| --------------- | -------------------------------------------------------- |
| Create product  | Default variant + inventory balance created; denorm set. |
| Update product  | Variant denorm resynced.                                 |
| Sale of variant | Inventory movement + cost/profit snapshot (`12`/`07`).   |

---

## 14. Dependencies

**Upstream:** Tenant (branch scope, enterprise tier), Authentication/permissions.

**Downstream:**

- **Inventory (`12`):** balances/movements keyed by variant.
- **Sales (`07`):** sells variants.
- **Reports (`15`):** product sales/profit (`productSalesReporting.ts`).

---

## 15. Failure Conditions

| Scenario                            | Behavior                     |
| ----------------------------------- | ---------------------------- |
| Missing perm                        | Rule denies.                 |
| Tier without product module         | `WorkspaceGate` blocks page. |
| Invalid image URL                   | Zod validation error.        |
| Variant without `productId`/`price` | Validation error.            |

---

## 16. Edge Cases

- **Single-variant only:** schema supports multiple variants but UI creates only `'Default'`.
- **Hard delete:** toast says "archived" but doc is removed.
- **No status editing:** inactive/archived unreachable in UI.
- **No-plan bypass:** when `gateActive` is false (no plan set), product modules become accessible.

---

## 17. External Integrations

| Integration      | Purpose                                   |
| ---------------- | ----------------------------------------- |
| Firebase Storage | Product image upload.                     |
| Firestore        | Catalog storage; denormalization for POS. |

---

## 18. Known Functional Limitations

| Item                             | Status                                  | Evidence                    |
| -------------------------------- | --------------------------------------- | --------------------------- |
| Multi-variant catalog UI         | **Schema-ready, UI single `'Default'`** | `productCatalogActions.ts`. |
| Product status editing           | **Enum only, no UI control**            | `ProductForm`.              |
| Soft delete / archive            | **Not implemented**                     | Hard delete.                |
| Product modules below enterprise | **Not in tier lists**                   | `workspaceTiers.ts`.        |
| Backorder (`allowBackorder`)     | **Field only**                          | No backorder logic.         |

---

## 19. Traceability

| Behavior      | Implementation                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Schemas       | `src/features/products/model/schema.ts`                                                                                            |
| Services      | `src/features/products/{productsService,productVariantsService,productCategoriesService,productBrandsService,suppliersService}.ts` |
| Create/denorm | `src/features/products/services/productCatalogActions.ts`, `utils/variantDenorm.ts`                                                |
| Catalog UI    | `src/features/products/components/ProductsCatalogPage.tsx`, `ProductsOverviewPage.tsx`                                             |
| POS variants  | `src/features/sales/components/PosProductsTab.tsx`                                                                                 |
| Tier features | `src/configs/features.ts`, `workspaceTiers.ts`                                                                                     |
| Rules         | `firestore.rules` 884-908 (+ categories/brands/variants/suppliers)                                                                 |
