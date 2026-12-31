# 01 — Authentication

> **Live UI Audit:** Verified on `2026-12-30` against `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`). Backend, Firestore, Cloud Function, custom-claim, Security Rules, and source-file references below are retained as *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Authentication establishes **who the user is** (identity) and **what workspace, role, branch, and permissions they carry** (authorization context). It is the gateway to the entire CRM: no business module is reachable without a validated authentication session.

### Scope

- Email/password sign-in and sign-up (`/signin`, `/signup`).
- Federated sign-in via Google (GitHub provider exists only as a *(legacy code reference — not directly observable in browser UI)* and is not surfaced on `/signin` or `/signup`).
- Inline password reset on `/signin` (`Forgot Password?` → `Reset Password`) and reset trigger on `/settings` (`Account & Security`).
- Authenticated account menu (`/me?view=attendance`, `/me?view=payslips`, `/settings`, `/billing-invoice`, `Add a workspace`, `Appearance`, `Sign out`).
- Route guards and unauthenticated/unauthorized redirects observed live (`/offers`, `/users`, `/tenants`, `/roles`, `/departments`).
- Invite-based account creation (`/accept-invite`), session validation against Firestore (`users`, `roles`, `tenants`, `branches`), Firebase custom claims (`role`, `activeTenantId`, `activeBranchId`, `tier`, `business`, `pMask`), claim recomputation triggers, and self-service account deletion *(legacy code reference — not directly observable in browser UI)*.

Owner onboarding (tenant creation) and staff invitation issuance are **triggered** from Authentication flows but specified in `02-tenant-management.md` and `13-staff.md`.

### Business Objectives

- Guarantee that every authenticated CRM user is bound to exactly one **active tenant** and **active branch** at any moment *(legacy code reference — not directly observable in browser UI)*.
- Make permissions **claim-centric** (carried in the ID token as `pMask`) so client UI, Firestore Rules, and Cloud Functions all evaluate the same permission set *(legacy code reference — not directly observable in browser UI)*.
- Keep authorization in sync automatically when role, tenant tier, staff overrides, or active branch change — without forcing manual re-login *(legacy code reference — not directly observable in browser UI)*.

### Responsibilities

- Authenticate credentials through Firebase Authentication *(legacy code reference — not directly observable in browser UI)*.
- Enforce live sign-up password complexity rules (5 rules) and Terms & Conditions consent before allowing `Create Account` or `Google` sign-up.
- Validate that the Firebase identity maps to an active, non-disabled CRM user, tenant, and role *(legacy code reference — not directly observable in browser UI)*.
- Decode/derive the in-app permission set and expose `can()` / `hasPermission()` checks *(legacy code reference — not directly observable in browser UI)*.
- Redirect unauthenticated protected routes to `/signin?callbackUrl=...` (observed on `/offers`) and unauthorized roles to `/unauthorized` (observed for `Admin` on `/users` and `/tenants`).

---

## 2. Business Concepts

| Concept                        | Definition                                                                                                                                                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Firebase User**              | The raw identity record in Firebase Authentication (uid, email, providers). Identity only — no business authority *(legacy code reference — not directly observable in browser UI)*.                                     |
| **CRM Session**                | The validated, app-level object combining `user`, `role`, `tenant`, and `branch`. Built by `authService.isValidUser`. Presence of a `session` is the gate for protected routes *(legacy code reference — not directly observable in browser UI)*. |
| **Custom Claims**              | Server-set token fields: `role`, `activeTenantId`, `activeBranchId`, `tier`, `business`, `pMask`. The single source of authorization truth across client, Rules, and Functions *(legacy code reference — not directly observable in browser UI)*. |
| **pMask**                      | Compact CSV encoding of granular permissions as stable `ResourceID.ActionID` pairs (e.g. `5.2` = `members:read`). `*` means superuser *(legacy code reference — not directly observable in browser UI)*.                 |
| **Workspace / Tenant**         | The business account a user belongs to (`activeTenantId`). Observed active workspace: `Demogym`. A user may have multiple tenant memberships (`user.tenants` map) *(legacy code reference — not directly observable in browser UI)*. |
| **Active Branch**              | The branch (`activeBranchId`) within the active tenant that scopes branch-level data and permissions. Observed active branch: `Main Branch` (ID `main`).                                                                   |
| **Tier / Workspace Plan**      | The tenant's subscription tier (`workspacePlan`; live tiers: `Free` on public `/pricing`, `Basic`, `Growth`, `Max` — see `02-tenant-management.md`). Legacy default `free` in code *(legacy code reference — not directly observable in browser UI)*. |
| **Invite**                     | A pending authorization grant (`invites/{inviteId}`) tying an email to a `role`, `tenantId`, and `branchId`, redeemable to create a staff account *(legacy code reference — not directly observable in browser UI)*.     |
| **Provisioning-pending state** | A signed-in Firebase user whose claims/user doc are not yet complete. Treated as "no workspace yet" (route to pricing), not an error *(legacy code reference — not directly observable in browser UI)*.                  |

---

## 3. Actors

| Actor                               | Identity                                         | Responsibilities / Permissions                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Anonymous visitor**               | Not signed in                                    | Observed public entry points: `/signin`, `/signup`, `/pricing`, `/terms`, `/privacy` (legacy code also lists `/accept-invite` and public offer/check-in pages). Redirected from `/offers` to `/signin?callbackUrl=%2Foffers`. |
| **Authenticated-without-workspace** | Firebase user, no `activeTenantId`/tenant claim  | Signed in but has no CRM session for a workspace. Routed to `/pricing` to create or join a workspace *(legacy code reference — not directly observable in browser UI)*.                                                     |
| **Workspace Owner (admin)**         | `role: admin` (UI label: `Admin`), owns a tenant (`tenant.ownerUid`) | Observed live on `Demogym` (`Main Branch`, `Growth Plan`). Denied `/users` and `/tenants` via `/unauthorized` (`"Your role (Admin) doesn’t include this module."`). Legacy code notes full tenant-level feature access *(legacy code reference — not directly observable in browser UI)*. |
| **Staff member**                    | Tenant role assigned via invite                  | Permissions from role features ∩ staff overrides ∩ tenant tier. Active branch scopes their access *(legacy code reference — not directly observable in browser UI)*.                                                      |
| **Super Admin**                     | `role: superadmin`                               | Wildcard `*` permissions; bypasses tenant/branch/tier gates. May not have a tenant *(legacy code reference — not directly observable in browser UI)*.                                                                     |
| **Invited user (pre-acceptance)**   | Email recipient of an invite                     | Can redeem invite to create an account; bounded by inviter's authority and invite validity *(legacy code reference — not directly observable in browser UI)*.                                                             |

---

## 4. Entry Points

| Entry point                                                                                            | Type                                     | Trigger / Live UI Behavior                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/signin`                                                                                              | Route (live UI verified)                 | Email/password sign-in, `Google` button, `Keep me signed in`, inline `Forgot Password?` reset form, `Register` → `/signup` (preserves `?callbackUrl=...`).              |
| `/signup`                                                                                              | Route (live UI verified)                 | Self-service account creation (`Create your account 👍`); 5 live password rules; `Create Account` & `Google` disabled until Terms accepted.                             |
| `/settings`                                                                                            | Route (live UI verified)                 | `Account & Security`: shows `Google — Linked`, `Send Reset Email`, an unlabelled empty icon button, and legacy `"Fitzo CRM"` text ×2.                                   |
| `/me?view=attendance`, `/me?view=payslips`                                                             | Route (linked from Account menu)         | Self-service attendance and payslip views (`My leaves` also listed in Account menu).                                                                                    |
| `/billing-invoice`                                                                                     | Route (linked from Account menu)         | Per-branch billing management (detailed in `02-tenant-management.md`).                                                                                                  |
| `/unauthorized`                                                                                        | Route (live UI verified)                 | Shown when `Admin` accesses `/users` or `/tenants`: `"You don’t have access to this page"` / `"Your role (Admin) doesn’t include this module."`.                        |
| `/accept-invite?inviteId&invite&email`                                                                 | Route (`AcceptInvitePage`)               | Redeem staff invite *(legacy code reference — not directly observable in browser UI)*.                                                                                  |
| `/create-business`                                                                                     | Route (guarded by `RequireFirebaseAuth`) | Owner onboarding after sign-up *(legacy code reference — not directly observable in browser UI; live public `/pricing` `Free` tier routes to `/onboarding?tier=free`)*. |
| `authService.*`                                                                                        | Client service                           | Programmatic sign-in/out, link, reset, delete *(legacy code reference — not directly observable in browser UI)*.                                                        |
| `acceptInvite`                                                                                         | Cloud Function (callable)                | Server-side invite redemption + account creation *(legacy code reference — not directly observable in browser UI)*.                                                     |
| `verifyInvite`                                                                                         | Cloud Function (callable)                | Pre-validate an invite (with rate limiting) *(legacy code reference — not directly observable in browser UI)*.                                                          |
| `createTenantAndBootstrapOwner`                                                                        | Cloud Function (callable)                | Create tenant + bootstrap owner claims *(legacy code reference — not directly observable in browser UI)*.                                                               |
| `setupBusinessClaims`                                                                                  | Cloud Function (callable, legacy)        | Bootstrap claims for an already-owned tenant *(legacy code reference — not directly observable in browser UI)*.                                                         |
| `deleteMyAccount`                                                                                      | Cloud Function (callable)                | Self-service account deletion *(legacy code reference — not directly observable in browser UI)*.                                                                        |
| `onUserUpdated` / `onUserDeleted` / `onTenantUpdated` / `onStaffAccessToggleUpdated` / `onRoleUpdated` | Firestore triggers                       | Claim recomputation / Auth account deletion *(legacy code reference — not directly observable in browser UI)*.                                                          |

---

## 5. Features

### 5.1 Sign-In Screen (`/signin`) & Email/Password Sign-In

- **Purpose:** Authenticate returning users and present ScoreFit Business positioning.
- **Header links (live UI):** `ScoreFit BUSINESS`, `Pricing` & `Features` (both linking to `https://score.fit/business/#pricing`), `Help & Support` (`mailto:support@scorefit.in`), YouTube / Facebook / Instagram links, `Sign up` → `/signup`, `Contact us` (`mailto:support@scorefit.in` on desktop / `tel:+918420400141` on narrow viewports).
- **Desktop marketing rail (live UI):** `AI LEAD GEN +32%`, `CHURN PREVENTED 14%`, `REVENUE BOOST +₹12k`, `AUTOMATED TASKS 2.4k`, `CONVERSIONS +18%`.
- **Form (`Welcome back 👋` / `Pick up where you left off.`):**
  - `Email Address` (placeholder `name@example.com`).
  - `Password` (placeholder `******`) with password visibility toggle.
  - `Keep me signed in` checkbox (**checked by default**; cosmetic per legacy code reference — see §18).
  - `Forgot Password?` link opening inline `Reset Password` form (`Email Address`, `Send reset link`, `Back to login`).
  - Primary `Sign in` button, `Google` button, and `Register` link → `/signup` (preserves `?callbackUrl=...`).
- **Footer (live UI):** `Terms & Conditions` (`/terms`), `Privacy Policy` (`/privacy`), `© 2026 score.fit. All rights reserved.`
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `signInWithEmailAndPassword` with `browserLocalPersistence`. On success `AuthProvider` validates and builds the session.
- **Preconditions:** Account exists; valid email format; password non-empty.
- **Postconditions:** Firebase session persisted; CRM session built if claims/user/tenant valid; redirect to `callbackUrl` or `/pricing`.

### 5.2 Google Sign-In / Sign-Up

- **Purpose:** Federated authentication via Google.
- **Live UI behavior:** `Google` button appears on both `/signin` and `/signup`. On `/signup`, **`Google` is disabled** alongside `Create Account` until `I agree to the Terms and Conditions` is checked (`"Accept the Terms and Conditions to continue."`).
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `signInWithPopup(googleProvider)`. Visible only when `VITE_ENABLE_GOOGLE_AUTH !== 'false'`.
- **Preconditions:** Google provider enabled in Firebase; popups allowed; Terms accepted on `/signup`.
- **Postconditions:** Firebase identity established. If no workspace exists, routed to `/pricing` *(legacy code reference — not directly observable in browser UI)*.

### 5.3 GitHub Sign-In (service-only)

- **Purpose:** Federated authentication via GitHub.
- **Description:** `signInWithGithub()` exists in `service.ts` *(legacy code reference — not directly observable in browser UI)*; **no UI button surfaces it** on live `/signin` or `/signup`. (See §18.)

### 5.4 Self-Service Sign-Up (`/signup`)

- **Purpose:** New owner/user account creation.
- **Form (`Create your account 👍`, live UI):**
  - `Email Address` (placeholder `name@example.com`).
  - `Password` (placeholder `Create a password`) with visibility toggle and **5 live password rules**:
    1. `At least 8 characters`
    2. `One uppercase letter`
    3. `One lowercase letter`
    4. `One number`
    5. `One special character (e.g. ! @ # $)`
  - `Confirm Password` with visibility toggle.
  - `I agree to the Terms and Conditions` checkbox (**unchecked by default**).
  - **Both `Create Account` AND `Google` are disabled** until Terms are checked, displaying `"Accept the Terms and Conditions to continue."`.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `createUserWithEmailAndPassword`. After creation, with no tenant, user is routed to `/pricing` to start onboarding. *(Note: legacy `SignupForm.tsx` doc previously recorded min length 6; live `/signup` UI enforces the 5 rules above.)*
- **Preconditions:** Email not already in use; password satisfies the 5 live rules; confirm-password match; Terms accepted.
- **Postconditions:** Firebase account created; no CRM session until a tenant is created or invite accepted *(legacy code reference — not directly observable in browser UI)*.

### 5.5 Authenticated Account Menu & Account Settings (`/settings`)

- **Account menu (live UI):** `My leaves`, `My attendance` (`/me?view=attendance`), `My payslips` (`/me?view=payslips`), `Account settings` (`/settings`), `Add a workspace`, `Billing` (`/billing-invoice`), `Appearance` (`System` / `Light` / `Dark`), `Sign out`.
- **`/settings` (`Account & Security`, live UI):**
  - Displays `Google — Linked`.
  - Provides `Send Reset Email` button plus an **unlabelled empty icon button** (UI defect — see §18).
  - Still contains **legacy `"Fitzo CRM"` text ×2** (branding defect — see §18).
  - Also contains the Danger Zone notice for workspace owners (documented in `02-tenant-management.md`).

### 5.6 Invite Acceptance *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Convert a staff invite into a real, claim-bearing account.
- **Description:** `AcceptInvitePage` → `acceptInvite` callable. Server validates the invite, verifies the inviter's authority, creates the Auth user, writes the `users` doc, links the staff placeholder, and sets claims. Client then signs in and force-refreshes the token.
- **Preconditions:** Valid `inviteId` + `invite` token + matching email; invite status `Invited`, not revoked, not expired; inviter still authorized; email not already in another workspace.
- **Postconditions:** Auth user (email pre-verified), `users/{uid}` doc, claims set, invite marked `Accepted`, staff doc linked (`inviteStatus: accepted`).

### 5.7 Session Validation *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Bind a Firebase identity to a usable CRM context.
- **Description:** `isValidUser` checks claims, user record, status, role/tenant/branch consistency, tenant status, and decodes `pMask`.
- **Preconditions:** Firebase user with email; claims contain `role` and `activeTenantId` (unless superadmin).
- **Postconditions:** A `Session { user, role, tenant, branch }` or a thrown validation error.

### 5.8 Live Permission Sync *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Apply permission changes without re-login.
- **Description:** `AuthProvider` listens to `users/{uid}`. When `claimsUpdatedAt` is newer than the current token's issue time, it force-refreshes the ID token and re-validates the session silently.
- **Preconditions:** Active session; server wrote a newer `claimsUpdatedAt`.
- **Postconditions:** Refreshed claims and updated in-memory session/permissions.

### 5.9 Password Reset

- **Purpose:** Recover access.
- **Live UI entry points:** Inline `Reset Password` form via `Forgot Password?` on `/signin` (`Email Address`, `Send reset link`, `Back to login`), and `Send Reset Email` button on `/settings` (`Account & Security`).
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `sendPasswordReset(email)` → Firebase reset email.
- **Preconditions:** Valid email.
- **Postconditions:** Reset email dispatched (Firebase does not reveal whether the account exists).

### 5.10 Self-Service Account Deletion *(legacy code reference — not directly observable in browser UI)*

- **Purpose:** Let workspace-less users delete their own account.
- **Description:** `deleteMyAccount` callable deletes `users/{uid}` (then `onUserDeleted` removes Auth), or deletes the Auth user directly when no profile exists.
- **Preconditions:** Signed in; **no** `activeTenantId` and **no** `tenants` entries.
- **Postconditions:** Account removed and local sign-out; otherwise `failed-precondition`.

### 5.11 Sign-Out

- **Purpose:** End the session.
- **Live UI entry point:** `Sign out` in the authenticated Account menu.
- **Backend mechanics *(legacy code reference — not directly observable in browser UI)*:** `signOut(firebaseAuth)`; clears the in-memory session; navigation back to `/signin`.

---

## 6. Business Workflows

### 6.1 Sign-In → CRM Entry (primary)

1. User submits credentials on `/signin` (or clicks `Google`).
2. `signInWithCredentials` authenticates with Firebase *(legacy code reference — not directly observable in browser UI)*.
3. `onAuthStateChanged` fires → `validateAndSetSession` → `isValidUser` *(legacy code reference — not directly observable in browser UI)*.
4. `isValidUser` reads token claims; if no `role`, force-refresh once, then retry up to 5× (1s apart) *(legacy code reference — not directly observable in browser UI)*.
5. Fetch `users/{uid}`; reject if missing or `Inactive`/`disabled` *(legacy code reference — not directly observable in browser UI)*.
6. If `role == superadmin`, return a wildcard session (no tenant) — bypass *(legacy code reference — not directly observable in browser UI)*.
7. Detect role/tenant/branch mismatch vs DB → force token refresh; hard error on role mismatch *(legacy code reference — not directly observable in browser UI)*.
8. Require `activeTenantId`; fetch tenant; reject if `Inactive`/`Suspended`/`disabled` *(legacy code reference — not directly observable in browser UI)*.
9. Fetch role and (best-effort) active branch *(legacy code reference — not directly observable in browser UI)*.
10. If `pMask` present, decode it to override `role.permissions`; else fall back to role's Firestore permissions *(legacy code reference — not directly observable in browser UI)*.
11. `LoginPage` routes: workspace access → `callbackUrl`; otherwise `/pricing` *(legacy code reference — not directly observable in browser UI)*.

### 6.2 Sign-Up → Onboarding (primary)

1. User opens `/signup` (via direct URL or `Register` on `/signin`, which preserves `?callbackUrl=...`).
2. User enters email, password meeting all 5 live rules, matching confirm password, and checks `I agree to the Terms and Conditions` (unlocking both `Create Account` and `Google`).
3. Firebase account created; no claims/tenant yet *(legacy code reference — not directly observable in browser UI)*.
4. `isValidUser` throws a provisioning-pending error (`Missing role in functional claims` / `User record not found` / `Tenant missing in claims`) *(legacy code reference — not directly observable in browser UI)*.
5. `AuthProvider` suppresses these as non-errors (`session = null`, `error = null`) *(legacy code reference — not directly observable in browser UI)*.
6. `SignupPage`/`LoginPage` redirect to `/pricing` → onboarding (`/onboarding?tier=free` observed on `/pricing` `Free` card; legacy code reference notes `/create-business`) → `createTenantAndBootstrapOwner` *(legacy code reference — not directly observable in browser UI)*.

### 6.3 Invite Acceptance (primary) *(legacy code reference — not directly observable in browser UI)*

1. Recipient opens `/accept-invite?inviteId&invite&email`.
2. Client precheck: `inviteId` length 6–200 (no `/`); token length ≥ 20.
3. Submit email + password → `acceptInvite` callable.
4. Server: validate inputs (password ≥ 6); load invite; `assertInviteMatches` (token/hash, email, status `Invited`, not revoked, not expired).
5. Verify inviter authority (`inviterCanAssignInvite`).
6. If email already exists in Auth: reject (`already-exists`) — different message if it belongs to another workspace.
7. Find staff placeholder by `inviteId`; resolve display name.
8. Create Auth user (`emailVerified: true`); write `users/{uid}`; link staff doc; build & set claims; mark invite `Accepted`.
9. Client signs in, force-refreshes token, `refreshSession()`, navigates to `/`.

### 6.4 Live Permission Change (alternate) *(legacy code reference — not directly observable in browser UI)*

1. Admin changes a role's features, a staff override, the tenant tier, or a user's active branch.
2. Corresponding trigger recomputes claims via `buildBusinessClaims`, calls `setCustomUserClaims`, and bumps `users/{uid}.claimsUpdatedAt`.
3. Active client's `users/{uid}` listener detects newer `claimsUpdatedAt` → force token refresh → silent re-validate.

### 6.5 Route Guard & Redirect Flows (live UI verified)

- **Unauthenticated visit to protected route (e.g. `/offers`):** Redirects to `/signin?callbackUrl=%2Foffers`. Clicking `Register` from `/signin` preserves `?callbackUrl=...` to `/signup`.
- **Authenticated `Admin` visiting super-admin routes (`/users`, `/tenants`):** Redirects to `/unauthorized` (`"You don’t have access to this page"` / `"Your role (Admin) doesn’t include this module."`).
- **Missing/unmounted routes (`/roles`, `/departments`):** Render raw React Router 404 ErrorBoundary (`"💿 Hey developer 👋"`).

### 6.6 Exceptional Flows *(legacy code reference — not directly observable in browser UI)*

- **Stale token (role/tenant/branch mismatch):** force-refresh; hard error `Role mismatch. Please sign in again.` on role mismatch.
- **Disabled user/tenant:** validation throws `User account disabled` / `Tenant account disabled`; session cleared; error shown with a Sign-out button on auth pages.
- **Claims never propagate:** after 5 retries, throws `Missing role in functional claims` (treated as provisioning-pending → pricing).
- **Invite invalid/expired/rate-limited:** generic client message; server returns `permission-denied` `INVALID_INVITE`.

### 6.7 State Diagram — Authentication Session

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
| BR-1  | Auth persistence is always `browserLocalPersistence` (set before every sign-in/up).                                                                             | `service.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-2  | A CRM session requires a `role` claim (except superadmin) and an `activeTenantId` claim.                                                                        | `service.ts isValidUser` *(legacy code reference — not directly observable in browser UI)* |
| BR-3  | Superadmin (`role == superadmin`) gets a wildcard (`['*']`) session and bypasses tenant/branch checks.                                                          | `service.ts`, `buildBusinessClaims` *(legacy code reference — not directly observable in browser UI)* |
| BR-4  | Inactive/disabled users and Inactive/Suspended/disabled tenants are denied a session.                                                                           | `service.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-5  | If DB role ≠ claim role, the user must re-authenticate (hard error).                                                                                            | `service.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-6  | When `pMask` exists in claims, it is authoritative for permissions (decoded over role perms).                                                                   | `service.ts`, `AuthProvider` *(legacy code reference — not directly observable in browser UI)* |
| BR-7  | Active tenant resolution: `user.activeTenantId` else first key of `user.tenants`.                                                                               | `service.ts getUserActiveTenantId` *(legacy code reference — not directly observable in browser UI)* |
| BR-8  | Workspace tier is a hard gate applied last; permissions for non-tier features are excluded (except superadmin, and core resources are never gated).             | `permissionClaims.ts filterByTier` *(legacy code reference — not directly observable in browser UI)* |
| BR-9  | Invite is redeemable only if status `Invited`, not revoked, not expired, with matching email and valid token/hash.                                              | `inviteValidation.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-10 | Inviter must be superadmin (and not granting superadmin), or hold `staffs:create`/`*` and belong to the invite's tenant.                                        | `acceptInvite.ts inviterCanAssignInvite` *(legacy code reference — not directly observable in browser UI)* |
| BR-11 | An email already belonging to a different workspace cannot accept an invite.                                                                                    | `acceptInvite.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-12 | Accepted invite accounts are created with `emailVerified: true`.                                                                                                | `acceptInvite.ts`, `setupBusinessClaims.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-13 | `verifyInvite` allows ≤ 6 attempts per 60s per (inviteId,email); exceeding triggers a 5-minute cooldown.                                                        | `verifyInvite.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-14 | Account self-deletion is blocked if the user has any tenant membership.                                                                                         | `deleteMyAccount.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-15 | Deleting `users/{uid}` deletes the corresponding Firebase Auth account.                                                                                         | `userSync.ts onUserDeleted` *(legacy code reference — not directly observable in browser UI)* |
| BR-16 | Claims are recomputed when `users.role`/`activeTenantId`/`activeBranchId`, `tenant.workspacePlan`, `staff.featureOverrides`/`role`, or `roles.features` change. | `userSync.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-17 | `activeBranchId` is only honored if present in the user's `branchIds`.                                                                                          | `userSync.ts sanitizeActiveBranchId` *(legacy code reference — not directly observable in browser UI)* |
| BR-18 | Legacy `setupBusinessClaims` only grants claims to the tenant owner (`tenant.ownerUid`) or a superadmin.                                                        | `setupBusinessClaims.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-19 | `business` claim is `true` for superadmin or any user bound to a tenant.                                                                                        | `buildBusinessClaims.ts` *(legacy code reference — not directly observable in browser UI)* |
| BR-20 | Post-login `callbackUrl` must be a local path and never an auth route (anti-loop).                                                                              | `workspaceAccess.ts getSafeCallbackUrl` *(legacy code reference — not directly observable in browser UI)* |
| BR-21 | On `/signup`, both `Create Account` and `Google` remain disabled until `I agree to the Terms and Conditions` is checked.                                        | Live UI verified (`2026-12-30`) |
| BR-22 | Unauthenticated access to `/offers` redirects to `/signin?callbackUrl=%2Foffers`; `Register` preserves `?callbackUrl=...`.                                      | Live UI verified (`2026-12-30`) |
| BR-23 | `Admin` role visiting `/users` or `/tenants` is redirected to `/unauthorized`.                                                                                  | Live UI verified (`2026-12-30`) |

---

## 8. Validation Rules

### Client-side

| Field/Flow               | Rule                                                                                                                                      | Source                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Sign-in email            | required; regex `^[^\s@]+@[^\s@]+\.[^\s@]+$` *(regex from legacy code reference)*                                                         | `/signin` live UI; `SignInForm.tsx` *(legacy code reference)*       |
| Sign-in password         | required (non-empty); visibility toggle present                                                                                           | `/signin` live UI; `SignInForm.tsx` *(legacy code reference)*       |
| Sign-up password         | **5 live rules:** `At least 8 characters`, `One uppercase letter`, `One lowercase letter`, `One number`, `One special character (e.g. ! @ # $)` | `/signup` live UI (`2026-12-30`, updated from legacy ≥ 6 rule)      |
| Sign-up confirm password | must equal password; visibility toggle present                                                                                            | `/signup` live UI; `SignupForm.tsx` *(legacy code reference)*       |
| Sign-up Terms            | unchecked by default; must be checked to enable **both** `Create Account` and `Google` (`"Accept the Terms and Conditions to continue."`) | `/signup` live UI (`2026-12-30`)                                    |
| Invite link              | `inviteId` 6–200 chars, no `/`; token ≥ 20 chars                                                                                          | `invitePrecheck.ts` *(legacy code reference — not directly observable in browser UI)* |
| Accept-invite submit     | email + password required; email lowercased/trimmed                                                                                       | `AcceptInvitePage.tsx` *(legacy code reference — not directly observable in browser UI)* |

### Server-side (Cloud Functions) *(legacy code reference — not directly observable in browser UI)*

| Flow                            | Rule                                                                                                                           | Source                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `acceptInvite`                  | `inviteId`, `token`, `email`, `password` required; password ≥ 6; invite must match (token/email/status/expiry/revocation)      | `acceptInvite.ts`, `inviteValidation.ts` |
| `verifyInvite`                  | `inviteId`, `token`, `email` required; rate limit                                                                              | `verifyInvite.ts`                        |
| `createTenantAndBootstrapOwner` | authenticated; tenant id matches `^[a-z0-9-]{3,40}$`; name required; capacity numeric if present; id uniqueness in transaction | `createTenantAndBootstrapOwner.ts`       |
| `setupBusinessClaims`           | authenticated; `tenantId` required; tenant must exist; caller is owner or superadmin                                           | `setupBusinessClaims.ts`                 |
| `deleteMyAccount`               | authenticated; no tenant membership                                                                                            | `deleteMyAccount.ts`                     |

### Firestore Rules *(legacy code reference — not directly observable in browser UI)*

| Resource                    | Rule                                                                                                                                                                               | Source                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `users/{userId}` read       | superadmin, own doc, same-tenant, or `users:read`                                                                                                                                  | `firestore.rules`                    |
| `users/{userId}` write      | superadmin; own profile (cannot change `id/role/disabled/email/createdAt/activeTenantId/tenants/branchIds`; `activeBranchId` must be in `branchIds`); or same-tenant `users:write` | `firestore.rules`                    |
| `tenants/{tenantId}` create | superadmin only (workspace creation is server-owned)                                                                                                                               | `firestore.rules`                    |
| `invites/{inviteId}` update | superadmin, recipient acceptance (`Invited→Accepted`, only acceptance fields), or same-tenant `staffs:write`                                                                       | `firestore.rules canAcceptOwnInvite` |

---

## 9. Permission Matrix

Claims model *(legacy code reference — not directly observable in browser UI)*: `pMask` (granular permission CSV) is authoritative; `role` falls back to `roles/{id}.permissions` only when `pMask` is absent.

| Capability                                            | Anonymous      | Auth (no workspace) | Staff (role-dependent) | Workspace Owner (`Admin`)          | Super Admin |
| ----------------------------------------------------- | -------------- | ------------------- | ---------------------- | ---------------------------------- | ----------- |
| Reach `/signin`,`/signup`,`/pricing`,`/terms`,`/privacy` | ✅              | ✅                   | ✅                      | ✅                                  | ✅           |
| Reach `/offers`                                       | ❌ (→ `/signin?callbackUrl=%2Foffers`) | — | — | ✅ (unlinked route) | ✅ |
| Reach `/users`, `/tenants`                            | ❌              | ❌                   | ❌                      | ❌ (→ `/unauthorized` live)         | ✅           |
| Reach `/roles`, `/departments`                        | —              | —                   | —                      | Raw 404 ErrorBoundary (live)       | *(not tested)* |
| Enter CRM shell (`/`)                                 | ❌              | ❌ (→ pricing)       | ✅ (if tenant access)   | ✅                                  | ✅           |
| Create tenant                                         | ❌              | ✅ (callable, legacy) | ✅ (callable, legacy)  | `Add a workspace` menu item (live) | ✅           |
| Accept invite                                         | ✅ (with token, legacy) | ✅           | ✅                      | ✅                                  | ✅           |
| Read own `users` doc                                  | ❌              | ✅                   | ✅                      | ✅                                  | ✅           |
| Update own profile (limited fields)                   | ❌              | ✅                   | ✅                      | ✅                                  | ✅           |
| Manage other users                                    | ❌              | ❌                   | `users:write` only     | Denied on `/users` live (legacy code said ✅) | ✅ |
| Wildcard `*`                                          | ❌              | ❌                   | ❌                      | ❌ (admin = all features, not `*`, legacy) | ✅ |
| Delete own account                                    | ❌              | ✅ (no tenant, legacy) | ❌ (has tenant, legacy) | ❌ (has tenant; no Danger Zone buttons live) | depends |

Permission checks in code *(legacy code reference — not directly observable in browser UI)*:

- `hasPermission(p)` and `can(resource, action)` return true if `permissions` includes `*` or the exact `resource:action`. (`AuthProvider.tsx`)
- Route-level `RequireAuth` (session), `RequireFirebaseAuth` (firebase identity), `RequireRole(roles[])` (role id membership). (`AuthGuard.tsx`)
- `SuperAdminGuard` wraps `users`, `tenants`, `roles` routes. (`main.tsx`; live UI redirects `Admin` to `/unauthorized` on `/users` and `/tenants`, while `/roles` returns raw React Router 404 ErrorBoundary.)

---

## 10. State Model

### Invite lifecycle (auth-relevant subset) *(legacy code reference — not directly observable in browser UI)*

```
Invited --accept--> Accepted
Invited --(revokedAt set / expiresAt passed)--> effectively invalid
```

- `Invited`: redeemable.
- `Accepted`: `acceptedAt`, `activatedUserId` set; `staffLinkStatus` = `linked` or `missing-placeholder`.
- Invalid: any of revoked, expired, wrong token, wrong email, or wrong status.

### User account status (`UserStatus`) *(legacy code reference — not directly observable in browser UI)*

`Active` / `Inactive` / `Invited` / `Deleted`. Sessions require effectively `active`; `Inactive`/`disabled` → denied. (`enums.ts`, `service.ts`)

### Session state (in-memory) *(legacy code reference — not directly observable in browser UI)*

`Loading → (NoSession | ValidationError | Session)`; Session may transition through silent `Refreshing` on claim updates. (`AuthProvider.tsx`)

---

## 11. Data Model

*(All Firestore collections and token internals below are legacy code reference — not directly observable in browser UI.)*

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

*(All calculations below are legacy code reference — not directly observable in browser UI.)*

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

*(All triggers and server-side side effects below are legacy code reference — not directly observable in browser UI.)*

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

- Firebase Authentication (identity, providers, password reset, token issuance) *(legacy code reference — not directly observable in browser UI)*.
- `users`, `roles`, `tenants`, `branches` collections and their services (`usersApi`, `rolesApi`, `tenantsApi`, `branchesApi`) *(legacy code reference — not directly observable in browser UI)*.
- Permission config (`configs/permissions`, `configs/permissionMasks`) and Functions-side mirror (`utils/shared/*`, `permissionClaims`, `workspaceTiers`) *(legacy code reference — not directly observable in browser UI)*.

**Downstream (rely on Authentication):**

- Every protected route/module (gated by `session` + workspace access in `Layout`) *(legacy code reference — not directly observable in browser UI)*.
- Firestore Rules (read `request.auth.token` claims: `role`, `pMask`, `activeTenantId`, `activeBranchId`) *(legacy code reference — not directly observable in browser UI)*.
- All Cloud Functions enforcing tenant/branch/permission scoping via claims *(legacy code reference — not directly observable in browser UI)*.
- Tenant Management (owner bootstrap), Staff (invites), Notifications (FCM token tied to uid).

---

## 15. Failure Conditions

| Scenario                       | Behavior                                                                                                                                             | Source                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Wrong credentials              | Friendly message (`Invalid email or password.`)                                                                                                      | `firebaseAuthErrors.ts` *(legacy code reference)* |
| Email already in use (sign-up) | `An account with this email already exists.`                                                                                                         | `firebaseAuthErrors.ts` *(legacy code reference)* |
| Weak password                  | Live `/signup` enforces 5 rules (`At least 8 characters`, uppercase, lowercase, number, special character). Legacy `firebaseAuthErrors.ts` message said `Password must be at least 6 characters.` | `/signup` live UI; `firebaseAuthErrors.ts` *(legacy code reference)* |
| Terms unchecked on `/signup`   | Both `Create Account` and `Google` disabled; shows `"Accept the Terms and Conditions to continue."`                                                  | `/signup` live UI (`2026-12-30`)              |
| Too many attempts              | `Too many attempts. Please try again later.`                                                                                                         | `firebaseAuthErrors.ts` *(legacy code reference)* |
| Popup blocked/closed           | Specific friendly messages                                                                                                                           | `firebaseAuthErrors.ts` *(legacy code reference)* |
| Claims missing after retries   | `Missing role in functional claims` → treated as provisioning-pending (→ pricing)                                                                    | `service.ts`, `AuthProvider.tsx` *(legacy code reference)* |
| User doc missing               | `User record not found` → provisioning-pending                                                                                                       | `service.ts` *(legacy code reference)* |
| Tenant missing in claims       | `Tenant missing in claims` → provisioning-pending                                                                                                    | `service.ts` *(legacy code reference)* |
| User disabled                  | `User account disabled` (error surfaced, sign-out offered)                                                                                           | `service.ts` *(legacy code reference)* |
| Tenant disabled/suspended      | `Tenant account disabled`                                                                                                                            | `service.ts` *(legacy code reference)* |
| Role mismatch (token vs DB)    | `Role mismatch. Please sign in again.`                                                                                                               | `service.ts` *(legacy code reference)* |
| Invalid/expired/revoked invite | `permission-denied` `INVALID_INVITE`; generic client message                                                                                         | `inviteValidation.ts`, `AcceptInvitePage.tsx` *(legacy code reference)* |
| Invite rate limit exceeded     | `permission-denied` `INVALID_INVITE` (after cooldown)                                                                                                | `verifyInvite.ts` *(legacy code reference)* |
| Inviter lost authority         | `permission-denied` (inviter cannot assign)                                                                                                          | `acceptInvite.ts` *(legacy code reference)* |
| Email in another workspace     | `already-exists` with workspace-specific message                                                                                                     | `acceptInvite.ts` *(legacy code reference)* |
| Delete account with tenant     | `failed-precondition` (off-board first)                                                                                                              | `deleteMyAccount.ts` *(legacy code reference)* |
| `Admin` opens `/users` or `/tenants` | Redirects to `/unauthorized` (`"You don’t have access to this page"` / `"Your role (Admin) doesn’t include this module."`)                    | Live UI verified (`2026-12-30`)               |
| Opening `/roles` or `/departments` | Raw React Router 404 ErrorBoundary (`"💿 Hey developer 👋"`)                                                                                      | Live UI verified (`2026-12-30`)               |

**Recovery:** Provisioning-pending users are routed to `/pricing` (no hard failure) *(legacy code reference — not directly observable in browser UI)*. Stale tokens self-heal via force-refresh. Claim changes self-heal via the `claimsUpdatedAt` listener.

---

## 16. Edge Cases

- **Claims propagation delay:** up to 5 one-second retries before declaring missing role (`service.ts`) *(legacy code reference — not directly observable in browser UI)*.
- **Branch fetch failure:** session still returned with `branch = undefined` (graceful during migration) (`service.ts`) *(legacy code reference — not directly observable in browser UI)*.
- **Multi-tenant user:** active tenant = `activeTenantId` or first `tenants` key; `hasSessionWorkspace` also accepts any membership (`service.ts`, `workspaceAccess.ts`) *(legacy code reference — not directly observable in browser UI)*.
- **`callbackUrl` safety:** rejects non-local, protocol-relative (`//`), and auth-route targets, falling back to `/` (`workspaceAccess.ts`) *(legacy code reference — not directly observable in browser UI)*. Live UI verified `/offers` → `/signin?callbackUrl=%2Foffers`, and `Register` preserves `?callbackUrl=...` to `/signup`.
- **`shouldWaitForWorkspaceClaims`:** when `idTokenClaims` is null but session has a workspace, UI shows a loader instead of bouncing to pricing (`workspaceAccess.ts`, `Layout.tsx`) *(legacy code reference — not directly observable in browser UI)*.
- **Staff placeholder missing on accept:** account still created; invite marked `staffLinkStatus: missing-placeholder`; warning logged (`acceptInvite.ts`) *(legacy code reference — not directly observable in browser UI)*.
- **Token vs hash invite tokens:** acceptance accepts either `tokenHash` (preferred) or legacy plaintext `token`, both via timing-safe compare (`inviteValidation.ts`) *(legacy code reference — not directly observable in browser UI)*.
- **`pMask == '*'` in Rules:** treated as superadmin equivalent (`firestore.rules isSuperAdmin`) *(legacy code reference — not directly observable in browser UI)*.
- **Google provider reused for sign-up:** "sign up with Google" simply signs in; no separate registration (`SignupPage.tsx`) *(legacy code reference — not directly observable in browser UI)*. Live UI disables `Google` on `/signup` until Terms are checked.

---

## 17. External Integrations

| Integration                                | Business purpose                                                               | Source                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------ | -------------------------------------- |
| **Firebase Authentication**                | Identity, credential/federated sign-in, password reset, token + custom claims. | `firebaseConfig.ts`, `service.ts` *(legacy code reference)* |
| **Google OAuth**                           | Federated sign-in/up (live `Google` button; `Google — Linked` in `/settings`). | Live UI; `service.ts`, `authConfig.ts` *(legacy code reference)* |
| **GitHub OAuth**                           | Federated sign-in (service-only, not in UI).                                   | `service.ts` *(legacy code reference)* |
| **Firebase App Check (reCAPTCHA v3)**      | Abuse protection for backend calls when `VITE_FIREBASE_APPCHECK_SITE_KEY` set. | `firebaseConfig.ts` *(legacy code reference)* |
| **Firebase Cloud Functions (asia-south1)** | Server-trusted invite/tenant/claim operations.                                 | `firebaseConfig.ts`, `functions/src/*` *(legacy code reference)* |
| **Firebase Cloud Messaging**               | Post-login push registration.                                                  | `App.tsx` *(legacy code reference)* |
| **External marketing & support links**     | `https://score.fit/business/#pricing`, `mailto:support@scorefit.in`, `tel:+918420400141`, YouTube / Facebook / Instagram on `/signin`. | Live UI verified (`2026-12-30`) |

---

## 18. Known Functional Limitations

| Item                               | Status                                              | Evidence                                                                                                             |
| ---------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| GitHub sign-in                     | **Implemented in service, not exposed in UI**       | `signInWithGithub` in `service.ts` *(legacy code reference)*; no button on live `/signin` or `/signup`.              |
| Account linking (`linkWithGoogle`) | **Implemented in service, no UI entry point found** | `service.ts linkWithPopup` *(legacy code reference)*; `/settings` shows `Google — Linked` (read-only status).        |
| `setupBusinessClaims`              | **Legacy / restricted**                             | Explicitly documented as legacy; refuses non-owner/non-superadmin *(legacy code reference)*.                         |
| Email verification enforcement     | **Not enforced for CRM access**                     | No `emailVerified` gate in `isValidUser`; invite/owner accounts are pre-verified *(legacy code reference)*.          |
| Multi-tenant switching UI          | **Partially exposed**                               | Account menu shows `Add a workspace` (live UI); `tenants` map exists in code *(legacy code reference)*.              |
| "Keep me signed in" checkbox       | **Cosmetic**                                        | Checked by default on live `/signin`; legacy code always sets `browserLocalPersistence` regardless of checkbox (`SignInForm.tsx`, `service.ts`). |
| `/roles` & `/departments` routes   | **Raw 404 ErrorBoundary**                           | Renders React Router developer ErrorBoundary (`"💿 Hey developer 👋"`) instead of a branded 404 or `/unauthorized` (live UI `2026-12-30`). |
| `/settings` UI defects             | **Unlabelled button & stale branding**              | `Account & Security` has an unlabelled empty icon button beside `Send Reset Email`, and legacy `"Fitzo CRM"` text remains ×2 (live UI `2026-12-30`). |
| Password rule doc mismatch         | **Updated in live UI**                              | Live `/signup` enforces 5 rules (≥ 8 chars, upper, lower, number, special char); legacy `acceptInvite.ts` and `firebaseAuthErrors.ts` notes still say ≥ 6. |

---

## 19. Traceability

*(File paths below are legacy code reference — not directly observable in browser UI.)*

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
