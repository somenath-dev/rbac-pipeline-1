# 01 — Authentication Manual & Automation QA Checklist

This checklist translates the ScoreFit Authentication business specification (`docs/business-specification/01-authentication.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/signin`, `/signup`, `/settings`, `/unauthorized`, `/pricing`, `/onboarding?tier=free`, `/accept-invite`
- **Coverage**: Email/Password Sign-In, Sign-Up with 5 password rules, Terms consent, Google OAuth, Password Reset, Account Menu, Route Guards, `callbackUrl` handling, Staff Invite Redemption, Live Permission Sync, and Account Deletion.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Partial` | Existing code exercises part of the scenario, but no dedicated test asserts it. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that authentication, registration, onboarding, and account flows work for valid users.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-POS-01` | Valid Email/Password Sign-In | Live / Legacy | Active user with an active workspace. | 1. Navigate to `/signin`.<br>2. Enter valid email and password.<br>3. Click `Sign in`. | User is signed in and enters the CRM. With a `callbackUrl`, the user lands on that page. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/auth.setup.js` signs in when no cached session exists) |
| `TC-AUTH-POS-02` | New User Sign-Up (No Workspace) | Live / Legacy | Email is not registered. | 1. Navigate to `/signup`.<br>2. Enter email, a password meeting all 5 rules, and a matching confirm password.<br>3. Check `I agree to the Terms and Conditions`.<br>4. Click `Create Account`. | Account is created. User is redirected to `/pricing`, with no error shown for the missing workspace. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-03` | Accept Staff Invite | Legacy | Invite status is `Invited`, not expired or revoked; inviter is still authorized; email has no existing account. | 1. Open the invite link `/accept-invite?inviteId=...&invite=...&email=...`.<br>2. Enter the invited email and a password.<br>3. Submit. | Account is created with the invited role. User is signed in and lands on `/`. Invite becomes `Accepted`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-04` | Password Reset from Sign-In | Live | Registered user with an accessible mailbox. | 1. Navigate to `/signin`.<br>2. Click `Forgot Password?`.<br>3. In the inline `Reset Password` form, enter the email.<br>4. Click `Send reset link`. | Request is accepted and a reset email arrives. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-05` | Google Sign-In | Live / Legacy | Valid Google account; popups allowed. | 1. Navigate to `/signin`.<br>2. Click `Google`.<br>3. Complete the Google popup. | User is signed in. A user with a workspace enters the CRM; a user without one goes to `/pricing`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-06` | User Sign-Out | Live / Legacy | User is signed in. | 1. Open the Account menu.<br>2. Click `Sign out`. | Session ends and user returns to `/signin`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-07` | Session Persistence ("Keep me signed in") | Live / Legacy | Valid credentials. | 1. Navigate to `/signin` and confirm `Keep me signed in` is **checked by default**.<br>2. Sign in.<br>3. Reload, then open the app in a new tab. | User remains signed in after reload and in the new tab. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-08` | Owner Onboarding Journey (Free Tier) | Live / Legacy | Fresh, unregistered email. | 1. Complete `/signup`.<br>2. On `/pricing`, click `Get started` on the `Free` card.<br>3. Confirm the route is `/onboarding?tier=free`.<br>4. Complete the business details and submit. | Workspace is created on the `Free` tier with a default branch. User enters the CRM at `/` as `Admin`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-09` | Staff Onboarding Journey | Legacy | Signed in as `Admin`; an unregistered staff email is available. | 1. Create a staff member and send an invite (see checklist 13).<br>2. In a clean browser session, accept the invite.<br>3. Browse the CRM as the new staff member. | Staff member can sign in and sees only the modules allowed by role and plan. *(The former `/departments` step was removed because that route returns 404.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-10` | Sign-In Screen Content & Links | Live | Not signed in; desktop viewport. | 1. Navigate to `/signin`.<br>2. Check the heading, form, header links, and footer. | Shows `Welcome back 👋`, `Email Address`, `Password`, `Forgot Password?`, `Sign in`, `Google`, and `Register`. `Pricing` and `Features` link to `https://score.fit/business/#pricing`; `Help & Support` to `mailto:support@scorefit.in`; `Sign up` to `/signup`; `Terms & Conditions` to `/terms`; `Privacy Policy` to `/privacy`. | - [ ] Pass<br>- [ ] Fail | `Pending` (locators in `SigninPage.js`) |
| `TC-AUTH-POS-11` | Password Visibility Toggle | Live | On `/signin`, then `/signup`. | 1. Type a password.<br>2. Click the visibility toggle twice.<br>3. On `/signup`, repeat for `Confirm Password`. | Text is revealed, then masked again. The entered value does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` (`SigninPage.togglePasswordVisibility()`) |
| `TC-AUTH-POS-12` | Live Password Rule Checklist | Live | On `/signup`. | 1. Type a password gradually until all rules are met, e.g. `Passw0rd!`. | All 5 rules are shown and update as they are met: `At least 8 characters`, `One uppercase letter`, `One lowercase letter`, `One number`, `One special character (e.g. ! @ # $)`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-13` | Terms Consent Unlocks Sign-Up | Live | On `/signup`. | 1. Confirm the Terms checkbox is **unchecked by default**.<br>2. Check it. | `Create Account` and `Google` both change from disabled to enabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-14` | Google Sign-Up | Live / Legacy | Google account not yet used in ScoreFit. | 1. On `/signup`, check the Terms box.<br>2. Click `Google` and complete the popup. | Account is created and user is routed to `/pricing`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-15` | `callbackUrl` Return After Sign-In | Live / Legacy | Signed out; user has a workspace. | 1. Open `/offers`.<br>2. Confirm redirect to `/signin?callbackUrl=%2Foffers`.<br>3. Sign in. | User lands on `/offers`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-16` | `Register` Preserves `callbackUrl` | Live | Signed out. | 1. Open `/signin?callbackUrl=%2Foffers`.<br>2. Click `Register`. | User lands on `/signup` and the URL still contains the same `callbackUrl`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-17` | Return from Reset Form to Login | Live | On `/signin`. | 1. Click `Forgot Password?`.<br>2. Click `Back to login`. | Sign-in form is shown again without leaving `/signin`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-18` | Password Reset from Account Settings | Live / Legacy | Signed in; accessible mailbox. | 1. Navigate to `/settings` → `Account & Security`.<br>2. Click `Send Reset Email`. | Reset email arrives at the signed-in user's address. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-19` | Account Menu Items & Links | Live | Signed in as `Admin`. | 1. Open the Account menu.<br>2. Check each item. | Menu lists `My leaves`, `My attendance` (`/me?view=attendance`), `My payslips` (`/me?view=payslips`), `Account settings` (`/settings`), `Add a workspace`, `Billing` (`/billing-invoice`), `Appearance`, and `Sign out`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-20` | Appearance Setting | Live | Signed in. | 1. Open Account menu → `Appearance`.<br>2. Select `Light`, `Dark`, then `System`. | All 3 options are available and the theme changes to match each selection. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-21` | Linked Google Status | Live | Signed in with an account linked to Google. | 1. Navigate to `/settings` → `Account & Security`. | Shows `Google — Linked`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-22` | Public Routes Without Sign-In | Live | Signed out. | 1. Open `/signin`, `/signup`, `/pricing`, `/terms`, and `/privacy` directly. | Every page loads without a redirect to `/signin`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Verify that security controls, input validation, and error messages work when input or access is invalid.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-NEG-01` | Invalid Credentials | Legacy | User exists. | 1. On `/signin`, enter a valid email with a wrong password.<br>2. Click `Sign in`. | Shows `Invalid email or password.` User stays signed out. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-02` | Sign-Up Email Conflict | Legacy | Email is already registered. | 1. On `/signup`, enter the existing email and valid passwords.<br>2. Check Terms and click `Create Account`. | Shows `An account with this email already exists.` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-03` | Expired, Revoked, or Used Invite | Legacy | One invite in each state: expired, revoked, already `Accepted`. | 1. Open each invite link.<br>2. Enter email and password and submit. | A generic error is shown and no account is created. Server returns `permission-denied` (`INVALID_INVITE`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-04` | Disabled User Account | Legacy | User is `Inactive` or disabled. | 1. Sign in with that user's valid credentials. | Access is blocked with `User account disabled` and a sign-out button is offered. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-05` | Route Guard (Unauthenticated) | Live (`/offers`) / Legacy (others) | Signed out. | 1. Open `/offers` directly.<br>2. Repeat for `/members`, `/attendance`, and `/settings`. | Redirected to `/signin?callbackUrl=...` with the original path encoded, e.g. `%2Foffers`. No protected content is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-06` | Invalid Email Format | Legacy | On `/signin`, then `/signup`. | 1. Enter `user#domain.com`, `user@`, and `plainaddress` in turn.<br>2. Attempt to submit. | Submission is blocked with an email validation message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-07` | Weak Password on Sign-Up | Live | On `/signup` with a valid email and Terms checked. | 1. Try each password below, with a matching confirm password:<br>• `Pass1!a` (7 characters)<br>• `password1!` (no uppercase)<br>• `PASSWORD1!` (no lowercase)<br>• `Password!` (no number)<br>• `Password1` (no special character) | Each attempt is blocked and only the one failed rule is shown as unmet. No account is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-08` | Terms Not Accepted | Live | On `/signup`. | 1. Fill all fields with valid values.<br>2. Leave the Terms box unchecked. | **Both** `Create Account` and `Google` are disabled. Shows `Accept the Terms and Conditions to continue.` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-09` | Onboarding Without Sign-In | Legacy | Signed out. | 1. Open `/create-business` directly. | Onboarding is not accessible without a signed-in account. *(The former "must select a plan first" expectation is not in the spec; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-10` | Password and Confirm Password Mismatch | Live / Legacy | On `/signup` with Terms checked. | 1. Enter `Password123!` in `Password`.<br>2. Enter `DifferentPass123!` in `Confirm Password`.<br>3. Attempt to submit. | Submission is blocked with a mismatch message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-11` | Empty Required Fields | Live / Legacy | On `/signin`, then `/signup` with Terms checked. | 1. Leave all fields blank.<br>2. Attempt to submit. | Submission is blocked and required fields are indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-12` | `Admin` Opens Super Admin Routes | Live | Signed in as `Admin`. | 1. Open `/users` directly.<br>2. Open `/tenants` directly. | Redirected to `/unauthorized` with `You don’t have access to this page` and `Your role (Admin) doesn’t include this module.` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-13` | Unmounted Routes | Live | Signed in as `Admin`. | 1. Open `/roles` directly.<br>2. Open `/departments` directly. | No module data is shown. **Known defect:** currently shows the raw developer error page (`💿 Hey developer 👋`) instead of a branded 404 page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-14` | Suspended or Disabled Workspace | Legacy | User's workspace is `Inactive`, `Suspended`, or disabled. | 1. Sign in with valid credentials. | Access is blocked with `Tenant account disabled` and a sign-out button is offered. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-15` | Password Reset for Unregistered Email | Legacy | Email is not registered. | 1. On `/signin`, open the reset form.<br>2. Enter the unregistered email and click `Send reset link`. | Response does not reveal whether the account exists. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-16` | Invalid Email in Reset Form | Derived | Reset form is open on `/signin`. | 1. Submit with a blank email.<br>2. Submit with `user@`. | Submission is blocked with a validation message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-17` | Malformed Invite Link | Legacy | None. | 1. Open an invite link with an `inviteId` shorter than 6 characters.<br>2. Repeat with an `invite` token shorter than 20 characters.<br>3. Repeat with both missing. | Link is rejected as invalid and no account is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-18` | Invite Accepted with Wrong Email | Legacy | Valid invite. | 1. Open the invite link.<br>2. Submit with an email other than the invited one. | A generic error is shown and no account is created. Invite stays `Invited`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-19` | Invite for an Existing Account | Legacy | Invited email already has an account: (a) no other workspace, (b) in a different workspace. | 1. Submit the invite for each case. | Both are rejected (`already-exists`). Case (b) shows a workspace-specific message. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-20` | Inviter Lost Authority | Legacy | Inviter's staff-creation permission was removed after sending the invite. | 1. Accept the invite. | Rejected with `permission-denied`. No account is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-21` | Google Popup Closed or Blocked | Legacy | On `/signin`. | 1. Click `Google` and close the popup.<br>2. Repeat with popups blocked in the browser. | A friendly message is shown for each case and the form remains usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-NEG-22` | Too Many Failed Sign-Ins | Legacy | Dedicated throwaway account. | 1. Submit wrong passwords repeatedly until throttled. | Shows `Too many attempts. Please try again later.` | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Security)

**Goal:** Verify boundary values, rapid interactions, timing conditions, and security resilience.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-EDGE-01` | Live Permission Sync | Legacy | Staff user is signed in. | 1. In another session, an `Admin` changes the staff user's role or permissions.<br>2. Staff user continues using the app. | New permissions apply without signing in again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-02` | Invite Verification Rate Limit | Legacy | Dedicated test invite. | 1. Send 7 `verifyInvite` requests for the same invite and email within 60 seconds.<br>2. Retry during the next 5 minutes. | First 6 attempts are evaluated. The 7th starts a 5-minute cooldown that also blocks valid attempts. Server returns `permission-denied` (`INVALID_INVITE`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-03` | Account Deletion (No Workspace) | Legacy | Throwaway account with **no** workspace membership. | 1. Trigger self-service account deletion *(UI entry point unconfirmed; see Open Question 2)*. | Account is deleted and user is signed out. The same credentials no longer work. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-04` | Account Deletion Blocked (Has Workspace) | Live / Legacy | Workspace owner is signed in. | 1. Navigate to `/settings` and check the Danger Zone.<br>2. Call the `deleteMyAccount` function directly for a test account that has a workspace. | Danger Zone shows a notice with no delete button. Direct call returns `failed-precondition` and the account remains. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-05` | Rapid Double-Click on `Sign in` | Derived | On `/signin`. | 1. Enter valid credentials.<br>2. Click `Sign in` several times rapidly. | Only one sign-in request is sent and user is signed in once. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-06` | Rapid Double-Click on `Create Account` | Derived | On `/signup` with valid details and Terms checked. | 1. Click `Create Account` several times rapidly. | One account is created and no "already exists" error appears. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-07` | Extreme Input Length | Derived | On `/signin`, then `/signup`. | 1. Enter more than 255 characters in the email and password fields.<br>2. Attempt to submit. | Input is handled safely with no layout break, freeze, or raw error. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-08` | Whitespace-Only Input | Derived | On `/signin`, then `/signup`. | 1. Enter only spaces in the email and password fields.<br>2. Attempt to submit. | Submission is blocked by validation. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-09` | Trailing Space in Confirm Password | Derived | On `/signup`. | 1. Enter `SecurePass123!` in `Password`.<br>2. Enter `SecurePass123! ` (with a trailing space) in `Confirm Password`. | Values are treated as different and submission is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-10` | Special Characters & XSS in Business Name | Derived | On the onboarding form (`/signup` has no name field). | 1. Enter `<script>alert(1)</script>` as the business name and submit.<br>2. Repeat with `Gym 🏋️‍♂️ & Fitness'`. | Script never executes. Any accepted value is displayed as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-11` | Unchecked "Keep me signed in" | Live / Legacy | On `/signin`. | 1. **Uncheck** `Keep me signed in` and sign in.<br>2. Close and reopen the browser, then open the app. | **Known limitation:** user stays signed in because the checkbox is cosmetic. Record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-12` | Unsafe `callbackUrl` (Open Redirect) | Legacy | Signed out; user has a workspace. | 1. Sign in from `/signin?callbackUrl=` with each value:<br>• `https%3A%2F%2Fexample.com`<br>• `%2F%2Fexample.com`<br>• `%2Fsignin` | User lands on `/` each time. Never leaves the app or enters a redirect loop. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-13` | Re-Unchecking Terms | Live | On `/signup` with Terms checked. | 1. Uncheck the Terms box. | `Create Account` and `Google` become disabled again and the consent message returns. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-14` | Password Length Boundary | Live | On `/signup` with Terms checked. | 1. Enter `Passw0!` (7 characters).<br>2. Enter `Passw0r!` (8 characters). | 7 characters fails the length rule. 8 characters passes all 5 rules. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-15` | Invite Password Rule Inconsistency | Legacy | Valid invite. | 1. On `/accept-invite`, submit a 6-character password such as `abcdef`. | **Known mismatch:** the invite flow is documented as accepting 6+ characters while `/signup` enforces 5 rules. Record actual behavior (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-16` | Delayed Workspace Setup After Sign-In | Legacy | Account whose role claim is still being provisioned. | 1. Sign in immediately after account creation. | App retries up to 5 times at 1-second intervals. If still incomplete, user goes to `/pricing` without an error. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-17` | Role Mismatch | Legacy | User's stored role differs from the role in their session token, even after refresh. | 1. Sign in or reload the app. | Shows `Role mismatch. Please sign in again.` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-18` | Browser Back After Sign-Out | Derived | Signed in on a protected page. | 1. Sign out.<br>2. Press the browser Back button. | User stays on or returns to `/signin`. No protected data is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-19` | Narrow Viewport Sign-In | Live | Mobile-width viewport. | 1. Navigate to `/signin`.<br>2. Check the `Contact us` link. | Form is usable. `Contact us` links to `tel:+918420400141` (desktop uses `mailto:support@scorefit.in`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-EDGE-20` | GitHub Sign-In Not Exposed | Live | Signed out. | 1. Check `/signin` and `/signup`. | No GitHub button is present on either page. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw 404 page | `/roles` and `/departments` show the developer error page. | `TC-AUTH-NEG-13` | - [ ] |
| Unlabelled button | `/settings` → `Account & Security` has an empty icon button with no label beside `Send Reset Email`. | `TC-AUTH-POS-18` | - [ ] |
| Old branding | `"Fitzo CRM"` text still appears twice in `/settings`. | `TC-AUTH-POS-21` | - [ ] |
| Cosmetic checkbox | `Keep me signed in` has no effect on session persistence (legacy code reference). | `TC-AUTH-EDGE-11` | - [ ] |
| Inconsistent password rules | Invite flow documents a 6-character minimum; `/signup` enforces 5 rules. | `TC-AUTH-EDGE-15` | - [ ] |

### Open Questions for the Product Team
1. **Onboarding route:** Is `/create-business` still in use, or fully replaced by `/onboarding?tier=free`? Must a user choose a plan before onboarding? (`TC-AUTH-POS-08`, `TC-AUTH-NEG-09`)
2. **Account deletion:** Where in the UI can a user without a workspace delete their account? (`TC-AUTH-EDGE-03`)
3. **Invite passwords:** Should `/accept-invite` enforce the same 5 rules as `/signup`? (`TC-AUTH-EDGE-15`)
4. **Validation messages:** What is the approved wording for invalid email, password mismatch, and empty fields? The spec does not define it. (`TC-AUTH-NEG-06`, `NEG-10`, `NEG-11`)

---

## 5. Playwright Automation Guidelines: Authentication

### Current state
- There are no dedicated authentication specs in this repository.
- `pages/SigninPage.js` covers the `/signin` form, links, and actions, but not the inline reset form.
- `tests/auth.setup.js` signs in through the UI for each role, but **skips sign-in when a cached session exists** in `playwright/.auth`. A passing setup run does not prove that sign-in works.

### Guidelines
1. **Page Objects:** Extend `SigninPage.js` with the reset form. Add `SignupPage.js` and `AcceptInvitePage.js` when automating those flows.
2. **Clean sessions:** Run sign-in, sign-up, and route guard tests in a fresh context with no cached session.
3. **Session reuse:** For other modules, use `authenticateSession()` from `tests/support/auth-helper.js`. Firebase stores its session in IndexedDB, which this helper restores.
4. **Disabled buttons:** For `TC-AUTH-NEG-08`, assert `toBeDisabled()` on both buttons. Do not try to click them.
5. **"Keep me signed in":** The box is checked by default, and `fillCredentials(..., false)` does not uncheck it. Call `uncheck()` explicitly in `TC-AUTH-EDGE-11`.
6. **Google sign-in:** The popup belongs to Google and is unreliable to automate. Automate button state and popup opening; test the full flow manually.
7. **Shared accounts:** Never use the shared role accounts for throttling, deletion, disabling, or role-change tests. Use throwaway accounts.
8. **Legacy scenarios:** Confirm `Legacy` behavior manually before automating it.

### Suggested automation order
1. `TC-AUTH-POS-01`, `POS-06`, `POS-15`, `NEG-01`, `NEG-05`, `NEG-12` — access control
2. `TC-AUTH-POS-12`, `POS-13`, `NEG-07`, `NEG-08`, `NEG-10`, `EDGE-13`, `EDGE-14` — sign-up validation; no account needs to be created
3. `TC-AUTH-POS-10`, `POS-11`, `POS-16`, `POS-17`, `POS-19`, `POS-22`, `EDGE-12` — navigation and content

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> There is no `npm` script for authentication tests yet. Add one to `package.json` when authentication specs are added.
