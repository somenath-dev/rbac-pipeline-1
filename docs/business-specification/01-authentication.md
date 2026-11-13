# 01 — Authentication

## 1. Module Overview

### Purpose

Authentication establishes **who the user is** (identity) and **what workspace, role, branch, and permissions they carry** (authorization context). It is the gateway to the entire CRM: no business module is reachable without a validated authentication session.

### Scope

- Email/password sign-in and sign-up.
- Federated sign-in (Google; GitHub provider is wired in the service but not surfaced in the UI).
- Invite-based account creation for staff (`/accept-invite`).
- Session construction and validation against Firestore (`users`, `roles`, `tenants`, `branches`).
- Firebase custom claims as the authorization backbone (`role`, `activeTenantId`, `activeBranchId`, `tier`, `business`, `pMask`).
- Claim recomputation/synchronization via Firestore triggers.
- Password reset and self-service account deletion.
- Route guards and workspace-access gating.

Owner onboarding (tenant creation) and staff invitation issuance are **triggered** from Authentication flows but specified in `02-tenant-management.md` and `13-staff.md`.

### Business Objectives

- Guarantee that every authenticated CRM user is bound to exactly one **active tenant** and **active branch** at any moment.
- Make permissions **claim-centric** (carried in the ID token as `pMask`) so client UI, Firestore Rules, and Cloud Functions all evaluate the same permission set.
- Keep authorization in sync automatically when role, tenant tier, staff overrides, or active branch change — without forcing manual re-login.



### Responsibilities

- Authenticate credentials through Firebase Authentication.
- Validate that the Firebase identity maps to an active, non-disabled CRM user, tenant, and role.
- Decode/derive the in-app permission set and expose `can()` / `hasPermission()` checks.
- Block app access until a valid workspace session exists; otherwise route to pricing/onboarding.

---



## 2. Business Concepts


| Concept                        | Definition                                                                                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Firebase User**              | The raw identity record in Firebase Authentication (uid, email, providers). Identity only — no business authority.                                                              |
| **CRM Session**                | The validated, app-level object combining `user`, `role`, `tenant`, and `branch`. Built by `authService.isValidUser`. Presence of a `session` is the gate for protected routes. |
| **Custom Claims**              | Server-set token fields: `role`, `activeTenantId`, `activeBranchId`, `tier`, `business`, `pMask`. The single source of authorization truth across client, Rules, and Functions. |
| **pMask**                      | Compact CSV encoding of granular permissions as stable `ResourceID.ActionID` pairs (e.g. `5.2` = `members:read`). `*` means superuser.                                          |
| **Workspace / Tenant**         | The business account a user belongs to (`activeTenantId`). A user may have multiple tenant memberships (`user.tenants` map) but exactly one active at a time.                   |
| **Active Branch**              | The branch (`activeBranchId`) within the active tenant that scopes branch-level data and permissions.                                                                           |
| **Tier / Workspace Plan**      | The tenant's subscription tier (`workspacePlan`, default `free`) that hard-gates which feature permissions can appear in `pMask`.                                               |
| **Invite**                     | A pending authorization grant (`invites/{inviteId}`) tying an email to a `role`, `tenantId`, and `branchId`, redeemable to create a staff account.                              |
| **Provisioning-pending state** | A signed-in Firebase user whose claims/user doc are not yet complete. Treated as "no workspace yet" (route to pricing), not an error.                                           |


---



## 3. Actors


| Actor                               | Identity                                         | Responsibilities / Permissions                                                                                                                               |
| ----------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Anonymous visitor**               | Not signed in                                    | Can reach public routes (`/signin`, `/signup`, `/accept-invite`, `/pricing`, `/terms`, `/privacy`, public offer/check-in pages). Cannot enter the CRM shell. |
| **Authenticated-without-workspace** | Firebase user, no `activeTenantId`/tenant claim  | Signed in but has no CRM session for a workspace. Routed to `/pricing` to create or join a workspace.                                                        |
| **Workspace Owner (admin)**         | `role: admin`, owns a tenant (`tenant.ownerUid`) | Created by `createTenantAndBootstrapOwner`. Full feature access (admin role seeded with every feature = `full`).                                             |
| **Staff member**                    | Tenant role assigned via invite                  | Permissions from role features ∩ staff overrides ∩ tenant tier. Active branch scopes their access.                                                           |
| **Super Admin**                     | `role: superadmin`                               | Wildcard `*` permissions; bypasses tenant/branch/tier gates. May not have a tenant.                                                                          |
| **Invited user (pre-acceptance)**   | Email recipient of an invite                     | Can redeem invite to create an account; bounded by inviter's authority and invite validity.                                                                  |


---



## 4. Entry Points


| Entry point                                                                                            | Type                                     | Trigger                                           |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------- |
| `/signin`                                                                                              | Route (`LoginPage`)                      | Email/password or Google sign-in.                 |
| `/signup`                                                                                              | Route (`SignupPage`)                     | Self-service account creation.                    |
| `/accept-invite?inviteId&invite&email`                                                                 | Route (`AcceptInvitePage`)               | Redeem staff invite.                              |
| `/create-business`                                                                                     | Route (guarded by `RequireFirebaseAuth`) | Owner onboarding after sign-up (tenant module).   |
| `authService.*`                                                                                        | Client service                           | Programmatic sign-in/out, link, reset, delete.    |
| `acceptInvite`                                                                                         | Cloud Function (callable)                | Server-side invite redemption + account creation. |
| `verifyInvite`                                                                                         | Cloud Function (callable)                | Pre-validate an invite (with rate limiting).      |
| `createTenantAndBootstrapOwner`                                                                        | Cloud Function (callable)                | Create tenant + bootstrap owner claims.           |
| `setupBusinessClaims`                                                                                  | Cloud Function (callable, legacy)        | Bootstrap claims for an already-owned tenant.     |
| `deleteMyAccount`                                                                                      | Cloud Function (callable)                | Self-service account deletion.                    |
| `onUserUpdated` / `onUserDeleted` / `onTenantUpdated` / `onStaffAccessToggleUpdated` / `onRoleUpdated` | Firestore triggers                       | Claim recomputation / Auth account deletion.      |


---



## 5. Features



### 5.1 Email/Password Sign-In

- **Purpose:** Authenticate returning users.
- **Description:** `signInWithEmailAndPassword` with `browserLocalPersistence`. On success the `AuthProvider` validates and builds the session.
- **Preconditions:** Account exists; valid email format; password non-empty.
- **Postconditions:** Firebase session persisted; CRM session built if claims/user/tenant valid; redirect to `callbackUrl` or `/pricing`.



### 5.2 Google Sign-In / Sign-Up

- **Purpose:** Federated authentication via popup.
- **Description:** `signInWithPopup(googleProvider)`. Same provider used for sign-in and sign-up. Visible only when `VITE_ENABLE_GOOGLE_AUTH !== 'false'`.
- **Preconditions:** Google provider enabled in Firebase; popups allowed.
- **Postconditions:** Firebase identity established. If no workspace exists, routed to `/pricing`.



### 5.3 GitHub Sign-In (service-only)

- **Purpose:** Federated authentication via GitHub.
- **Description:** `signInWithGithub()` exists in `service.ts` but **no UI surfaces it**. Effectively dormant. (See §18.)



### 5.4 Self-Service Sign-Up

- **Purpose:** New owner/user account creation.
- **Description:** `createUserWithEmailAndPassword`. After creation, with no tenant, user is routed to `/pricing` to start onboarding.
- **Preconditions:** Email not already in use; password ≥ 6 chars; confirm-password match; Terms accepted.
- **Postconditions:** Firebase account created; no CRM session until a tenant is created or invite accepted.



### 5.5 Invite Acceptance

- **Purpose:** Convert a staff invite into a real, claim-bearing account.
- **Description:** `AcceptInvitePage` → `acceptInvite` callable. Server validates the invite, verifies the inviter's authority, creates the Auth user, writes the `users` doc, links the staff placeholder, and sets claims. Client then signs in and force-refreshes the token.
- **Preconditions:** Valid `inviteId` + `invite` token + matching email; invite status `Invited`, not revoked, not expired; inviter still authorized; email not already in another workspace.
- **Postconditions:** Auth user (email pre-verified), `users/{uid}` doc, claims set, invite marked `Accepted`, staff doc linked (`inviteStatus: accepted`).



### 5.6 Session Validation

- **Purpose:** Bind a Firebase identity to a usable CRM context.
- **Description:** `isValidUser` checks claims, user record, status, role/tenant/branch consistency, tenant status, and decodes `pMask`.
- **Preconditions:** Firebase user with email; claims contain `role` and `activeTenantId` (unless superadmin).
- **Postconditions:** A `Session { user, role, tenant, branch }` or a thrown validation error.



### 5.7 Live Permission Sync

- **Purpose:** Apply permission changes without re-login.
- **Description:** `AuthProvider` listens to `users/{uid}`. When `claimsUpdatedAt` is newer than the current token's issue time, it force-refreshes the ID token and re-validates the session silently.
- **Preconditions:** Active session; server wrote a newer `claimsUpdatedAt`.
- **Postconditions:** Refreshed claims and updated in-memory session/permissions.



### 5.8 Password Reset

- **Purpose:** Recover access.
- **Description:** `sendPasswordReset(email)` → Firebase reset email. Surfaced via `ForgotPasswordForm` on `/signin`.
- **Preconditions:** Valid email.
- **Postconditions:** Reset email dispatched (Firebase does not reveal whether the account exists).



### 5.9 Self-Service Account Deletion

- **Purpose:** Let workspace-less users delete their own account.
- **Description:** `deleteMyAccount` callable deletes `users/{uid}` (then `onUserDeleted` removes Auth), or deletes the Auth user directly when no profile exists.
- **Preconditions:** Signed in; **no** `activeTenantId` and **no** `tenants` entries.
- **Postconditions:** Account removed and local sign-out; otherwise `failed-precondition`.



### 5.10 Sign-Out

- **Purpose:** End the session.
- **Description:** `signOut(firebaseAuth)`; clears the in-memory session; navigation back to `/signin`.

---



## 6. Business Workflows



### 6.1 Sign-In → CRM Entry (primary)

1. User submits credentials on `/signin`.
2. `signInWithCredentials` authenticates with Firebase.
3. `onAuthStateChanged` fires → `validateAndSetSession` → `isValidUser`.
4. `isValidUser` reads token claims; if no `role`, force-refresh once, then retry up to 5× (1s apart).
5. Fetch `users/{uid}`; reject if missing or `Inactive`/`disabled`.
6. If `role == superadmin`, return a wildcard session (no tenant) — bypass.
7. Detect role/tenant/branch mismatch vs DB → force token refresh; hard error on role mismatch.
8. Require `activeTenantId`; fetch tenant; reject if `Inactive`/`Suspended`/`disabled`.
9. Fetch role and (best-effort) active branch.
10. If `pMask` present, decode it to override `role.permissions`; else fall back to role's Firestore permissions.
11. `LoginPage` routes: workspace access → `callbackUrl`; otherwise `/pricing`.



### 6.2 Sign-Up → Onboarding (primary)

1. User creates account on `/signup` (or Google).
2. Firebase account created; no claims/tenant yet.
3. `isValidUser` throws a provisioning-pending error (`Missing role in functional claims` / `User record not found` / `Tenant missing in claims`).
4. `AuthProvider` suppresses these as non-errors (`session = null`, `error = null`).
5. `SignupPage`/`LoginPage` redirect to `/pricing` → `/create-business` (tenant module) → `createTenantAndBootstrapOwner`.



### 6.3 Invite Acceptance (primary)

1. Recipient opens `/accept-invite?inviteId&invite&email`.
2. Client precheck: `inviteId` length 6–200 (no `/`); token length ≥ 20.
3. Submit email + password → `acceptInvite` callable.
4. Server: validate inputs (password ≥ 6); load invite; `assertInviteMatches` (token/hash, email, status `Invited`, not revoked, not expired).
5. Verify inviter authority (`inviterCanAssignInvite`).
6. If email already exists in Auth: reject (`already-exists`) — different message if it belongs to another workspace.
7. Find staff placeholder by `inviteId`; resolve display name.
8. Create Auth user (`emailVerified: true`); write `users/{uid}`; link staff doc; build & set claims; mark invite `Accepted`.
9. Client signs in, force-refreshes token, `refreshSession()`, navigates to `/`.



### 6.4 Live Permission Change (alternate)

1. Admin changes a role's features, a staff override, the tenant tier, or a user's active branch.
2. Corresponding trigger recomputes claims via `buildBusinessClaims`, calls `setCustomUserClaims`, and bumps `users/{uid}.claimsUpdatedAt`.
3. Active client's `users/{uid}` listener detects newer `claimsUpdatedAt` → force token refresh → silent re-validate.



### 6.5 Exceptional Flows

- **Stale token (role/tenant/branch mismatch):** force-refresh; hard error `Role mismatch. Please sign in again.` on role mismatch.
- **Disabled user/tenant:** validation throws `User account disabled` / `Tenant account disabled`; session cleared; error shown with a Sign-out button on auth pages.
- **Claims never propagate:** after 5 retries, throws `Missing role in functional claims` (treated as provisioning-pending → pricing).
- **Invite invalid/expired/rate-limited:** generic client message; server returns `permission-denied` `INVALID_INVITE`.



### 6.6 State Diagram — Authentication Session

```
[Anonymous] --sign-in/sign-up--> [FirebaseAuthenticated]
[FirebaseAuthenticated] --isValidUser ok--> [WorkspaceSession]
[FirebaseAuthenticated] --provisioning-pending--> [NoWorkspace] --create/accept--> [WorkspaceSession]
[FirebaseAuthenticated] --disabled/role-mismatch--> [ValidationError]
[WorkspaceSession] --claimsUpdatedAt newer--> [Refreshing] --> [WorkspaceSession]
[any] --logout/delete--> [Anonymous]
```

---



## 7. Business Rules


| #     | Rule                                                                                                                                                            | Source                                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| BR-1  | Auth persistence is always `browserLocalPersistence` (set before every sign-in/up).                                                                             | `service.ts`                                |
| BR-2  | A CRM session requires a `role` claim (except superadmin) and an `activeTenantId` claim.                                                                        | `service.ts isValidUser`                    |
| BR-3  | Superadmin (`role == superadmin`) gets a wildcard (`['*']`) session and bypasses tenant/branch checks.                                                          | `service.ts`, `buildBusinessClaims`         |
| BR-4  | Inactive/disabled users and Inactive/Suspended/disabled tenants are denied a session.                                                                           | `service.ts`                                |
| BR-5  | If DB role ≠ claim role, the user must re-authenticate (hard error).                                                                                            | `service.ts`                                |
| BR-6  | When `pMask` exists in claims, it is authoritative for permissions (decoded over role perms).                                                                   | `service.ts`, `AuthProvider`                |
| BR-7  | Active tenant resolution: `user.activeTenantId` else first key of `user.tenants`.                                                                               | `service.ts getUserActiveTenantId`          |
| BR-8  | Workspace tier is a hard gate applied last; permissions for non-tier features are excluded (except superadmin, and core resources are never gated).             | `permissionClaims.ts filterByTier`          |
| BR-9  | Invite is redeemable only if status `Invited`, not revoked, not expired, with matching email and valid token/hash.                                              | `inviteValidation.ts`                       |
| BR-10 | Inviter must be superadmin (and not granting superadmin), or hold `staffs:create`/`*` and belong to the invite's tenant.                                        | `acceptInvite.ts inviterCanAssignInvite`    |
| BR-11 | An email already belonging to a different workspace cannot accept an invite.                                                                                    | `acceptInvite.ts`                           |
| BR-12 | Accepted invite accounts are created with `emailVerified: true`.                                                                                                | `acceptInvite.ts`, `setupBusinessClaims.ts` |
| BR-13 | `verifyInvite` allows ≤ 6 attempts per 60s per (inviteId,email); exceeding triggers a 5-minute cooldown.                                                        | `verifyInvite.ts`                           |
| BR-14 | Account self-deletion is blocked if the user has any tenant membership.                                                                                         | `deleteMyAccount.ts`                        |
| BR-15 | Deleting `users/{uid}` deletes the corresponding Firebase Auth account.                                                                                         | `userSync.ts onUserDeleted`                 |
| BR-16 | Claims are recomputed when `users.role`/`activeTenantId`/`activeBranchId`, `tenant.workspacePlan`, `staff.featureOverrides`/`role`, or `roles.features` change. | `userSync.ts`                               |
| BR-17 | `activeBranchId` is only honored if present in the user's `branchIds`.                                                                                          | `userSync.ts sanitizeActiveBranchId`        |
| BR-18 | Legacy `setupBusinessClaims` only grants claims to the tenant owner (`tenant.ownerUid`) or a superadmin.                                                        | `setupBusinessClaims.ts`                    |
| BR-19 | `business` claim is `true` for superadmin or any user bound to a tenant.                                                                                        | `buildBusinessClaims.ts`                    |
| BR-20 | Post-login `callbackUrl` must be a local path and never an auth route (anti-loop).                                                                              | `workspaceAccess.ts getSafeCallbackUrl`     |


---



## 8. Validation Rules



### Client-side


| Field/Flow               | Rule                                                | Source                 |
| ------------------------ | --------------------------------------------------- | ---------------------- |
| Sign-in email            | required; regex `^[^\s@]+@[^\s@]+\.[^\s@]+$`        | `SignInForm.tsx`       |
| Sign-in password         | required (non-empty)                                | `SignInForm.tsx`       |
| Sign-up password         | required; min length 6                              | `SignupForm.tsx`       |
| Sign-up confirm password | must equal password                                 | `SignupForm.tsx`       |
| Sign-up Terms            | must be accepted                                    | `SignupForm.tsx`       |
| Invite link              | `inviteId` 6–200 chars, no `/`; token ≥ 20 chars    | `invitePrecheck.ts`    |
| Accept-invite submit     | email + password required; email lowercased/trimmed | `AcceptInvitePage.tsx` |




### Server-side (Cloud Functions)


| Flow                            | Rule                                                                                                                           | Source                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `acceptInvite`                  | `inviteId`, `token`, `email`, `password` required; password ≥ 6; invite must match (token/email/status/expiry/revocation)      | `acceptInvite.ts`, `inviteValidation.ts` |
| `verifyInvite`                  | `inviteId`, `token`, `email` required; rate limit                                                                              | `verifyInvite.ts`                        |
| `createTenantAndBootstrapOwner` | authenticated; tenant id matches `^[a-z0-9-]{3,40}$`; name required; capacity numeric if present; id uniqueness in transaction | `createTenantAndBootstrapOwner.ts`       |
| `setupBusinessClaims`           | authenticated; `tenantId` required; tenant must exist; caller is owner or superadmin                                           | `setupBusinessClaims.ts`                 |
| `deleteMyAccount`               | authenticated; no tenant membership                                                                                            | `deleteMyAccount.ts`                     |




### Firestore Rules


| Resource                    | Rule                                                                                                                                                                               | Source                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `users/{userId}` read       | superadmin, own doc, same-tenant, or `users:read`                                                                                                                                  | `firestore.rules`                    |
| `users/{userId}` write      | superadmin; own profile (cannot change `id/role/disabled/email/createdAt/activeTenantId/tenants/branchIds`; `activeBranchId` must be in `branchIds`); or same-tenant `users:write` | `firestore.rules`                    |
| `tenants/{tenantId}` create | superadmin only (workspace creation is server-owned)                                                                                                                               | `firestore.rules`                    |
| `invites/{inviteId}` update | superadmin, recipient acceptance (`Invited→Accepted`, only acceptance fields), or same-tenant `staffs:write`                                                                       | `firestore.rules canAcceptOwnInvite` |


---



## 9. Permission Matrix

Claims model: `pMask` (granular permission CSV) is authoritative; `role` falls back to `roles/{id}.permissions` only when `pMask` is absent.


| Capability                                            | Anonymous      | Auth (no workspace) | Staff (role-dependent) | Workspace Owner (admin)           | Super Admin |
| ----------------------------------------------------- | -------------- | ------------------- | ---------------------- | --------------------------------- | ----------- |
| Reach `/signin`,`/signup`,`/accept-invite`,`/pricing` | ✅              | ✅                   | ✅                      | ✅                                 | ✅           |
| Enter CRM shell (`/`)                                 | ❌              | ❌ (→ pricing)       | ✅ (if tenant access)   | ✅                                 | ✅           |
| Create tenant                                         | ❌              | ✅ (callable)        | ✅ (callable)           | —                                 | ✅           |
| Accept invite                                         | ✅ (with token) | ✅                   | ✅                      | ✅                                 | ✅           |
| Read own `users` doc                                  | ❌              | ✅                   | ✅                      | ✅                                 | ✅           |
| Update own profile (limited fields)                   | ❌              | ✅                   | ✅                      | ✅                                 | ✅           |
| Manage other users                                    | ❌              | ❌                   | `users:write` only     | ✅                                 | ✅           |
| Wildcard `*`                                          | ❌              | ❌                   | ❌                      | ❌ (admin = all features, not `*`) | ✅           |
| Delete own account                                    | ❌              | ✅ (no tenant)       | ❌ (has tenant)         | ❌ (has tenant)                    | depends     |


Permission checks in code:

- `hasPermission(p)` and `can(resource, action)` return true if `permissions` includes `*` or the exact `resource:action`. (`AuthProvider.tsx`)
- Route-level `RequireAuth` (session), `RequireFirebaseAuth` (firebase identity), `RequireRole(roles[])` (role id membership). (`AuthGuard.tsx`)
- `SuperAdminGuard` wraps `users`, `tenants`, `roles` routes. (`main.tsx`)

---



## 10. State Model



### Invite lifecycle (auth-relevant subset)

```
Invited --accept--> Accepted
Invited --(revokedAt set / expiresAt passed)--> effectively invalid
```

- `Invited`: redeemable.
- `Accepted`: `acceptedAt`, `activatedUserId` set; `staffLinkStatus` = `linked` or `missing-placeholder`.
- Invalid: any of revoked, expired, wrong token, wrong email, or wrong status.



### User account status (`UserStatus`)

`Active` | `Inactive` | `Invited` | `Deleted`. Sessions require effectively `active`; `Inactive`/`disabled` → denied. (`enums.ts`, `service.ts`)

### Session state (in-memory)

`Loading → (NoSession | ValidationError | Session)`; Session may transition through silent `Refreshing` on claim updates. (`AuthProvider.tsx`)

---



## 11. Data Model



### `users/{uid}`


| Field                         | Meaning                                                     |
| ----------------------------- | ----------------------------------------------------------- |
| `id`, `email`, `name`         | Identity basics.                                            |
| `role`                        | Tenant role id (e.g. `admin`) or `superadmin`.              |
| `tenants`                     | Map `{ tenantId: { role } }` of memberships.                |
| `activeTenantId`              | Currently active workspace.                                 |
| `branchIds`, `activeBranchId` | Branch memberships and active branch.                       |
| `status`                      | `active` / etc.                                             |
| `emailVerified`               | Set true for invite/owner-bootstrapped accounts.            |
| `invitedBy`                   | Inviter uid (invite-created users).                         |
| `claimsUpdatedAt`             | Server timestamp signaling the client to refresh its token. |
| `createdAt`, `updatedAt`      | Audit timestamps.                                           |




### `invites/{inviteId}`

`email`, `role`, `tenantId`, `branchId`, `status`, `token`/`tokenHash`, `expiresAt`, `revokedAt`, `invitedBy`, `name`, `activatedUserId`, `acceptedAt`, `staffLinkStatus`. (`inviteValidation.ts`, `acceptInvite.ts`)

### `inviteVerifyRateLimits/{hash}`

`inviteId`, `emailHash`, `windowStartMs`, `count`, `cooldownUntilMs`, `updatedAt`. Key = `sha256(inviteId:sha256(email))`. (`verifyInvite.ts`)

### Custom Claims (token)

`role`, `activeTenantId`, `activeBranchId`, `tier`, `business`, `pMask`. (`buildBusinessClaims.ts`)

### Relationships

`users.role → roles/{id}`; `users.activeTenantId → tenants/{id}`; `users.activeBranchId → tenants/{id}/branches/{id}`; `invites.tenantId/branchId/role` map to the same. Staff placeholder: `tenants/{t}/branches/{b}/staffs` with `inviteId`/`uid` linkage.

### Derived / calculated

- `pMask` (derived; §12).
- `business` (derived from role/tenant).
- `tier` (read from tenant `workspacePlan`).
- Session `role.permissions` (decoded from `pMask` when present).



### Transactions

`createTenantAndBootstrapOwner` writes tenant + default branch + user doc inside a single Firestore transaction (with tenant-id uniqueness check). (`createTenantAndBootstrapOwner.ts`)

---



## 12. Business Calculations



### 12.1 Effective Permissions → `pMask`

Formula: `TierGate( ApplyOverrides( BaseRolePermissions, StaffOverrideDelta ) )`, then encode to CSV of `ResourceID.ActionID`. (`permissionClaims.ts computeEffectivePermissions`)

1. **Base permissions** — `role.features` compiled via `compileFeatureAccessToPermissions`; `superadmin → ['*']`. (`buildBusinessClaims.ts loadBasePermissions`)
2. **Overrides** — staff `featureOverrides` converted to a grant/revoke delta (`buildPMaskDelta`) and applied (add/remove). (`applyToggleOverrides`)
3. **Tier gate (hard)** — keep a permission only if its resource is a core resource (`settings, files, branches, users, roles, tenants, reports`) or its feature is in the tenant tier. (`filterByTier`)
4. **Encode** — `*` if superuser, else sorted CSV of mapped IDs. (`permissionMasks.ts encodePermissions`)

Client decodes `pMask` back to permission strings via `decodePermissions`. (`configs/permissionMasks.ts`)

### 12.2 `business` claim

`business = (role === 'superadmin') || Boolean(tenantId)`. (`buildBusinessClaims.ts`)

### 12.3 `tier`

`tier = tenants/{activeTenantId}.workspacePlan || 'free'`. (`buildBusinessClaims.ts loadTier`)

### 12.4 Token-refresh decision

Refresh when `users/{uid}.claimsUpdatedAt.toMillis() > token.issuedAtTime`. (`AuthProvider.tsx`)

### 12.5 Rate-limit evaluation (`verifyInvite`)

Window = 60s, max 6 attempts; on exceed, cooldown = now + 5min; during cooldown all attempts blocked. (`verifyInvite.ts evaluateRateLimit`)

---



## 13. Side Effects


| Operation                               | Automatic side effects                                                                                                                                                                                                                                                                  |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `acceptInvite`                          | Creates Auth user; writes `users/{uid}`; updates staff doc (`uid`, `email`, `inviteStatus: accepted`); sets claims; bumps `claimsUpdatedAt`; updates invite (`Accepted`, `acceptedAt`, `activatedUserId`, `staffLinkStatus`). On failure: rolls back created Auth user and `users` doc. |
| `createTenantAndBootstrapOwner`         | Seeds `admin` role if missing; creates tenant + default branch; writes owner `users` doc; sets owner claims; bumps `claimsUpdatedAt`.                                                                                                                                                   |
| `setupBusinessClaims` (legacy)          | Creates default branch; upserts user doc as admin; seeds `admin` role; sets claims; bumps `claimsUpdatedAt`.                                                                                                                                                                            |
| `users` doc update (role/tenant/branch) | `onUserUpdated` recomputes & sets claims; bumps `claimsUpdatedAt`.                                                                                                                                                                                                                      |
| `users` doc delete                      | `onUserDeleted` deletes Firebase Auth account.                                                                                                                                                                                                                                          |
| `tenant.workspacePlan` change           | `onTenantUpdated` recomputes claims for all active-tenant users (batches of 10).                                                                                                                                                                                                        |
| `staff.featureOverrides`/`role` change  | `onStaffAccessToggleUpdated` recomputes that user's claims; syncs role to `users` doc if changed.                                                                                                                                                                                       |
| `roles.features` change                 | `onRoleUpdated` recomputes claims for all users with that role (batches of 10).                                                                                                                                                                                                         |
| Successful sign-in (App)                | `requestNotificationPermission(uid)` initializes FCM. (`App.tsx`)                                                                                                                                                                                                                       |
| Sign-in claims update                   | Client force-refreshes ID token and re-validates session silently.                                                                                                                                                                                                                      |


---



## 14. Dependencies

**Upstream (Authentication relies on):**

- Firebase Authentication (identity, providers, password reset, token issuance).
- `users`, `roles`, `tenants`, `branches` collections and their services (`usersApi`, `rolesApi`, `tenantsApi`, `branchesApi`).
- Permission config (`configs/permissions`, `configs/permissionMasks`) and Functions-side mirror (`utils/shared/*`, `permissionClaims`, `workspaceTiers`).

**Downstream (rely on Authentication):**

- Every protected route/module (gated by `session` + workspace access in `Layout`).
- Firestore Rules (read `request.auth.token` claims: `role`, `pMask`, `activeTenantId`, `activeBranchId`).
- All Cloud Functions enforcing tenant/branch/permission scoping via claims.
- Tenant Management (owner bootstrap), Staff (invites), Notifications (FCM token tied to uid).

---



## 15. Failure Conditions


| Scenario                       | Behavior                                                                          | Source                                        |
| ------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------- |
| Wrong credentials              | Friendly message (`Invalid email or password.`)                                   | `firebaseAuthErrors.ts`                       |
| Email already in use (sign-up) | `An account with this email already exists.`                                      | `firebaseAuthErrors.ts`                       |
| Weak password                  | `Password must be at least 6 characters.`                                         | `firebaseAuthErrors.ts`                       |
| Too many attempts              | `Too many attempts. Please try again later.`                                      | `firebaseAuthErrors.ts`                       |
| Popup blocked/closed           | Specific friendly messages                                                        | `firebaseAuthErrors.ts`                       |
| Claims missing after retries   | `Missing role in functional claims` → treated as provisioning-pending (→ pricing) | `service.ts`, `AuthProvider.tsx`              |
| User doc missing               | `User record not found` → provisioning-pending                                    | `service.ts`                                  |
| Tenant missing in claims       | `Tenant missing in claims` → provisioning-pending                                 | `service.ts`                                  |
| User disabled                  | `User account disabled` (error surfaced, sign-out offered)                        | `service.ts`                                  |
| Tenant disabled/suspended      | `Tenant account disabled`                                                         | `service.ts`                                  |
| Role mismatch (token vs DB)    | `Role mismatch. Please sign in again.`                                            | `service.ts`                                  |
| Invalid/expired/revoked invite | `permission-denied` `INVALID_INVITE`; generic client message                      | `inviteValidation.ts`, `AcceptInvitePage.tsx` |
| Invite rate limit exceeded     | `permission-denied` `INVALID_INVITE` (after cooldown)                             | `verifyInvite.ts`                             |
| Inviter lost authority         | `permission-denied` (inviter cannot assign)                                       | `acceptInvite.ts`                             |
| Email in another workspace     | `already-exists` with workspace-specific message                                  | `acceptInvite.ts`                             |
| Delete account with tenant     | `failed-precondition` (off-board first)                                           | `deleteMyAccount.ts`                          |


**Recovery:** Provisioning-pending users are routed to `/pricing` (no hard failure). Stale tokens self-heal via force-refresh. Claim changes self-heal via the `claimsUpdatedAt` listener.

---



## 16. Edge Cases

- **Claims propagation delay:** up to 5 one-second retries before declaring missing role. (`service.ts`)
- **Branch fetch failure:** session still returned with `branch = undefined` (graceful during migration). (`service.ts`)
- **Multi-tenant user:** active tenant = `activeTenantId` or first `tenants` key; `hasSessionWorkspace` also accepts any membership. (`service.ts`, `workspaceAccess.ts`)
- `callbackUrl` **safety:** rejects non-local, protocol-relative (`//`), and auth-route targets, falling back to `/`. (`workspaceAccess.ts`)
- `shouldWaitForWorkspaceClaims`**:** when `idTokenClaims` is null but session has a workspace, UI shows a loader instead of bouncing to pricing. (`workspaceAccess.ts`, `Layout.tsx`)
- **Staff placeholder missing on accept:** account still created; invite marked `staffLinkStatus: missing-placeholder`; warning logged. (`acceptInvite.ts`)
- **Token vs hash invite tokens:** acceptance accepts either `tokenHash` (preferred) or legacy plaintext `token`, both via timing-safe compare. (`inviteValidation.ts`)
- `pMask == '*'` **in Rules:** treated as superadmin equivalent. (`firestore.rules isSuperAdmin`)
- **Google provider reused for sign-up:** "sign up with Google" simply signs in; no separate registration. (`SignupPage.tsx`)

---



## 17. External Integrations


| Integration                                | Business purpose                                                               | Source                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------ | -------------------------------------- |
| **Firebase Authentication**                | Identity, credential/federated sign-in, password reset, token + custom claims. | `firebaseConfig.ts`, `service.ts`      |
| **Google OAuth**                           | Federated sign-in/up (toggle via `VITE_ENABLE_GOOGLE_AUTH`).                   | `service.ts`, `authConfig.ts`          |
| **GitHub OAuth**                           | Federated sign-in (service-only, not in UI).                                   | `service.ts`                           |
| **Firebase App Check (reCAPTCHA v3)**      | Abuse protection for backend calls when `VITE_FIREBASE_APPCHECK_SITE_KEY` set. | `firebaseConfig.ts`                    |
| **Firebase Cloud Functions (asia-south1)** | Server-trusted invite/tenant/claim operations.                                 | `firebaseConfig.ts`, `functions/src/`* |
| **Firebase Cloud Messaging**               | Post-login push registration.                                                  | `App.tsx`                              |


---



## 18. Known Functional Limitations


| Item                               | Status                                              | Evidence                                                                                                             |
| ---------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| GitHub sign-in                     | **Implemented in service, not exposed in UI**       | `signInWithGithub` in `service.ts`; no button in forms.                                                              |
| Account linking (`linkWithGoogle`) | **Implemented in service, no UI entry point found** | `service.ts linkWithPopup`.                                                                                          |
| `setupBusinessClaims`              | **Legacy / restricted**                             | Explicitly documented as legacy; refuses non-owner/non-superadmin.                                                   |
| Email verification enforcement     | **Not enforced for CRM access**                     | No `emailVerified` gate in `isValidUser`; invite/owner accounts are pre-verified.                                    |
| Multi-tenant switching UI          | **Not in this module**                              | `tenants` map exists; active-tenant switching not handled in Authentication code.                                    |
| "Keep me signed in" checkbox       | **Cosmetic**                                        | Persistence is always `browserLocalPersistence`; checkbox does not change behavior. (`SignInForm.tsx`, `service.ts`) |


---



## 19. Traceability


| Business rule / behavior                              | Implementation                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Sign-in/up/out, Google/GitHub, reset, link, delete    | `src/features/auth/service.ts` (`AuthService`)                                                                |
| Session validation & permission decode                | `src/features/auth/service.ts` (`isValidUser`)                                                                |
| Auth state, live claim refresh, `can`/`hasPermission` | `src/features/auth/AuthProvider.tsx`, `AuthContext.tsx`                                                       |
| Route guards                                          | `src/features/auth/components/AuthGuard.tsx`; `src/components/SuperAdminGuard.tsx`                            |
| Login / Signup / Accept-invite pages                  | `src/features/auth/components/{LoginPage,SignupPage,AcceptInvitePage}.tsx`                                    |
| Workspace-access gating & safe callback               | `src/features/auth/utils/workspaceAccess.ts`; `src/layouts/Layout.tsx`                                        |
| Invite link precheck                                  | `src/features/auth/utils/invitePrecheck.ts`                                                                   |
| Auth error mapping                                    | `src/features/auth/utils/firebaseAuthErrors.ts`                                                               |
| Form validation                                       | `src/features/auth/components/parts/{SignInForm,SignupForm,ForgotPasswordForm}.tsx`                           |
| Permission enums & masks (client)                     | `src/configs/permissions.ts`, `src/configs/permissionMasks.ts`                                                |
| Invite verification (rate-limited)                    | `functions/src/verifyInvite.ts`                                                                               |
| Invite acceptance + account creation                  | `functions/src/acceptInvite.ts`, `functions/src/utils/inviteValidation.ts`                                    |
| Tenant + owner bootstrap                              | `functions/src/createTenantAndBootstrapOwner.ts`                                                              |
| Legacy claim bootstrap                                | `functions/src/setupBusinessClaims.ts`                                                                        |
| Claims builder & permission pipeline                  | `functions/src/utils/buildBusinessClaims.ts`, `functions/src/utils/permissionClaims.ts`                       |
| Claim sync / Auth deletion triggers                   | `functions/src/userSync.ts`                                                                                   |
| Self-service deletion                                 | `functions/src/deleteMyAccount.ts`                                                                            |
| Claim-based access control                            | `firestore.rules` (`isSuperAdmin`, `hasPermission`, `canAcceptOwnInvite`, `users`/`invites`/`tenants` blocks) |
| Routing & provider wiring                             | `src/main.tsx`, `src/App.tsx`, `src/firebase/firebaseConfig.ts`                                               |


