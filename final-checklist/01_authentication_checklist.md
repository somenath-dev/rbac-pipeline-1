# 01 — Authentication Manual & Automation QA Checklist

This checklist translates the ScoreFit Authentication business specification (`docs/business-specification/01-authentication.md`) and the comprehensive End-to-End test suites from `tests/sign-in/`, `tests/sign-up/`, and `tests/authentication/` into an exhaustive, executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/signin`, `/signup`, `/accept-invite`, `/pricing`, `/create-business`
- **Coverage**: Email/Password Sign-In, New User Sign-Up, Staff Invite Redemption, Password Reset, Google OAuth, Session Persistence, Route Guards, RBAC Token Refresh, Form Boundary Validations, and Stress/Debounce Protections.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that standard authentication, registration, onboarding, and session management flows work flawlessly for valid users.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-POS-01` | Valid Email/Password Sign-In | User exists with an active tenant. | 1. Navigate to `/signin`.<br>2. Enter valid registered email and password.<br>3. Click "Sign In". | User successfully logs in and is redirected to the CRM shell (`/`) or `callbackUrl`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`LoginPage.signIn()`) |
| `TC-AUTH-POS-02` | New User Sign-Up (No Tenant) | Email does not exist in Auth. | 1. Navigate to `/signup`.<br>2. Enter valid email, password, confirm password.<br>3. Check "Accept Terms & Conditions".<br>4. Click "Sign Up". | Firebase Auth account is created. User is redirected to `/pricing` to select a workspace tier. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignupPage.signUp()`) |
| `TC-AUTH-POS-03` | Accept Staff Invite | Valid `inviteId`, `token`, and `email` exist in database. | 1. Navigate to `/accept-invite?inviteId=...&token=...`.<br>2. Enter matching invited email & new password.<br>3. Submit the form. | Firebase Auth account created with staff claims. User redirected to `/` logged in as staff. | - [ ] Pass<br>- [ ] Fail | `Automated` (`AcceptInvitePage.acceptInvite()`) |
| `TC-AUTH-POS-04` | Send Password Reset Email | Registered user exists in Firebase. | 1. Navigate to `/signin`.<br>2. Click "Forgot Password".<br>3. Enter valid email and submit. | Success confirmation message is shown. Password reset email is dispatched via Firebase. | - [ ] Pass<br>- [ ] Fail | `Automated` (`LoginPage.requestPasswordReset()`) |
| `TC-AUTH-POS-05` | Google Sign-In (OAuth Popup) | Valid Google Account. | 1. Navigate to `/signin`.<br>2. Click "Continue with Google".<br>3. Complete Google OAuth popup dialog. | Pop-up completes. User is signed in and routed based on tenant status. | - [ ] Pass<br>- [ ] Fail | `Automated` (`LoginPage.googleSignInButton`) |
| `TC-AUTH-POS-06` | User Sign-Out | User is currently authenticated. | 1. Click user Profile avatar in header.<br>2. Click "Sign Out". | Session is cleared from local storage/memory. User is safely redirected to `/signin`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`LoginPage.signOut()`) |
| `TC-AUTH-POS-07` | "Keep Me Signed In" Session Persistence | User has valid login credentials. | 1. Navigate to `/signin`.<br>2. Enter credentials and check "Keep me signed in".<br>3. Submit login.<br>4. Reload browser or open in new tab. | User remains signed in; session persists without prompting for re-login. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-AUTH-POS-08` | Multi-Step Owner Onboarding Journey | Fresh unregistered email. | 1. Complete `/signup`.<br>2. On `/pricing`, claim the Free Plan Tier.<br>3. On `/create-business`, enter Gym Name, Contact Person, Phone.<br>4. Create a membership plan on `/plans`.<br>5. Add a member on `/members`.<br>6. Complete POS Checkout. | Full onboarding flow completes seamlessly from signup to invoice generation. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_positive.spec.js`) |
| `TC-AUTH-POS-09` | Staff & Department Onboarding Journey | Authenticated admin. | 1. Navigate to `/departments` and add new department.<br>2. Navigate to `/staff`, create trainer assigned to department.<br>3. Navigate to `/session-plans`, create plan with default trainer.<br>4. Create member and checkout via POS. | Full trainer onboarding & service plan assignment journey succeeds. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Verify that the system enforces security controls, input validation, and proper error messaging when invalid inputs are provided.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-NEG-01` | Invalid Credentials | User exists. | 1. Navigate to `/signin`.<br>2. Enter valid email with wrong password.<br>3. Click "Sign In". | Displays inline error: `"Invalid email or password."` Login blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-02` | Sign-Up Email Conflict | Email already registered in Firebase. | 1. Navigate to `/signup`.<br>2. Enter existing email and valid password.<br>3. Check Terms and submit. | Displays inline error: `"An account with this email already exists."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-03` | Accept Expired / Invalid Invite | Invite token expired or revoked. | 1. Navigate to `/accept-invite` with expired token.<br>2. Fill credentials and submit. | Displays `"permission-denied"` or `"INVALID_INVITE"` error. Account not created. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-04` | Disabled User Account | User `status` is set to `Inactive` or disabled. | 1. Navigate to `/signin`.<br>2. Enter valid credentials of disabled account. | Access blocked, displays `"User account disabled"` and provides a Sign-Out button. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-05` | Route Guarding (Unauthenticated Access) | Anonymous user (no session). | 1. Directly navigate to `/members`, `/attendance`, or `/settings`. | Intercepted by `AuthGuard`. User is redirected to `/signin` with `callbackUrl`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-06` | Invalid Email Format on Sign-In / Sign-Up | Navigated to `/signin` or `/signup`. | 1. Enter `user#domain.com`, `user@`, or `plainaddress` in email field.<br>2. Attempt submission. | Client-side validation blocks submission; displays `"Please enter a valid email address."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-07` | Weak Password on Registration | Navigated to `/signup`. | 1. Enter valid email.<br>2. Enter password with fewer than 6 characters (e.g., `12345`).<br>3. Attempt submission. | Displays validation error: `"Password must be at least 6 characters long."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-08` | Missing Terms of Service Agreement | Navigated to `/signup`. | 1. Fill valid email, password, and confirmation.<br>2. Leave "Accept Terms & Conditions" unchecked.<br>3. Click "Sign Up". | Submission is blocked; checkbox is highlighted or alert prompts to accept terms. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-09` | Pricing Tier Selection Bypass | Fresh user registered but no plan chosen. | 1. Attempt to navigate directly to `/create-business`. | System intercepts and redirects back to `/pricing` with a prompt to select a plan first. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-10` | Password and Confirm Password Mismatch | Navigated to `/signup`. | 1. Enter `Password123!` in Password.<br>2. Enter `DifferentPass123!` in Confirm Password.<br>3. Submit. | Displays error: `"Passwords do not match."` Submission is blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-NEG-11` | Empty Required Fields | Navigated to `/signin` or `/signup`. | 1. Leave all fields blank.<br>2. Click submit button. | Native/Zod validation triggers; highlights `"Email is required"` and `"Password is required"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Security)

**Goal:** Verify edge conditions, boundary values, rapid interactions, and security resilience.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-AUTH-EDGE-01` | Live Permission Sync | User is actively signed in. | 1. Admin modifies user's role/permissions in another browser/session.<br>2. User navigates app. | Token silently force-refreshes (`claimsUpdatedAt` listener). New permissions apply without re-login. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-02` | Invite Rate Limiting | Valid invite URL. | 1. Submit incorrect password on `/accept-invite` 7 times within 60s. | At the 7th attempt, a 5-minute cooldown is enforced (HTTP 429 / permission-denied). | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-03` | Self-Service Account Deletion (No Tenant) | User signed in with NO active workspace. | 1. Navigate to `/settings` -> Account.<br>2. Click "Delete Account" and confirm. | Account is deleted from Firestore and Firebase Auth. Redirected to `/signin`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-04` | Prevent Deletion (Active Tenant Owner) | User signed in WITH an active tenant. | 1. Navigate to `/settings` -> Account.<br>2. Attempt account deletion. | Server returns `failed-precondition`. Deletion is blocked to prevent orphaned tenants. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-05` | Rapid Double-Click Debounce on "Sign In" | Navigated to `/signin`. | 1. Fill valid credentials.<br>2. Rapidly double-click or multi-click "Sign In" button. | UI disables button and displays loading spinner immediately. Exactly 1 Auth request dispatched. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-06` | Rapid Double-Click Debounce on "Sign Up" | Navigated to `/signup`. | 1. Fill valid registration details.<br>2. Rapidly click "Sign Up" multiple times. | Button is disabled after first click. Exactly 1 user account is created without server errors. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-07` | Extreme Input Length Validation | Navigated to `/signin` or `/signup`. | 1. Enter >255 characters in email, password, or gym name fields.<br>2. Click submit. | System handles safely without breaking UI layout, freezing, or dumping unhandled stack traces. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-08` | Pure Whitespace Input Handling | Navigated to `/signin` or `/signup`. | 1. Enter spaces only in email and password fields.<br>2. Submit form. | Client-side validation trims input and triggers required field validation without dispatching API call. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-09` | Trailing Whitespace in Confirm Password | Navigated to `/signup`. | 1. Enter `SecurePass123!` in Password.<br>2. Enter `SecurePass123! ` (with trailing space) in Confirm Password. | Strict validation detects mismatch and alerts user that passwords do not match. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-10` | Non-Standard Characters & XSS Sanitization | Navigated to `/signup`. | 1. Enter `<script>alert(1)</script>` or `Gym 🏋️‍♂️ & Fitness'` in Gym/User Name.<br>2. Submit. | Script tags are sanitized/escaped; unicode emojis are supported without XSS execution. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-AUTH-EDGE-11` | Rapid Checkbox Toggling ("Keep Me Signed In") | Navigated to `/signin`. | 1. Rapidly toggle "Keep me signed in" 10 times, ending in checked state.<br>2. Submit valid login. | UI remains responsive, state is captured accurately, and session persistence reflects final state. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Authentication

When writing or updating the Playwright test suite for Authentication, strictly adhere to the following architecture:

1. **Page Object Model (POM) Structure:**
   - `LoginPage.js`: Encapsulates sign-in, sign-out, forgot password, and Google OAuth interactions.
   - `SignupPage.js`: Encapsulates registration, terms agreement, and validation checks.
   - `AcceptInvitePage.js`: Encapsulates staff invite redemption and password setup.
2. **Session Storage State (Speed Optimization):**
   - For downstream test suites (Members, POS, Attendance), use Playwright's `browserContext.storageState({ path: 'auth.json' })` to reuse authenticated sessions and prevent redundant UI logins.
3. **Live Claims Sync Validation (`TC-AUTH-EDGE-01`):**
   - Use the Firebase Admin SDK to update the Firestore user document `claimsUpdatedAt` timestamp during test execution, then assert that the client UI responds automatically without page refresh.
4. **Rate Limit Acceleration (`TC-AUTH-EDGE-02`):**
   - Use Playwright's `request` API context to rapidly dispatch 7 invalid verify requests directly to the endpoint to assert the HTTP 429 response without artificial sleep delays.
5. **OAuth Mocking (`TC-AUTH-POS-05`):**
   - Mock Firebase Auth `signInWithPopup` via `page.route()` to test federated flows reliably in CI environments.

### Execution Commands:
```bash
# Run all Authentication tests
npx playwright test end_to_end_testing/automation_testing/authentication

# Run positive flow
npx playwright test end_to_end_testing/automation_testing/authentication/positive-flow

# Run negative flow
npx playwright test end_to_end_testing/automation_testing/authentication/negative-flow

# Run edge flow
npx playwright test end_to_end_testing/automation_testing/authentication/edge-flow
```
