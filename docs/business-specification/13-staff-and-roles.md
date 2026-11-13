# 13 — Staff & Roles

## 1. Module Overview

### Purpose

Manages the workspace **team**: staff records (per branch), **roles** (feature-derived RBAC), **per-staff feature overrides**, **departments**, and **staff invites**. Roles compile to permissions, which encode into the `pMask` custom claim consumed by Firestore rules and the client. (Invite acceptance and claims mechanics are in `01 — Authentication`.)

### Scope

- Staff CRUD (branch-scoped) + active toggle.
- Role CRUD (feature levels → permissions), system roles.
- Per-staff `featureOverrides` delta.
- Staff invite creation; role/branch assignment.
- Tier `maxStaff` limits.
- Claim recomputation triggers.

### Business Objectives

- Granular, tier-aware access control.
- Delegate feature access by role with per-staff tuning.
- Enforce seat limits per subscription tier.

### Responsibilities

- Persist staff/roles/departments.
- Compile roles + overrides + tier into `pMask` claims.
- Propagate role/override changes to affected users' claims.

---

## 2. Business Concepts

| Concept              | Definition                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Staff**            | `tenants/{tid}/branches/{bid}/staffs/{id}`: a team member at a branch — `role`, `departmentIds`, invite fields, `active`, `featureOverrides`. |
| **Role**             | root `roles/{roleId}`: `features` map (feature→level) compiled into `permissions[]`.                                                          |
| **Feature level**    | `none` \| `view` \| `manage` \| `full` per `AppFeature`.                                                                                      |
| **Permission**       | `resource:action` string (e.g. `members:read`).                                                                                               |
| **pMask**            | Compact CSV of permission IDs on Auth custom claims; `*` = wildcard.                                                                          |
| **Feature override** | Per-staff delta on top of role feature levels.                                                                                                |
| **Department**       | `tenants/{tid}/branches/{bid}/departments/{id}`: grouping for staff.                                                                          |
| **System role**      | Seeded global role (`admin`, `manager`, …); `superadmin` is config-only.                                                                      |

---

## 3. Actors

| Actor                          | Responsibilities / Permissions                                          |
| ------------------------------ | ----------------------------------------------------------------------- |
| **Super Admin**                | Manage roles and users; assign multi-branch; bypass all (`pMask: '*'`). |
| **Owner (admin role)**         | Workspace creator; `admin` role with all features `full`.               |
| **Staff with `staffs:*`**      | Manage staff at their branch; send invites.                             |
| **Staff with `departments:*`** | Manage departments.                                                     |
| **Staff (self)**               | Cannot edit own `featureOverrides` (escalation block).                  |

---

## 4. Entry Points

| Entry point                         | Type                    | Trigger                                        |
| ----------------------------------- | ----------------------- | ---------------------------------------------- |
| `/staff*` (`StaffPage`)             | Route                   | Staff CRUD, invite, overrides, active toggle.  |
| `/roles*` (`RolesPage`)             | Route (SuperAdminGuard) | Role CRUD via feature editor.                  |
| `/users*` (`UsersPage`)             | Route (SuperAdminGuard) | User accounts, multi-branch, invite.           |
| `/departments*` (`DepartmentsPage`) | Route                   | Department CRUD.                               |
| `InviteService.createAndSendInvite` | Client service          | Create invite.                                 |
| `onStaffAccessToggleUpdated`        | Trigger                 | Recompute claims on role/override change.      |
| `onRoleUpdated`                     | Trigger                 | Recompute claims for all users with that role. |
| `onStaffCreated`/`onStaffDeleted`   | Triggers                | Maintain `staffCount`.                         |

---

## 5. Features

### 5.1 Staff CRUD

- **Purpose:** Manage team members.
- **Description:** Create/edit staff (name, phone, role, departments, email, shift, photo, active); optional "Send Login Invite".
- **Preconditions:** `staffs:*`; staff count < `maxStaff`.
- **Postconditions:** Staff doc persisted; counter updated; optional invite created.

### 5.2 Role management

- **Purpose:** Define access profiles.
- **Description:** Create/edit roles via `FeatureAccessEditor` (per-feature level); derive `permissions`; system roles read-only.
- **Preconditions:** Super admin (route guard) / `roles:write`.
- **Postconditions:** Role persisted; `onRoleUpdated` recomputes affected users' claims.

### 5.3 Feature overrides

- **Purpose:** Per-staff fine-tuning.
- **Description:** `StaffAccessOverridesDialog` saves delta-only `featureOverrides`; triggers claim recompute.
- **Preconditions:** Not self (escalation block).

### 5.4 Staff invite

- **Purpose:** Grant login access.
- **Description:** `InviteService` writes root `invites/` doc with token/hash/expiry; links `inviteId` to staff; `inviteStatus` none→invited→accepted.

### 5.5 Departments

- **Purpose:** Group staff.
- **Description:** CRUD departments per branch.

### 5.6 Seat limit enforcement

- **Purpose:** Tier compliance.
- **Description:** UI + Firestore rules block staff create beyond `maxStaff`.

---

## 6. Business Workflows

### 6.1 Create staff + invite (primary)

1. Admin creates staff (optionally with email + send-invite).
2. Staff doc written; `onStaffCreated` increments `staffCount`.
3. If invite requested → `InviteService.createAndSendInvite` writes root invite; staff updated `inviteStatus: 'invited'`, `inviteId`.
4. On acceptance (`acceptInvite`, see `01`): user account linked, branch/role assigned, claims set.

### 6.2 Role change (alternate)

1. Admin edits role features.
2. Role doc updated; `onRoleUpdated` recomputes claims for all users with that role (batched).

### 6.3 Override change (alternate)

1. Admin sets `featureOverrides` on a staff.
2. `onStaffAccessToggleUpdated` recomputes that user's claims (role sync if role changed).

### 6.4 Claims pipeline

```
role.features --compile--> base permissions
              + staff.featureOverrides delta
              --filter by tier (plan modules)-->
              --encode--> pMask claim
```

### 6.5 Exceptional flows

- **Seat limit reached:** create blocked (UI + rule).
- **Self-escalation:** staff editing own `featureOverrides` denied by rule.
- **Unlinked staff:** override/role change has no claim effect until `uid` linked.

---

## 7. Business Rules

| #     | Rule                                                                                        | Source                                          |
| ----- | ------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| BR-1  | Staff requires `name`, `phone`, `role`.                                                     | `staff/model/schema.ts`                         |
| BR-2  | Staff is branch-scoped (one doc per branch); branch implied by path.                        | `staffService.ts`                               |
| BR-3  | `inviteStatus` ∈ none/invited/accepted.                                                     | schema                                          |
| BR-4  | `featureOverrides` stored delta-only (changed features).                                    | schema, `StaffAccessOverridesDialog.tsx`        |
| BR-5  | `active` is UI-only; not tied to claims/access.                                             | `StaffPage.tsx`, no CF/rule.                    |
| BR-6  | Roles live in root `roles/`; `superadmin` not stored (config-only).                         | `rolesService.ts`, `seedStandardRoles.ts`       |
| BR-7  | Role `permissions` derived from `features` via `compileFeatureAccessToPermissions`.         | `RolesPage.tsx:142-154`                         |
| BR-8  | Claims = role perms + overrides delta, filtered by tier, encoded to `pMask`.                | `buildBusinessClaims.ts`, `permissionClaims.ts` |
| BR-9  | `onRoleUpdated` recomputes claims only when `features` change.                              | `userSync.ts:254-289`                           |
| BR-10 | `onStaffAccessToggleUpdated` recomputes on `featureOverrides`/`role` change (not `active`). | `userSync.ts:192-242`                           |
| BR-11 | Staff create requires `staffCount < maxStaff`.                                              | `firestore.rules:634-638`, `StaffPage.tsx:416`  |
| BR-12 | Staff cannot edit own `featureOverrides`.                                                   | `firestore.rules:646-649`                       |
| BR-13 | Owner (workspace creator) gets `admin` role (all features `full`).                          | `createTenantAndBootstrapOwner.ts`              |
| BR-14 | Super admin → `pMask: '*'`.                                                                 | `buildBusinessClaims.ts:34`                     |
| BR-15 | Active branch must match claim for branch-scoped access (even with multiple `branchIds`).   | `firestore.rules`                               |

---

## 8. Validation Rules

### Client (Zod)

- `StaffSchema`: `name`/`phone`/`role` required; `email` valid or empty; `inviteStatus` enum; `active` default true; `featureOverrides` record of access levels.
- `RoleSchema`: `name` required; `features` partial record; `permissions[]` derived; `scope` global/tenant; `isSystem`/`isAssignable`.

### Server

- `acceptInvite.inviterCanAssignInvite`: inviter has `staffs:create` or `*`.
- Claim recompute requires linked `uid`.

### Firestore Rules

| Resource               | Read                                                                                  | Write                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| roles (321-336)        | superadmin / own role / system roles / tenant `roles:read`/`users:read`/`staffs:read` | superadmin / `roles:write` + matching tenantId                                                         |
| invites (root 352-386) | superadmin / staff `staffs:read` / invitee by email                                   | superadmin / `staffs:write` + matching tenantId                                                        |
| staffs (623-657)       | superadmin / own / tenant+branch `staffs:read`                                        | create `staffs:create` (≤maxStaff); update `staffs:update` (not own overrides); delete `staffs:delete` |

---

## 9. Permission Matrix

| Operation                   | Super Admin | Owner/Admin     | Staff w/ perm   | Staff (self) |
| --------------------------- | ----------- | --------------- | --------------- | ------------ |
| Manage roles                | ✅          | (route guarded) | `roles:write`   | ❌           |
| Manage users / multi-branch | ✅          | ❌ (guarded)    | ❌              | ❌           |
| Manage staff                | ✅          | ✅              | `staffs:*`      | read own     |
| Edit own feature overrides  | ✅          | ❌              | ❌              | ❌ (blocked) |
| Send invite                 | ✅          | ✅              | `staffs:write`  | ❌           |
| Manage departments          | ✅          | ✅              | `departments:*` | ❌           |

### Permission model

- **Resources (`AppResource`, 33):** users, roles, tenants, invites, members, plans, fees, subscriptions, payments, orders, invoices, offers, staffs, departments, attendance, branches, session-plans, member-sessions, workout-charts, workoutAssignments, files, leads, reports, communityMessages, lockers, locker-rentals, products, product-categories, product-brands, product-variants, inventory, suppliers, purchase-receipts.
- **Actions (`AppAction`, 8):** create, read, update, delete, status, link-branch, refund, export.
- Format `resource:action` (e.g. `members:read`); encoded to `pMask` IDs (e.g. `5.2`); `*` wildcard.

---

## 10. State Model

- **Staff:** `inviteStatus` none → invited → accepted; `active` true/false (UI-only).
- **Role:** persisted; system roles read-only; custom roles editable.
- **Claims:** recomputed on role/override/branch changes.

---

## 11. Data Model

### `tenants/{tid}/branches/{bid}/staffs/{id}`

`name`, `phone`, `role`, `departmentIds[]`, `email?`, `inviteStatus`, `inviteId?`, `shiftName?`/`shiftStart?`/`shiftEnd?`, `uid?`, `photoURL?`, `active`, `featureOverrides?` (record of access levels), timestamps.

### `roles/{roleId}` (root)

`code?`, `name`, `permissions[]` (derived), `features` (feature→level), `scope?`, `isSystem?`, `isAssignable?`, `tenantId?`, timestamps.

### `invites/{inviteId}` (root)

`email`, `tenantId`, `role`, `branchId`, `invitedBy`, `token`, `tokenHash`, `status`, `expiresAt`, `inviteLink`, timestamps. (See `01`.)

### `tenants/{tid}/branches/{bid}/departments/{id}`

`name`, etc.

### Relationships

- Staff `role` → role doc.
- Staff `uid` → user account (`users/{uid}` with `branchIds[]`, `activeBranchId`).
- Role change fan-out → user claims.
- `tenants/{tid}.staffCount` maintained by triggers.

### Derived

- `pMask` claim from role + overrides + tier.
- User permissions decoded from `pMask`.

---

## 12. Business Calculations

### 12.1 Base permissions

`compileFeatureAccessToPermissions(role.features)` → permission strings. (`features.ts:797-810`)

### 12.2 Override delta

`buildPMaskDelta(basePerms, featureOverrides, idMap)` → grant/revoke. (`features.ts:813-844`)

### 12.3 Tier filter

`filterByTier(perms, plan)` strips modules not in workspace tier. (`permissionClaims.ts:78-104`)

### 12.4 Seat limits (`maxStaff`)

free 1, basic 3, growth 10, business 25, enterprise unlimited (-1). (`workspaceTiers.ts`)

---

## 13. Side Effects

| Operation                     | Side effects                                                 |
| ----------------------------- | ------------------------------------------------------------ |
| Create staff                  | `staffCount++`; optional invite created.                     |
| Delete staff                  | `staffCount--`.                                              |
| Role features change          | `onRoleUpdated` → recompute claims for all users with role.  |
| Override/role change on staff | `onStaffAccessToggleUpdated` → recompute that user's claims. |
| User role/branch change       | `onUserUpdated` → recompute claims.                          |
| Invite accepted               | User account linked, branch/role assigned (see `01`).        |

---

## 14. Dependencies

**Upstream:** Authentication (`01`, claims/invites), Tenant (`02`, tier/branch), permissions config.

**Downstream:**

- **All modules:** access governed by `pMask`/permissions.
- **Branches (`02`):** staff branch scope.
- **Notifications:** invite emails/links.

---

## 15. Failure Conditions

| Scenario                                  | Behavior                                    |
| ----------------------------------------- | ------------------------------------------- |
| Seat limit reached                        | Create blocked (UI + rule).                 |
| Self-escalation attempt                   | Rule denies own `featureOverrides` edit.    |
| Unlinked staff override change            | No claim effect until `uid` linked.         |
| Non-superadmin accessing /roles or /users | `SuperAdminGuard` redirects.                |
| Role write with mismatched tenantId       | Rule denies.                                |
| Invite by uninvited-permission user       | `inviterCanAssignInvite` rejects on accept. |

---

## 16. Edge Cases

- **`active` toggle:** cosmetic; does not revoke access (claims unaffected).
- **`superadmin`:** config-only role, not in `roles/`; filtered from assignable roles.
- **Owner = admin:** no distinct owner role; `ensureAdminRoleExists` creates `roles/admin` if missing.
- **Multi-branch users:** `users.branchIds[]` set by super admin; active branch must match for data access.
- **Role `permissions[]` only change:** does not trigger fan-out (only `features` does).
- **Branch-scoped invites** also exist under `tenants/{tid}/branches/{bid}/invites/` separate from root.

---

## 17. External Integrations

| Integration                 | Purpose                                 |
| --------------------------- | --------------------------------------- |
| Firebase Auth custom claims | `pMask`/role/tenant/branch enforcement. |
| Firestore triggers          | Claim recomputation fan-out.            |
| Email/invite link           | Staff onboarding.                       |

---

## 18. Known Functional Limitations

| Item                              | Status               | Evidence                                   |
| --------------------------------- | -------------------- | ------------------------------------------ |
| `active` enforcement              | **UI-only**          | No CF/rule ties `active` to access.        |
| Owner role                        | **Not distinct**     | Maps to `admin`.                           |
| Invite creation as Cloud Function | **Client-side**      | `InviteService` writes Firestore directly. |
| Role `permissions[]` manual edit  | **Not in normal UI** | Feature-derived only.                      |
| `superadmin` assignment           | **Blocked**          | Filtered from assignable roles.            |
| Department usage                  | **Grouping only**    | No access logic by department.             |

---

## 19. Traceability

| Behavior                | Implementation                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Staff schema/service/UI | `src/features/staff/{model/schema.ts,staffService.ts,components/StaffPage.tsx,StaffAccessOverridesDialog.tsx}`               |
| Role schema/service/UI  | `src/features/roles/{model/schema.ts,rolesService.ts,components/RolesPage.tsx}`, `FeatureAccessEditor`                       |
| Permissions/masks       | `src/configs/{permissions.ts,permissionMasks.ts,features.ts,roles.ts,index.ts}`                                              |
| Claims build            | `functions/src/utils/{buildBusinessClaims.ts,permissionClaims.ts}`                                                           |
| Invite                  | `src/features/users/services/inviteService.ts`, `functions/src/acceptInvite.ts`                                              |
| Triggers                | `functions/src/userSync.ts` (`onStaffAccessToggleUpdated`, `onRoleUpdated`, `onUserUpdated`), `triggers/resourceCounters.ts` |
| Owner bootstrap         | `functions/src/createTenantAndBootstrapOwner.ts`, `setupBusinessClaims.ts`                                                   |
| Tier limits             | `src/configs/workspaceTiers.ts`                                                                                              |
| Guards                  | `src/features/auth/components/{AuthGuard.tsx,SuperAdminGuard.tsx}`                                                           |
| Rules                   | `firestore.rules` (roles 321-336, invites 352-386, staffs 623-657)                                                           |
