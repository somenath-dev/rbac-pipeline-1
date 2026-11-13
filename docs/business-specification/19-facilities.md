# 19 — Facilities (Generic Domain)

## 1. Module Overview

### Purpose

Manages **physical facility assets**, **sellable facility plans**, and **member facility entitlements** — time-bound assignments sold via POS or assigned by staff. Locker is the first fully implemented `facilityType` (`date_range` + exclusive occupancy).

### Scope

- Facility inventory (`facilities`): typed physical resources with capacity, pricing, occupancy.
- Sellable catalog (`facility-plans`): plan templates (price, validity, policies) sold at POS — parallel to session-plans.
- Member entitlements:
  - **Primary path:** `facility-bookings` created from plan-first POS sales.
- POS sale + extension, staff assign/release, scheduled expiry, member pause/reactivation, entitlement projection.

### Sales integration

- **Wire kind:** `facilityBooking` (sellable category **Facility** in POS UI).
- Staff selects an active **facility-plan** → config drawer (dates, optional unit) → `catalogRef.type: 'facility-plan'` → `fulfillFacilityBookingLine` → `facility-bookings/{id}`.
- Extensions patch the existing `facility-bookings/{id}` via `existingBookingId`; no asset-first facility sale path is used.

---

## 2. Business Concepts

| Concept               | Definition                                                                                                                                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Facility**          | `.../facilities/{id}` — physical bookable resource with `facilityType`, `reservationModel`, `occupancyModel`, `capacity`, `code`, `pricing`, `occupancy`.                                                                                                |
| **Facility plan**     | `.../facility-plans/{id}` — sellable catalog template: `name`, `price`, `depositAmount`, `facilityType`, `deliveryType`, `validityDays`, `assignment`, `membershipRequirement`, `accessPolicy`, optional `includeUnits`/`unitCount`, `tags`, `isActive`. |
| **Facility booking**  | `.../facility-bookings/{id}` — member entitlement from a sold facility-plan; snapshots `facilityPlan` on the doc; may assign a physical unit.                                                                                                            |
| **Facility type**     | Strategy key: `locker`, `court`, `lane`, `parking`, `equipment`, `room`, `ground`, `cabin`, `studio`.                                                                                                                                                    |
| **Reservation model** | `date_range`, `time_slot`, `open_ended` — how the booking window is expressed.                                                                                                                                                                           |
| **Occupancy model**   | `exclusive`, `capacity`, `slot` — how availability conflicts are checked.                                                                                                                                                                                |

### Locker preset (implemented)

`facilityType: locker`, `reservationModel: date_range`, `occupancyModel: exclusive`, `capacity: 1`.

---

## 3. Data Model

### `.../facilities/{id}`

`facilityType`, `reservationModel`, `occupancyModel`, `capacity`, `code`, `name`, `zone`, `status`, `attributes`, `pricing`, `availability`, `occupancy`, `tags`, audit fields.

### `.../facility-plans/{id}`

`name`, `price`, `depositAmount`, `facilityType`, `deliveryType`, `includeUnits`, `unitCount?`, `validityDays`, `assignment` (`required` \| `optional` \| `none`), `assigneeType`, `membershipRequirement` (`not_required` \| `optional` \| `required`), `accessPolicy` (`none` \| `during_service`), `tags[]`, `isActive`, `description?`, timestamps. (`src/features/facility-plans/model/schema.ts`)

### `.../facility-bookings/{id}`

`memberId`, `facilityPlanId`, `facilityType`, `includeUnits`, `totalUnits`, `redeemedUnits`, `assignedUnitId?`, `assignedUnitCode?`, `assignmentStatus`, `deliveryType`, `window` (`startDate`, `endDate`), `startDate`, `endDate`, `status`, `paymentStatus`, `rentAmount`, `depositAmount`, `facilityPlan` snapshot, `orderId`, `invoiceId`, pause fields (`pauseStatus`, `pausedAt`, `pauseId`, etc.), audit fields. Created by `fulfillFacilityBookingLine` (`functions/src/facilities/sales/facilityBookingStrategy.ts`).

---

## 4. Business Rules (generic)

| #     | Rule                                                                                                                                                                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1  | Valid `window` for reservation/booking model required.                                                                                                                                                                    |
| FR-2  | Facility asset must be available / not full; not retired/maintenance.                                                                                                                                                     |
| FR-3  | Availability checked when a booking is assigned to a physical unit.                                                                                                                                                       |
| FR-4  | Active member required for active/upcoming bookings (deleted members blocked at fulfillment).                                                                                                                             |
| FR-5  | Facility sale checkout uses plan-first `facility-bookings`; asset-first sales are not part of the active POS flow.                                                                                                        |
| FR-6  | Provider `cartConcurrencyLimit` enforced on POS and checkout (`locker=1`, `parking=1`; court slots unlimited).                                                                                                            |
| FR-7  | Inactive facility-plan cannot be sold (`resolveFacilityPlanLine`).                                                                                                                                                        |
| FR-8  | When plan `assignment === 'required'`, `metadata.assignedUnitId` required at checkout.                                                                                                                                    |
| FR-9  | **Facility bookings** can affect derived member `status` when tenant `salesSettings.accessRequiresMembership` is on and the snapshotted `facilityPlan.accessPolicy === 'during_service'` (mirrors session-plan behavior). |
| FR-10 | Active/upcoming booking blocks member soft-delete/archive where applicable.                                                                                                                                               |
| FR-11 | `membershipRequirement: required` on session or facility line snapshots enforced at checkout via `assertSaleLinePolicy`; client POS pre-check applies to session lines only (see `07`, `05`).                             |

---

## 5. Entry Points

| Entry                                              | Type                                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/facilities`                                      | Physical facility CRUD + bulk create                                                                |
| `/facility-plans` (`FacilityPlansPage`)            | Facility-plan catalog CRUD                                                                          |
| `/facility-bookings`                               | Booking list, release, extend-via-POS                                                               |
| POS Facilities tab                                 | Sell facility-plan and extend an existing booking                                                   |
| `assignFacilityBookingUnit`                        | Staff assigns a physical unit to a booking                                                          |
| `releaseFacilityBooking`                           | Early release for bookings                                                                          |
| `checkExpiredFacilityBookings`                     | Daily expiry cron (00:50 IST) — expires `facility-bookings`, releases occupancy                     |
| `completeSale` (`facilityBooking` line)            | Creates or extends `facility-booking`                                                               |
| `pauseMemberItems` / `reactivatePausedMemberItems` | Pause/reactivate `facility-bookings` (`itemType: facilityBooking`, `itemKey: facilityBooking:{id}`) |

---

## 6. Permissions

| Resource / collection | Firestore rules                                                                                    | Tier feature (nav)                     |
| --------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `facilities`          | `facilities` permissions (idx 26)                                                                  | `LockerInventory` (`/facilities`)      |
| `facility-plans`      | Uses `facilities` read/update/delete perms                                                         | `FacilityPlans` (`/facility-plans`)    |
| `facility-bookings`   | `facility-reservations` permission index remains stable (idx 27), label shown as Facility Bookings | `LockerRentals` (`/facility-bookings`) |

(`firestore.rules` ~896–955, `src/configs/features.ts`)

---

## 7. Traceability

| Area              | Path                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Domain            | `functions/src/facilities/**`                                                                    |
| Plan-first sales  | `functions/src/facilities/sales/facilityBookingStrategy.ts`                                      |
| Locker provider   | `functions/src/facilities/providers/LockerProvider.ts`                                           |
| Expiry cron       | `functions/src/checkExpiredFacilityReservations.ts`                                              |
| Facility-plan UI  | `src/features/facility-plans/{model/schema.ts,components/FacilityPlansPage.tsx}`                 |
| Facility assets   | `src/features/facilities/**`                                                                     |
| Bookings client   | `src/features/facilities/facilityBookingsService.ts`                                             |
| POS               | `src/features/sales/components/PosFacilitiesTab.tsx`                                             |
| Line resolution   | `functions/src/sales/lineResolver.ts` (`catalogRef.type: 'facility-plan'`)                       |
| Pause             | `functions/src/members/memberPause/{itemOperations.ts,listPausableMemberItems.ts,projection.ts}` |
| Entitlement       | `functions/src/members/{deriveMemberEntitlementState.ts,recomputeMemberEntitlement.ts}`          |
| Product reference | `docs/product/sales-upgrade/facility-booking-sale-database-documents.md`                         |

---

## 8. Known limitations

- Lane, room, studio, and other non-locker/court facility types remain inventory-only until their providers and POS flows are enabled.
- Client POS does not pre-validate `membershipRequirement` for facility-plan lines (server rejects at checkout).
- Provider `memberConcurrencyLimit` is defined but not enforced on the plan-first booking path.
