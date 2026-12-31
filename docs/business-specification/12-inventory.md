# 12 — Inventory (Stock)

> **Live UI Audit:** Verified `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`).
>
> **Note on backend references:** Firestore paths, Zod schemas, Cloud Functions, transactions, security rules, and source file references preserved from the prior specification are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Tracks **stock balances** per product variant per branch, records **stock movements** (sales, purchases, returns, adjustments), maintains **weighted-average cost**, and computes **gross profit** on sales *(cost/profit internals: legacy code reference)*. Stock is the quantitative backing for the Products catalog (`11`).

### Scope

- Inventory balances at `/products/inventory` (default landing route from `/products`).
- Multi-product stock-in via `Add stock` dialog and full-page `/products/receive-stock`.
- **Manual stock adjustment (`Adjust stock` dialog — NOW LIVE)** with `Add`, `Remove`, and `Set count` modes.
- Stock movement audit log at `/products/movements`.
- Sale decrement and refund restock (via Sales `07`) *(legacy code reference — not directly observable in browser UI)*.
- Accessible on **Growth Plan** (live verified).

### Business Objectives

- Accurate on-hand quantities and stock valuation.
- Cost-of-goods and profit tracking per sale *(legacy code reference — not directly observable in browser UI)*.
- Auditable movement history.

### Responsibilities

- Maintain balances and weighted-average cost *(legacy code reference — not directly observable in browser UI)*.
- Append idempotent movement records *(legacy code reference — not directly observable in browser UI)*.
- Enforce stock sufficiency at sale *(legacy code reference — not directly observable in browser UI)*.

---

## 2. Business Concepts

| Concept                   | Definition |
| ------------------------- | ---------- |
| **Balance**               | Per-variant stock summary shown with `SELLABLE`, `ON HAND`, `AVG COST`, `STOCK VALUE`, and `SIGNAL`. *(Legacy schema: `.../inventory-balances/{variantId}` — not directly observable in browser UI.)* |
| **Movement**              | Stock change event logged with `WHEN`, `TYPE`, `PRODUCT`, `MEMBER`, `QTY Δ`, `TOTAL`, and `REASON`. *(Legacy schema: `.../inventory-movements/{id}` — not directly observable in browser UI.)* |
| **Weighted-average cost** | Cost method recalculated on stock-in; used as `unitCost` on sale *(legacy code reference — not directly observable in browser UI)*. |
| **Purchase receipt**      | Stock-in batch document (`Supplier`, `Bill no.`, lines, received date, note). *(Legacy schema: `.../purchase-receipts/{id}` with `draft`/`posted`/`voided` — not directly observable in browser UI.)* |
| **Stock adjustment**      | Manual count correction via `Adjust stock` (`Add`, `Remove`, or `Set count`) with reason codes and optional/required note. |
| **Gross profit**          | `lineRevenue - lineCost` snapshot on sold lines *(legacy code reference — not directly observable in browser UI)*. |
| **Low stock**             | `availableQuantity <= lowStockThreshold` (threshold > 0) *(legacy code reference — not directly observable in browser UI)*. |
| **Restock policy**        | Refund choice: `restock` / `no_restock` / `not_applicable` *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                                | Responsibilities / Permissions |
| ------------------------------------ | ------------------------------ |
| **Admin (live tested)**              | View balances/movements, receive stock (`Add stock`), and adjust stock (`Adjust stock`) on `Growth Plan`. |
| **Staff with `inventory:read`**      | View balances/movements *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `inventory:update`**    | Post purchases/balances/movements (client transactions) *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `purchase-receipts:*`** | Manage receipts *(legacy code reference — not directly observable in browser UI)*. |
| **Sale engine (Cloud Function)**     | Decrement on sale; restock on refund *(legacy code reference — not directly observable in browser UI)*. |
| **Super Admin**                      | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                                 | Type               | Live Behavior / Notes |
| ------------------------------------------- | ------------------ | --------------------- |
| `/products`                                 | Route              | **Redirects to `/products/inventory`**. Top view radios across workspace: `Inventory`, `Catalog`, `Suppliers`, `Movements`. |
| `/products/inventory`                       | Route              | Balance grid with `Add stock` and **`Adjust stock`** actions per row. No CSV export or void button on this page. |
| `/products/receive-stock`                   | Route              | Full-page stock-in form (same fields as `Add stock` dialog). |
| `/products/movements`                       | Route              | Movement history with search and period radios. No movement-type filter dropdown, no CSV export, no void. |
| `/products/reports`                         | Route              | **Redirects to `/reports/products`** (`15 — Reports`). |
| `postPurchaseReceipt`                       | Client transaction | Stock-in *(legacy code reference — not directly observable in browser UI)*. |
| `repo.fulfillProductSale` / `returnProductSale` | Cloud Function | Sale decrement / refund restock *(legacy code reference — not directly observable in browser UI)*. |
| `useLowStockVariants`                       | Hook               | Low-stock watchlist *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Stock balances (`/products/inventory`)

- **Purpose:** Current quantities and valuation.
- **Live table columns:** Image, `PRODUCT`, `VARIANT` (all 9 observed rows show `Default`), `SELLABLE`, `ON HAND`, `AVG COST`, `STOCK VALUE`, `SIGNAL`, `ACTIONS` (`Add stock`, **`Adjust stock`**).
- **Absent controls:** No CSV export and no void button on `/products/inventory`.

### 5.2 Receive stock / Purchase (`Add stock` dialog & `/products/receive-stock`)

- **Purpose:** Add inventory (supports multi-product batching).
- **Live fields:**
  - `Find a product` (multi-product batching)
  - Live stock preview (e.g. `In stock 999 → 1000`)
  - `QUANTITY` stepper (default `1`)
  - `COST / UNIT` (prefilled from last cost, hint e.g. `Last paid ₹450`)
  - `TOTAL`
  - `Remove` (line action)
  - `Supplier (optional)`
  - `Bill no. (optional)`
  - Expandable `Received today` date picker
  - Expandable `Add note`
- **Absent fields:** No tax, discount, batch, expiry, or payment-status fields.
- **Legacy posting flow *(not directly observable in browser UI)*:** Creates `purchase-receipts` draft → `postPurchaseReceipt` writes `purchase_receipt` movements, updates balance + weighted-average cost + variant cost fields, sets receipt `posted`.

### 5.3 Manual stock adjustment (`Adjust stock` dialog — NEW, live verified)

- **Purpose:** Correct or write off stock counts directly from `/products/inventory` (previously documented as "Not wired").
- **Live fields & modes:**
  - `Variant` combobox
  - Summary text: `In stock: ... · Avg cost ₹...`
  - Mode toggle: **`Add`**, **`Remove`**, **`Set count`**
  - **`Remove` (default mode):**
    - `Quantity`
    - `Reason` (**10 options**): `Entry error`, `Physical count`, `Damaged`, `Expired`, `Lost / theft`, `Dispute (note required)`, `Return to supplier`, `Internal use`, `Sold outside system`, `Other (note required)`
    - `Note`
  - **`Add` mode:**
    - `Quantity`
    - `Reason` (**4 options**): `Entry error`, `Physical count`, `Dispute (note required)`, `Other (note required)`
    - `Note`
  - **`Set count` mode:**
    - `Counted on shelf`
    - `Reason` (defaults to `Physical count`)
    - `Note`

### 5.4 Sale decrement *(legacy code reference — not directly observable in browser UI)*

- **Description:** `fulfillProductSale` (server) writes `sale` movement (`-quantity`), updates balance, snapshots `unitCost`/`grossProfit` onto order line. Skipped if `trackInventory == false`.

### 5.5 Refund restock *(legacy code reference — not directly observable in browser UI)*

- **Description:** When `restockPolicy == 'restock'`, `returnProductSale` writes `return` movement (`+quantity`).

### 5.6 Movement audit (`/products/movements`)

- **Purpose:** Traceability.
- **Live controls:**
  - `Search movement...`
  - Period radios: `Today`, `Last 7 days`, `This month` (default), `Last 30 days`, `Last 90 days`
- **Absent controls:** No movement-type filter dropdown, no CSV export, no void.
- **Live table columns:** Image, `WHEN`, `TYPE` (observed: `Sale`, `Purchase`, `Return`), `PRODUCT`, `MEMBER` (link), `QTY Δ`, `TOTAL`, `REASON`.

---

## 6. Business Workflows

### 6.1 Receive stock (primary)

1. Staff opens `Add stock` dialog (or `/products/receive-stock`), picks one or more products via `Find a product`.
2. Sets `QUANTITY` and `COST / UNIT` (prefilled from last paid cost), checks live stock preview (`In stock 999 → 1000`) and `TOTAL`.
3. Optionally sets `Supplier`, `Bill no.`, `Received today` date, and `Add note`.
4. *(Legacy code reference — not directly observable in browser UI)* `postPurchaseReceipt` recalculates weighted-average cost, increments balance, writes `purchase_receipt` movement(s), updates variant `averageCost`/`lastPurchaseCost`, and sets receipt `posted`.

### 6.2 Adjust stock (alternate — live verified)

1. Staff clicks `Adjust stock` on a row in `/products/inventory`.
2. Selects `Variant`, picks mode (`Remove`, `Add`, or `Set count`).
3. Enters `Quantity` (or `Counted on shelf` for `Set count`), picks `Reason`, and supplies `Note` (required for `Dispute (note required)` and `Other (note required)`).

### 6.3 Sale decrement (downstream — *legacy code reference*)

1. POS sells variant; `fulfillProductSale` reads balance.
2. If insufficient stock → `failed-precondition`.
3. Movement `sale` (`-qty`), balance updated; line gets `unitCost`/`lineCostTotal`/`grossProfit`/`averageCostAtSale`.

### 6.4 Refund restock (exceptional — *legacy code reference*)

1. Refund with product lines + `restock` policy.
2. `returnProductSale` writes `return` movement (`+qty`); idempotent by movement id.

### 6.5 State Diagram — Purchase receipt *(legacy code reference — not directly observable in browser UI)*

```text
draft --postPurchaseReceipt--> posted
draft/posted --(schema)--> voided   (void path not wired in UI)
```

---

## 7. Business Rules

| #     | Rule                                                                                                  | Source / Verification |
| ----- | ----------------------------------------------------------------------------------------------------- | --------------------- |
| BR-1  | Balance doc id = variant id; per-branch. | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts:53`)* |
| BR-2  | Movement types: `sale`, `opening_stock`, `purchase_receipt`, `adjustment`, `return`, `transfer_in`, `transfer_out`. Live UI observed `Sale`, `Purchase`, `Return`. | Live UI (`2026-12-30`); *(legacy: `schema.ts:8-16`)* |
| BR-3  | Sale uses balance `averageCost` as `unitCost`; no recompute on sale. | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts`)* |
| BR-4  | Weighted-average recalculated on stock-in (receipts/adjustments-in). | *(Legacy code reference — not directly observable in browser UI: `cost.ts:11-34`, `productCost.ts`)* |
| BR-5  | Sale skipped when `trackInventory == false` (zero cost, no movement). | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts:24-162`)* |
| BR-6  | Insufficient stock at sale → `failed-precondition`. | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts`)* |
| BR-7  | Sale movement id `stock_sale_{orderId}_{lineId}` (idempotent). | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts`)* |
| BR-8  | Return movement id `stock_return_{refundPaymentId}_{orderId}_{lineId}` (idempotent). | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts:169-272`)* |
| BR-9  | Restock only when `restockPolicy == 'restock'` and full-refund reversal path. | *(Legacy code reference — not directly observable in browser UI: `refundPaymentHandler.ts`, `fulfillmentReversal.ts`)* |
| BR-10 | `gross profit = lineRevenue - lineCostTotal`. | *(Legacy code reference — not directly observable in browser UI: `productInventory.ts:105-106,159`)* |
| BR-11 | Low stock: `lowStockThreshold>0 && availableQuantity<=lowStockThreshold`. | *(Legacy code reference — not directly observable in browser UI: `variantDenorm.ts`)* |
| BR-12 | Balances/movements created via `inventory:update`; movements/balances not deletable. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules:992-1021`)* |
| BR-13 | `Adjust stock` enforces `note required` label on `Dispute (note required)` and `Other (note required)` reasons in `Add` and `Remove` modes. | Live UI (`2026-12-30`) |

---

## 8. Validation Rules

### Client (Live UI & Legacy Zod)

- **Live `Add stock`:** `QUANTITY` defaults to `1`; `COST / UNIT` prefills last cost.
- **Live `Adjust stock`:** `Dispute (note required)` and `Other (note required)` indicate mandatory note; `Set count` accepts `Counted on shelf` with default reason `Physical count`.
- *(Legacy code reference — not directly observable in browser UI)* `InventoryBalanceSchema`: `variantId`/`productId` required; quantities ≥0; cost ≥0; defaults 0.
- *(Legacy code reference — not directly observable in browser UI)* `InventoryMovementSchema`: `variantId`/`productId`/`type`/`quantityDelta` + before/after/cost fields.
- *(Legacy code reference — not directly observable in browser UI)* `PurchaseReceiptSchema`: status `draft/posted/voided`.

### Server / transaction *(legacy code reference — not directly observable in browser UI)*

- Stock sufficiency at sale.
- Idempotent movement ids.
- Weighted-average recompute on stock-in.

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

| Collection (perm)        | Read                     | Create             | Update             | Delete    |
| ------------------------ | ------------------------ | ------------------ | ------------------ | --------- |
| inventory-balances (32)  | `inventory:read`         | `inventory:update` | `inventory:update` | `false`   |
| inventory-movements (32) | `inventory:read`         | `inventory:update` | `false`            | `false`   |
| purchase-receipts        | `purchase-receipts:read` | `:create`          | `:update`          | `:delete` |

---

## 9. Permission Matrix

| Operation               | Staff                                      | Server | Super Admin |
| ----------------------- | ------------------------------------------ | ------ | ----------- |
| View balances/movements | `inventory:read` *(legacy)*                | ✅     | ✅          |
| Receive / adjust stock  | `inventory:update` + `purchase-receipts:*` *(legacy)* | — | ✅ |
| Sale decrement          | —                                          | ✅     | ✅          |
| Refund restock          | —                                          | ✅     | ✅          |
| Delete balance/movement | ❌ *(legacy rule `false`)*                 | ✅     | ❌          |

---

## 10. State Model

- **Balance:** mutable; never deleted *(legacy code reference — not directly observable in browser UI)*.
- **Movement:** append-only; never updated/deleted *(legacy code reference — not directly observable in browser UI)*.
- **Purchase receipt:** `draft → posted`; `voided` (schema only, no UI void control observed).

---

## 11. Data Model *(legacy code reference — not directly observable in browser UI)*

### `.../inventory-balances/{variantId}`

`variantId`, `productId`, `quantityOnHand`, `quantityReserved` (always 0), `availableQuantity`, `averageCost`, `stockValue`, `lowStockThreshold?`, `lastMovementId?`, `lastMovementAt?`, `updatedAt?`.

### `.../inventory-movements/{id}`

`variantId`, `productId`, `type`, `quantityDelta`, `quantityBefore`, `quantityAfter`, `unitCost`, `totalCost`, `averageCostBefore`, `averageCostAfter`, `reason?`, `supplierId?`, `purchaseReceiptId?`, `orderId?`, `invoiceId?`, `saleLineId?`, `idempotencyKey?`, `createdAt?`, `createdBy?`.

### `.../purchase-receipts/{id}`

Supplier, lines (variant/qty/cost), `status`, totals.

### Relationships

- Balance/movement ↔ variant (`11`).
- Movement → order/invoice (sale), purchase-receipt/supplier (stock-in), refund (return).

### Derived / audit

- Variant denorm: `availableQuantity`, `isLowStock`, `averageCost`, `lastPurchaseCost`.
- Movements are the audit trail; balances carry `lastMovementId/At`.

---

## 12. Business Calculations *(legacy code reference — not directly observable in browser UI)*

### 12.1 Weighted-average cost (stock-in)

`newAvg = (oldQty*oldAvg + recvQty*recvCost) / (oldQty + recvQty)`. (`cost.ts:11-34`)

### 12.2 Sale cost & profit

`unitCost = averageCostBefore`; `lineCostTotal = qty*unitCost`; `grossProfit = lineRevenue - lineCostTotal`. (`productInventory.ts`)

### 12.3 Stock value

`stockValue = quantityOnHand * averageCost`.

### 12.4 Reporting COGS/profit

COGS from `catalogSnapshot.lineCostTotal` (fallback `unitCost*qty`); gross profit from snapshot or `revenue - cogs`. (`productSalesReporting.ts`)

---

## 13. Side Effects *(legacy code reference — not directly observable in browser UI)*

| Operation          | Side effects                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Receive stock      | Balance↑, weighted-avg cost recompute, variant cost denorm, movement(s), receipt `posted`. |
| Sale               | Balance↓, movement `sale`, line cost/profit snapshot, variant denorm.                      |
| Refund restock     | Balance↑, movement `return`.                                                               |
| Any balance change | Variant `availableQuantity`/`isLowStock` denorm updated.                                   |

---

## 14. Dependencies

**Upstream:** Products (`11`, variants), Suppliers, Sales (`07`, sale/refund), Tenant (branch/tier).

**Downstream:**

- **Products (`11`):** denorm stock/cost.
- **Sales (`07`):** stock sufficiency + profit snapshot.
- **Reports (`15`):** `/reports/products` (stock value, COGS, profit, low-stock).

---

## 15. Failure Conditions *(legacy code reference — not directly observable in browser UI)*

| Scenario                          | Behavior               |
| --------------------------------- | ---------------------- |
| Sale exceeds stock (tracked)      | `failed-precondition`. |
| Missing `inventory:update`        | Rule denies write.     |
| Delete movement/balance           | Rule denies (`false`). |
| Duplicate sale/return movement id | Idempotent no-op.      |
| Stock-in with zero/negative qty   | Schema validation.     |

---

## 16. Edge Cases

- **`trackInventory == false`:** sales/returns skip stock entirely *(legacy code reference — not directly observable in browser UI)*.
- **`quantityReserved`:** always 0 — reservation not implemented *(legacy code reference — not directly observable in browser UI)*.
- **`opening_stock`:** posting supported but UI uses `purchase_receipt` (seeds use opening stock) *(legacy code reference — not directly observable in browser UI)*.
- **`transfer_in`/`transfer_out`:** enum only; no posting *(legacy code reference — not directly observable in browser UI)*.
- **Manual adjustment is now live:** `Adjust stock` dialog on `/products/inventory` exposes `Add` (4 reasons), `Remove` (10 reasons), and `Set count` (default `Physical count`).
- **Returns:** use existing `averageCost`; no cost recompute *(legacy code reference — not directly observable in browser UI)*.

---

## 17. External Integrations *(legacy code reference — not directly observable in browser UI)*

| Integration            | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| Firestore transactions | Atomic balance + movement writes (client + server). |

> No inventory Cloud Function callables; purchases/adjustments are client transactions, sales/refunds run inside Sales functions.

---

## 18. Known Functional Limitations

| Item                                        | Status                  | Evidence |
| ------------------------------------------- | ----------------------- | -------- |
| Manual adjustment UI (`Adjust stock`)       | **NOW LIVE**            | Live UI (`2026-12-30`): `Add` / `Remove` / `Set count` modes on `/products/inventory`. |
| CSV export on Inventory / Movements         | **Not present**         | Live UI (`2026-12-30`): no export button on `/products/inventory` or `/products/movements`. |
| Movement-type filter dropdown               | **Not present**         | Live UI (`2026-12-30`): `/products/movements` only has search and period radios. |
| Purchase tax / discount / batch / expiry / payment-status fields | **Not present** | Live UI (`2026-12-30`): absent in `Add stock` and `/products/receive-stock`. |
| Receipt void                                | **Not present in UI**   | Live UI (`2026-12-30`); *(legacy schema has `voided`)*. |
| Stock reservations                          | **Not implemented** *(legacy code ref)* | `quantityReserved` always 0. |
| Stock transfers                             | **Schema only** *(legacy code ref)* | `transfer_in/out` not posted. |
| Opening-stock UI                            | **Not exposed** *(legacy code ref)* | Only seeds. |
| Low-stock alerts (push/scheduled)           | **Not implemented** *(legacy code ref)* | UI signals only. |
| Cost recompute on return                    | **Not done** *(legacy code ref)* | Uses existing avg cost. |

---

## 19. Traceability *(legacy code reference — not directly observable in browser UI)*

| Behavior                         | Implementation |
| -------------------------------- | -------------- |
| Schemas                          | `src/features/products/model/schema.ts` (balance/movement/receipt) |
| Services                         | `src/features/products/{inventoryBalancesService,inventoryMovementsService,purchaseReceiptsService}.ts` |
| Stock-in / adjustment            | `src/features/products/services/inventoryPosting.ts` |
| Cost (client)                    | `src/features/products/utils/cost.ts`, `variantDenorm.ts` |
| Sale decrement / return (server) | `functions/src/sales/productInventory.ts`, `repository.ts:260-277`, `productCost.ts` |
| Refund restock                   | `functions/src/sales/{refundPaymentHandler.ts,fulfillmentReversal.ts}` |
| Reporting                        | `src/features/products/**/productSalesReporting.ts`, `productOverviewMetrics.ts` |
| UI                               | `src/features/products/components/{ProductsInventoryPage,ProductsReceiveStockPage,ProductsMovementsPage}.tsx`, `AddStockForm.tsx` |
| Rules                            | `firestore.rules` 992-1021 (+ purchase-receipts 1051+) |
