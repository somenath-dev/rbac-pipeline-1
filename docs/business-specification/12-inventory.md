# 12 — Inventory (Stock)

## 1. Module Overview

### Purpose

Tracks **stock balances** per product variant per branch, records **stock movements** (sales, purchases, returns, adjustments), maintains **weighted-average cost**, and computes **gross profit** on sales. Stock is the quantitative backing for the Products catalog (`11`).

### Scope

- Inventory balances (`inventory-balances/{variantId}`).
- Inventory movements (`inventory-movements`).
- Purchase receipts (stock-in) and supplier sourcing.
- Sale decrement and refund restock (via Sales `07`).
- Cost/profit computation and reporting.

### Business Objectives

- Accurate on-hand quantities and stock valuation.
- Cost-of-goods and profit tracking per sale.
- Auditable movement history.

### Responsibilities

- Maintain balances and weighted-average cost.
- Append idempotent movement records.
- Enforce stock sufficiency at sale.

---

## 2. Business Concepts

| Concept                   | Definition                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Balance**               | `.../inventory-balances/{variantId}`: `quantityOnHand`, `quantityReserved`, `availableQuantity`, `averageCost`, `stockValue`, `lowStockThreshold`. |
| **Movement**              | `.../inventory-movements/{id}`: a stock change with `type`, `quantityDelta`, before/after, cost.                                                   |
| **Weighted-average cost** | Cost method recalculated on stock-in; used as `unitCost` on sale.                                                                                  |
| **Purchase receipt**      | `.../purchase-receipts/{id}`: stock-in document (`draft`/`posted`/`voided`).                                                                       |
| **Gross profit**          | `lineRevenue - lineCost` snapshot on sold lines.                                                                                                   |
| **Low stock**             | `availableQuantity <= lowStockThreshold` (threshold > 0).                                                                                          |
| **Restock policy**        | Refund choice: `restock` / `no_restock` / `not_applicable`.                                                                                        |

---

## 3. Actors

| Actor                                | Responsibilities / Permissions                           |
| ------------------------------------ | -------------------------------------------------------- |
| **Staff with `inventory:read`**      | View balances/movements.                                 |
| **Staff with `inventory:update`**    | Post purchases/balances/movements (client transactions). |
| **Staff with `purchase-receipts:*`** | Manage receipts.                                         |
| **Sale engine (Cloud Function)**     | Decrement on sale; restock on refund.                    |
| **Super Admin**                      | Full access.                                             |

---

## 4. Entry Points

| Entry point                                             | Type               | Trigger                          |
| ------------------------------------------------------- | ------------------ | -------------------------------- |
| `/products/inventory*` (`ProductsInventoryPage`)        | Route              | Balance grid + add-stock dialog. |
| `/products/receive-stock*` (`ProductsReceiveStockPage`) | Route              | Full-page stock-in.              |
| `/products/movements*` (`ProductsMovementsPage`)        | Route              | Read-only audit (30d).           |
| `postPurchaseReceipt`                                   | Client transaction | Stock-in.                        |
| `repo.fulfillProductSale`                               | Cloud Function     | Sale decrement.                  |
| `repo.returnProductSale`                                | Cloud Function     | Refund restock.                  |
| `useLowStockVariants`                                   | Hook               | Low-stock watchlist.             |

---

## 5. Features

### 5.1 Stock balances

- **Purpose:** Current quantities and valuation.
- **Description:** One balance doc per variant; denormalized to variant (`availableQuantity`, `isLowStock`).
- **Postconditions:** Grid shows available/on-hand/avg cost/stock value/low-stock chip.

### 5.2 Receive stock (purchase)

- **Purpose:** Add inventory.
- **Description:** Create `purchase-receipts` draft → `postPurchaseReceipt` writes movements (`purchase_receipt`), updates balance + weighted-average cost + variant cost fields; sets receipt `posted`.
- **Preconditions:** `purchase-receipts:*` + `ProductPurchases` feature.
- **Postconditions:** Stock increased; movements appended.

### 5.3 Sale decrement

- **Purpose:** Reduce stock on sale.
- **Description:** `fulfillProductSale` (server) writes `sale` movement (`-quantity`), updates balance; snapshots `unitCost`/`grossProfit` onto order line. Skipped if `trackInventory == false`.
- **Postconditions:** Stock reduced; profit recorded.

### 5.4 Refund restock

- **Purpose:** Return stock on refund.
- **Description:** When `restockPolicy == 'restock'`, `returnProductSale` writes `return` movement (`+quantity`).

### 5.5 Movement audit

- **Purpose:** Traceability.
- **Description:** Read-only movement list (last 30 days, limit 200).

---

## 6. Business Workflows

### 6.1 Receive stock (primary)

1. Staff opens `AddStockForm`, selects supplier + variants + quantities/costs.
2. Create receipt (`draft`) → `postPurchaseReceipt`.
3. Per line: weighted-average cost recalculated, balance increased, movement `purchase_receipt` written; variant `averageCost`/`lastPurchaseCost` updated.
4. Receipt set `posted`.

### 6.2 Sale decrement (downstream)

1. POS sells variant; `fulfillProductSale` reads balance.
2. If insufficient stock → `failed-precondition`.
3. Movement `sale` (`-qty`), balance updated; line gets `unitCost`/`lineCostTotal`/`grossProfit`/`averageCostAtSale`.

### 6.3 Refund restock (exceptional)

1. Refund with product lines + `restock` policy.
2. `returnProductSale` writes `return` movement (`+qty`); idempotent by movement id.

### 6.4 State Diagram — Purchase receipt

```
draft --postPurchaseReceipt--> posted
draft/posted --(schema)--> voided   (void path not wired in UI)
```

---

## 7. Business Rules

| #     | Rule                                                                                                  | Source                                              |
| ----- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| BR-1  | Balance doc id = variant id; per-branch.                                                              | `productInventory.ts:53`                            |
| BR-2  | Movement types: sale, opening_stock, purchase_receipt, adjustment, return, transfer_in, transfer_out. | `schema.ts:8-16`                                    |
| BR-3  | Sale uses balance `averageCost` as `unitCost`; no recompute on sale.                                  | `productInventory.ts`                               |
| BR-4  | Weighted-average recalculated on stock-in (receipts/adjustments-in).                                  | `cost.ts:11-34`, `productCost.ts`                   |
| BR-5  | Sale skipped when `trackInventory == false` (zero cost, no movement).                                 | `productInventory.ts:24-162`                        |
| BR-6  | Insufficient stock at sale → `failed-precondition`.                                                   | `productInventory.ts`                               |
| BR-7  | Sale movement id `stock_sale_{orderId}_{lineId}` (idempotent).                                        | `productInventory.ts`                               |
| BR-8  | Return movement id `stock_return_{refundPaymentId}_{orderId}_{lineId}` (idempotent).                  | `productInventory.ts:169-272`                       |
| BR-9  | Restock only when `restockPolicy == 'restock'` and full-refund reversal path.                         | `refundPaymentHandler.ts`, `fulfillmentReversal.ts` |
| BR-10 | `gross profit = lineRevenue - lineCostTotal`.                                                         | `productInventory.ts:105-106,159`                   |
| BR-11 | Low stock: `lowStockThreshold>0 && availableQuantity<=lowStockThreshold`.                             | `variantDenorm.ts`                                  |
| BR-12 | Balances/movements created via `inventory:update`; movements/balances not deletable.                  | `firestore.rules:992-1021`                          |

---

## 8. Validation Rules

### Client (Zod)

- `InventoryBalanceSchema`: `variantId`/`productId` required; quantities ≥0; cost ≥0; defaults 0.
- `InventoryMovementSchema`: `variantId`/`productId`/`type`/`quantityDelta` + before/after/cost fields.
- `PurchaseReceiptSchema`: status `draft/posted/voided`.

### Server / transaction

- Stock sufficiency at sale.
- Idempotent movement ids.
- Weighted-average recompute on stock-in.

### Firestore Rules

| Collection (perm)        | Read                     | Create             | Update             | Delete    |
| ------------------------ | ------------------------ | ------------------ | ------------------ | --------- |
| inventory-balances (32)  | `inventory:read`         | `inventory:update` | `inventory:update` | `false`   |
| inventory-movements (32) | `inventory:read`         | `inventory:update` | `false`            | `false`   |
| purchase-receipts        | `purchase-receipts:read` | `:create`          | `:update`          | `:delete` |

---

## 9. Permission Matrix

| Operation               | Staff                                      | Server | Super Admin |
| ----------------------- | ------------------------------------------ | ------ | ----------- |
| View balances/movements | `inventory:read`                           | ✅     | ✅          |
| Receive stock           | `inventory:update` + `purchase-receipts:*` | —      | ✅          |
| Sale decrement          | —                                          | ✅     | ✅          |
| Refund restock          | —                                          | ✅     | ✅          |
| Delete balance/movement | ❌ (rule `false`)                          | ✅     | ❌          |

---

## 10. State Model

- **Balance:** mutable; never deleted.
- **Movement:** append-only; never updated/deleted.
- **Purchase receipt:** `draft → posted`; `voided` (schema only).

---

## 11. Data Model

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

## 12. Business Calculations

### 12.1 Weighted-average cost (stock-in)

`newAvg = (oldQty*oldAvg + recvQty*recvCost) / (oldQty + recvQty)`. (`cost.ts:11-34`)

### 12.2 Sale cost & profit

`unitCost = averageCostBefore`; `lineCostTotal = qty*unitCost`; `grossProfit = lineRevenue - lineCostTotal`. (`productInventory.ts`)

### 12.3 Stock value

`stockValue = quantityOnHand * averageCost`.

### 12.4 Reporting COGS/profit

COGS from `catalogSnapshot.lineCostTotal` (fallback `unitCost*qty`); gross profit from snapshot or `revenue - cogs`. (`productSalesReporting.ts`)

---

## 13. Side Effects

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
- **Reports (`15`):** stock value, COGS, profit, low-stock.

---

## 15. Failure Conditions

| Scenario                          | Behavior               |
| --------------------------------- | ---------------------- |
| Sale exceeds stock (tracked)      | `failed-precondition`. |
| Missing `inventory:update`        | Rule denies write.     |
| Delete movement/balance           | Rule denies (`false`). |
| Duplicate sale/return movement id | Idempotent no-op.      |
| Stock-in with zero/negative qty   | Schema validation.     |

---

## 16. Edge Cases

- **`trackInventory == false`:** sales/returns skip stock entirely.
- **`quantityReserved`:** always 0 — reservation not implemented.
- **`opening_stock`:** posting supported but UI always uses `purchase_receipt` (seeds use opening stock).
- **`transfer_in`/`transfer_out`:** enum only; no posting.
- **Manual adjustment:** `postStockAdjustment` exists but no UI caller.
- **Returns:** use existing `averageCost`; no cost recompute.

---

## 17. External Integrations

| Integration            | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| Firestore transactions | Atomic balance + movement writes (client + server). |

> No inventory Cloud Function callables; purchases/adjustments are client transactions, sales/refunds run inside Sales functions.

---

## 18. Known Functional Limitations

| Item                              | Status              | Evidence                             |
| --------------------------------- | ------------------- | ------------------------------------ |
| Stock reservations                | **Not implemented** | `quantityReserved` always 0.         |
| Manual adjustment UI              | **Not wired**       | `postStockAdjustment` has no caller. |
| Stock transfers                   | **Schema only**     | `transfer_in/out` not posted.        |
| Opening-stock UI                  | **Not exposed**     | Only seeds.                          |
| Low-stock alerts (push/scheduled) | **Not implemented** | UI signals only.                     |
| Receipt void                      | **Schema only**     | `voided` not wired in UI.            |
| Cost recompute on return          | **Not done**        | Uses existing avg cost.              |

---

## 19. Traceability

| Behavior                         | Implementation                                                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Schemas                          | `src/features/products/model/schema.ts` (balance/movement/receipt)                                                                |
| Services                         | `src/features/products/{inventoryBalancesService,inventoryMovementsService,purchaseReceiptsService}.ts`                           |
| Stock-in / adjustment            | `src/features/products/services/inventoryPosting.ts`                                                                              |
| Cost (client)                    | `src/features/products/utils/cost.ts`, `variantDenorm.ts`                                                                         |
| Sale decrement / return (server) | `functions/src/sales/productInventory.ts`, `repository.ts:260-277`, `productCost.ts`                                              |
| Refund restock                   | `functions/src/sales/{refundPaymentHandler.ts,fulfillmentReversal.ts}`                                                            |
| Reporting                        | `src/features/products/**/productSalesReporting.ts`, `productOverviewMetrics.ts`                                                  |
| UI                               | `src/features/products/components/{ProductsInventoryPage,ProductsReceiveStockPage,ProductsMovementsPage}.tsx`, `AddStockForm.tsx` |
| Rules                            | `firestore.rules` 992-1021 (+ purchase-receipts 1051+)                                                                            |
