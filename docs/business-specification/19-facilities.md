# 19 — Facilities (Generic Domain)

> **Live UI Audit:** Audited `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, Zod schema, and security rule details retained from prior codebase documentation are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Manages **physical facility assets** (`/facilities`), **sellable facility plans** (`/facility-plans`), and **member facility bookings & deposit settlement** (`/sales/facility-bookings`, sold via POS `Facilities` tab). Locker is the first fully implemented `facilityType` (`date_range` + exclusive occupancy) *(legacy code reference — not directly observable in browser UI)*.

### Scope

- **Sellable catalog (`/facility-plans` — `Plans & Setup` card):** Plan templates (price, deposit, validity, membership/access policies) sold at POS — parallel to session plans.
- **Physical unit inventory (`/facilities` — live, unlinked from `/setup` cards and sidebar!):** 194 observed physical units with availability/occupancy tracking.
- **Member bookings (`/sales/facility-bookings` — `Sales` → `Facilities`):** Live availability modal, QR scanning, redeem action, extend via POS, and **End booking / settle deposit** workflow.
- **POS `Facilities` tab:** Rent + non-billed refundable deposit display, `Start Date` (`Auto` / `Custom Date`), and visual unit picker grid.
- **Backend lifecycle** *(legacy code reference — not directly observable in browser UI)*: `fulfillFacilityBookingLine`, assign/release callables, scheduled expiry cron (`00:50 IST`), member pause/reactivation, and entitlement projection.

### Sales Integration

- **Live POS `Facilities` tab:** Displays `Rent` + `Refundable deposit · not billed`, `Start Date` (`Auto` / `Custom Date`), and visual `Optional facility asset` unit grid (e.g., `VB-100..VB-139`).
- **Backend flow** *(legacy code reference — not directly observable in browser UI)*: Wire kind `facilityBooking` (sellable category **Facility** in POS UI). Staff selects an active **facility-plan** → config drawer (dates, optional unit) → `catalogRef.type: 'facility-plan'` → `fulfillFacilityBookingLine` → `facility-bookings/{id}`. Extensions patch the existing `facility-bookings/{id}` via `existingBookingId`; no asset-first facility sale path is used.

---

## 2. Business Concepts

| Concept               | Definition                                                                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Facility**          | Physical unit inventory row on `/facilities` (`TYPE`, `NUMBER`, `LABEL`, `BANK`, `AVAILABILITY`, `STATUS`, `OCCUPIED BY`, `RATE`, `ACTIONS`). Backend doc: `.../facilities/{id}` *(legacy code reference)*.                                                         |
| **Facility plan**     | Sellable catalog template on `/facility-plans` (`NAME`, `PRICE`, `TYPE`, `VALIDITY (DAYS)`, `MEMBERSHIP`, `ACCESS`, `ACTIVE`, `ACTIONS`). Backend doc: `.../facility-plans/{id}` *(legacy code reference)*.                                                      |
| **Facility booking**  | Member entitlement on `/sales/facility-bookings` with assigned unit, redemptions, validity window, payment status, and held deposit (e.g. `₹30 held`). Backend doc: `.../facility-bookings/{id}` *(legacy code reference)*.                                        |
| **Deposit settlement**| End-of-booking dialog on `/sales/facility-bookings` resolving held deposits via 3 modes: `Refund in full`, `Refund, keeping a deduction` (reason required), or `Keep the whole deposit` (reason required).                                                           |
| **Facility type (UI)**| **6 live UI options** in Create dialog: `Locker` (default), `Bath`, `Parlor`, `Space`, `Ground`, `Custom`. *(Note: legacy backend enum listed 9 keys: `locker`, `court`, `lane`, `parking`, `equipment`, `room`, `ground`, `cabin`, `studio` — legacy code ref.)* |
| **Reservation model** | `date_range`, `time_slot`, `open_ended` — how the booking window is expressed *(legacy code reference — not directly observable in browser UI)*.                                                                                                                   |
| **Occupancy model**   | `exclusive`, `capacity`, `slot` — how availability conflicts are checked *(legacy code reference — not directly observable in browser UI)*.                                                                                                                        |

### Locker preset *(legacy code reference — not directly observable in browser UI)*

`facilityType: locker`, `reservationModel: date_range`, `occupancyModel: exclusive`, `capacity: 1`.

---

## 3. Data Model

*(All Firestore collection paths and field lists below are legacy code references — not directly observable in browser UI.)*

### `.../facilities/{id}`

`facilityType`, `reservationModel`, `occupancyModel`, `capacity`, `code`, `name`, `zone`, `status`, `attributes`, `pricing`, `availability`, `occupancy`, `tags`, audit fields.

### `.../facility-plans/{id}`

`name`, `price`, `depositAmount`, `facilityType`, `deliveryType`, `includeUnits`, `unitCount?`, `validityDays`, `assignment` (`required` \| `optional` \| `none`), `assigneeType`, `membershipRequirement` (`not_required` \| `optional` \| `required`), `accessPolicy` (`none` \| `during_service`), `tags[]`, `isActive`, `description?`, timestamps. (`src/features/facility-plans/model/schema.ts`)

### `.../facility-bookings/{id}`

`memberId`, `facilityPlanId`, `facilityType`, `includeUnits`, `totalUnits`, `redeemedUnits`, `assignedUnitId?`, `assignedUnitCode?`, `assignmentStatus`, `deliveryType`, `window` (`startDate`, `endDate`), `startDate`, `endDate`, `status`, `paymentStatus`, `rentAmount`, `depositAmount`, `facilityPlan` snapshot, `orderId`, `invoiceId`, pause fields (`pauseStatus`, `pausedAt`, `pauseId`, etc.), audit fields. Created by `fulfillFacilityBookingLine` (`functions/src/facilities/sales/facilityBookingStrategy.ts`).

---

## 4. Business Rules (generic)

*(FR-1 through FR-11 are retained from prior backend documentation as legacy code references — not directly observable in browser UI — unless corroborated by live UI.)*

| #     | Rule                                                                                                                                                                                                                          |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1  | Valid `window` for reservation/booking model required.                                                                                                                                                                        |
| FR-2  | Facility asset must be available / not full; not retired/maintenance.                                                                                                                                                         |
| FR-3  | Availability checked when a booking is assigned to a physical unit.                                                                                                                                                           |
| FR-4  | Active member required for active/upcoming bookings (deleted members blocked at fulfillment).                                                                                                                                 |
| FR-5  | Facility sale checkout uses plan-first `facility-bookings`; asset-first sales are not part of the active POS flow.                                                                                                            |
| FR-6  | Provider `cartConcurrencyLimit` enforced on POS and checkout (`locker=1`, `parking=1`; court slots unlimited).                                                                                                                |
| FR-7  | Inactive facility-plan cannot be sold (`resolveFacilityPlanLine`).                                                                                                                                                            |
| FR-8  | When plan `assignment === 'required'`, `metadata.assignedUnitId` required at checkout.                                                                                                                                        |
| FR-9  | **Facility bookings** can affect derived member `status` when tenant `salesSettings.accessRequiresMembership` is on and the snapshotted `facilityPlan.accessPolicy === 'during_service'` (mirrors session-plan behavior).     |
| FR-10 | Active/upcoming booking blocks member soft-delete/archive where applicable.                                                                                                                                                   |
| FR-11 | `membershipRequirement: required` on session or facility line snapshots enforced at checkout via `assertSaleLinePolicy`; client POS pre-check applies to session lines only (see `07`, `05`).                                 |
| FR-12 | *(Live UI)* `Total Units` in the Create Facility / Create Facility Plan dialog accepts `1–200` (default `40`); `Valid for (days)` min `1` (default `30`); `Starting number *` default `1`.                                     |
| FR-13 | *(Live UI)* In `End booking / settle deposit`, choosing `Refund, keeping a deduction` or `Keep the whole deposit` requires a reason; live split previews `Give back` vs `Keep`.                                               |

---

## 5. Entry Points & Live UI Specifications

### Live Routes & Surfaces (Audited 2026-12-30)

#### 5.1 Facility Plans (`/facility-plans` — `Plans & Setup` card)
- **Filter chips/controls:** `All 5`, `Locker 1`, `Bath 1`, `Parlor 1`, `Custom 2`, `Status: All`.
- **Table columns:** `NAME`, `PRICE`, `TYPE`, `VALIDITY (DAYS)`, `MEMBERSHIP` (e.g., `Required`), `ACCESS` (e.g., `No gym access`), `ACTIVE`, `ACTIONS` (`Edit`, `Delete`).

#### 5.2 Physical Facilities (`/facilities` — unlinked from `/setup` cards and sidebar!)
- **Observed volume:** 194 physical units.
- **Navigation gap:** Route is live and functional, but **not linked** from `/setup` cards or sidebar navigation.
- **Table columns:** `TYPE`, `NUMBER`, `LABEL`, `BANK`, `AVAILABILITY` (`Free` / `Assigned`), `STATUS` (`Available` / `Occupied`), `OCCUPIED BY`, `RATE`, `ACTIONS` (`Edit`, `Delete`).

#### 5.3 Shared Create Dialog (`Create Facility` / `Create Facility Plan`)
The creation dialog is **identical on both `/facilities` and `/facility-plans`**:
- `Facility type`: **6 options** — `Locker` (default), `Bath`, `Parlor`, `Space`, `Ground`, `Custom`
- `Facility name *`
- `Total Units`: `1–200` (default `40`)
- `Valid for (days)`: min `1` (default `30`)
- `Prefix`
- `Starting number *`: default `1` (live preview: `Units: 1 2 … 40`)
- `Pricing`: `PAID` / `FREE`, `Price` (default `300`), `Deposit` (default `0`), `Refundable` / `Non-refundable`
- `Membership required to purchase`: default `Required`
- `Gym access while active`: default `No gym access`
- Submit button: `Create facility`

#### 5.4 Facility Bookings (`/sales/facility-bookings` — `Sales` → `Facilities`)
*(Note: legacy specification referenced `/facility-bookings`; live route is `/sales/facility-bookings`.)*
- **Header CTAs:** `Scan facility QR`, **`Availability`** button.
- **`Availability` modal:** Tabs `Baths`, `Custom`, `Lockers`, `Parlors` showing live seat/unit counts & progressbar (e.g., `"10 minutes per visit"`).
- **Filters:** `All`, `Locker`, `Ground`, `Bath 2`, `Parlor`, `Custom`, status menu (`Active`).
- **Table columns:** `MEMBER`, `PLAN`, `ASSIGNED UNIT`, `REDEEMED`, `EXPIRY`, `VALID UNTIL`, `STATUS`, `PAYMENT`, `DEPOSIT` (e.g., `₹30 held`), `ACTION` (`Redeem`, `Actions for ...`).
- **Row `Actions` menu:**
  - `Extend via POS`
  - **`End booking / settle deposit`** dialog:
    - 3 deposit-settlement radios:
      1. `Refund in full` (default)
      2. `Refund, keeping a deduction` *(reason required)*
      3. `Keep the whole deposit` *(reason required)*
    - `Pay the refund by` combobox (default: `Same as the sale`)
    - Live split readout: `Give back` / `Keep`
    - Submit: `End booking and settle`

#### 5.5 POS `Facilities` Tab
- Shows `Rent` + `Refundable deposit · not billed`.
- `Start Date`: `Auto` / `Custom Date`.
- Visual `Optional facility asset` unit grid (e.g., `VB-100..VB-139`).

### Backend Entry Points *(legacy code reference — not directly observable in browser UI)*

| Entry                                              | Type                                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `assignFacilityBookingUnit`                        | Staff assigns a physical unit to a booking                                                          |
| `releaseFacilityBooking`                           | Early release for bookings                                                                          |
| `checkExpiredFacilityBookings`                     | Daily expiry cron (00:50 IST) — expires `facility-bookings`, releases occupancy                     |
| `completeSale` (`facilityBooking` line)            | Creates or extends `facility-booking`                                                               |
| `pauseMemberItems` / `reactivatePausedMemberItems` | Pause/reactivate `facility-bookings` (`itemType: facilityBooking`, `itemKey: facilityBooking:{id}`) |

---

## 6. Permissions

*(Legacy code reference — not directly observable in browser UI.)*

| Resource / collection | Firestore rules                                                                                    | Tier feature (nav)                     |
| --------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `facilities`          | `facilities` permissions (idx 26)                                                                  | `LockerInventory` (`/facilities`)      |
| `facility-plans`      | Uses `facilities` read/update/delete perms                                                         | `FacilityPlans` (`/facility-plans`)    |
| `facility-bookings`   | `facility-reservations` permission index remains stable (idx 27), label shown as Facility Bookings | `LockerRentals` (`/sales/facility-bookings`; legacy doc cited `/facility-bookings`) |

(`firestore.rules` ~896–955, `src/configs/features.ts`)

---

## 7. Traceability

*(Legacy code reference — not directly observable in browser UI.)*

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

## 8. Known Limitations & Live UI Findings

- **Unlinked `/facilities` route:** `/facilities` is live and displays 194 physical units, but is **not linked** from `/setup` cards or the sidebar.
- **Identical Create dialog across `/facilities` and `/facility-plans`:** Both pages open the exact same `Create Facility` / `Create Facility Plan` modal (`Create facility` submit button), blurring catalog template creation vs bulk physical unit creation.
- **Facility type mismatch (UI vs legacy backend enum):** Live UI offers 6 types (`Locker`, `Bath`, `Parlor`, `Space`, `Ground`, `Custom`); legacy backend enum listed 9 (`locker`, `court`, `lane`, `parking`, `equipment`, `room`, `ground`, `cabin`, `studio`).
- **Availability modal tabs mismatch filters:** `Availability` modal shows `Baths`, `Custom`, `Lockers`, `Parlors`, while booking list filters include `All`, `Locker`, `Ground`, `Bath 2`, `Parlor`, `Custom`.
- **Legacy route drift:** Older docs cited `/facility-bookings`; live navigation path is `/sales/facility-bookings`.
- Lane, room, studio, and other non-locker/court facility types remain inventory-only until their providers and POS flows are enabled *(legacy code reference — not directly observable in browser UI)*.
- Client POS does not pre-validate `membershipRequirement` for facility-plan lines (server rejects at checkout) *(legacy code reference — not directly observable in browser UI)*.
- Provider `memberConcurrencyLimit` is defined but not enforced on the plan-first booking path *(legacy code reference — not directly observable in browser UI)*.
