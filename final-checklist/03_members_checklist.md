# 03 — Members Manual & Automation QA Checklist

This checklist translates the ScoreFit Member Directory business specification (`docs/business-specification/03-members.md`) and the comprehensive End-to-End test suites from `tests/members/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/members`, `/members/new`, `/members/[id]`
- **Coverage**: Member Creation, Derived Status Automation (`active`, `inactive`, `expired`, `paused`), Profile Edits, Search & Filtering, CSV Import/Export, Boundary Limits, and Security Isolation.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify complete member lifecycle, profile management, status recomputation, and data exports.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-POS-01` | Create Valid Member Profile | Authorized staff on `/members`. | 1. Navigate to `/members` -> Click "Add Member".<br>2. Enter Full Name, 10-digit Phone, Gender, DOB, and Email.<br>3. Click "Create Member". | Member profile is successfully saved, assigned a unique Member ID, and listed in the directory grid. | - [ ] Pass<br>- [ ] Fail | `Automated` (`member-positive.spec.js`) |
| `TC-MEM-POS-02` | Derived Status - Active on Subscription | Member profile exists with `inactive` status. | 1. Assign an active subscription plan to member via POS or Subscriptions tab.<br>2. Trigger status recomputation. | Member's derived status automatically updates to `active` with green badge. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-POS-03` | Edit Member Profile Details | Member exists in database. | 1. Open Member Details page.<br>2. Edit Address, Emergency Contact, and Medical Notes.<br>3. Click "Save Changes". | Profile details update immediately and persist across page reloads. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-POS-04` | Member Search and Advanced Filtering | Multiple members exist. | 1. Navigate to `/members`.<br>2. Enter search query (Name or Phone) in search bar.<br>3. Apply status filter (e.g. `Active`). | Data grid filters in real-time, displaying only matching member records. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-POS-05` | Member Directory CSV Export | Members exist in tenant. | 1. Navigate to `/members`.<br>2. Click "Export CSV". | CSV file downloads with correct headers, UTF-8 encoding, and matching member data. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-POS-06` | Complete Member User Journey | Authenticated admin. | 1. Create member on `/members`.<br>2. Launch POS drawer.<br>3. Select member and purchase service plan.<br>4. Verify member profile reflects new plan and active status. | End-to-end flow completes smoothly; member card shows active plan. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-MEM-POS-07` | Member Photo / Avatar Upload | Member profile open. | 1. Upload valid image file (JPG/PNG < 2MB).<br>2. Click Save. | Photo uploads to Firebase Storage, generates thumbnail, and displays in profile header. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Verify strict boundary validation on phone numbers, dates of birth, required fields, and duplicate handling.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-NEG-01` | Phone Number Boundary - 9 Digits | Navigated to Add Member modal. | 1. Enter 9-digit phone number (e.g. `987654321`).<br>2. Fill required fields and click "Create Member". | Validation error: `"Phone must be exactly 10 digits."` Creation is blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` (`member-negative.spec.js`) |
| `TC-MEM-NEG-02` | Phone Number Boundary - 11 Digits | Navigated to Add Member modal. | 1. Enter 11-digit phone number (e.g. `98765432100`).<br>2. Fill required fields and submit. | Validation error: `"Phone must be exactly 10 digits."` Creation is blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` (`member-negative.spec.js`) |
| `TC-MEM-NEG-03` | Duplicate Member Phone Number | Phone number already exists in tenant. | 1. Enter phone number belonging to existing member.<br>2. Fill name and click "Create Member". | System blocks submission with error: `"A member with this phone number already exists."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-NEG-04` | Future Date of Birth | Navigated to Add Member modal. | 1. Set Date of Birth to tomorrow or future year.<br>2. Click "Create Member". | Form validation error: `"Date of birth cannot be in the future."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-NEG-05` | Missing Mandatory Name / Phone Fields | Navigated to Add Member modal. | 1. Leave Name and Phone blank.<br>2. Click "Create Member". | Required fields are highlighted with inline error messages: `"Name is required"` and `"Phone is required"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-NEG-06` | Invalid Email Format | Navigated to Add Member modal. | 1. Enter `member#domain.com` in email field.<br>2. Click "Create Member". | Form validation error: `"Please enter a valid email address."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-NEG-07` | Whitespace-Only Member Name | Navigated to Add Member modal. | 1. Enter only spaces in the Full Name field.<br>2. Fill valid phone and submit. | Client validation trims spaces and alerts `"Name cannot be empty"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & Security)

**Goal:** Verify leap years, senior citizen age boundaries, rapid clicks, XSS injection sanitization, and data isolation.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MEM-EDGE-01` | Leap Year Date of Birth | Navigated to Add Member modal. | 1. Set DOB to `29/02/2000` (leap year).<br>2. Submit form. | Date is successfully parsed and saved without off-by-one errors. | - [ ] Pass<br>- [ ] Fail | `Automated` (`member-edge.spec.js`) |
| `TC-MEM-EDGE-02` | Senior Citizen Extreme Age Boundary | Navigated to Add Member modal. | 1. Set DOB to 120+ years ago (e.g. `1900-01-01`).<br>2. Submit form. | System displays validation alert `"Please verify birth year"` or gracefully handles extreme age. | - [ ] Pass<br>- [ ] Fail | `Automated` (`member-edge.spec.js`) |
| `TC-MEM-EDGE-03` | Derived Status Auto-Expiry Transition | Member with subscription expiring today. | 1. Subscription reaches `endDate` (midnight).<br>2. Cloud Function recomputes derived status. | Member status automatically transitions from `active` to `expired`/`inactive`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-EDGE-04` | Bulk Member CSV Import (1000 Records) | Admin on Bulk Import page. | 1. Upload CSV containing 1,000 member rows.<br>2. Trigger batch processing. | Import completes in <30s; invalid rows are logged in error report without rolling back valid records. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MEM-EDGE-05` | Cross-Tenant Data Isolation Guard | Authenticated in Tenant A. | 1. Send direct API request to fetch Member ID belonging to Tenant B. | Server blocks request with HTTP `403 Forbidden` or `404 Not Found` due to workspace context enforcement. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-EDGE-06` | Rapid Double-Click on "Create Member" | Navigated to Add Member modal. | 1. Fill valid member data.<br>2. Rapidly double-click "Create Member". | Button disables instantly; only 1 member document created in database. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-EDGE-07` | SQL / Script Injection in Notes & Name | Navigated to Add Member modal. | 1. Enter `<script>alert('xss')</script>` in Name and Medical History.<br>2. Save and view profile. | Content is sanitized and rendered as plain text without script execution. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-MEM-EDGE-08` | Unicode & Non-Latin Character Support | Navigated to Add Member modal. | 1. Enter name with accented/Devanagari characters (e.g. `रोहित शर्मा`, `Renée Dupont`).<br>2. Save and search. | Name is saved accurately and search indexing finds the member. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Members

1. **Randomized Test Data:**
   - Always append `Date.now()` to member names and generate unique 10-digit phone numbers in test configs to prevent unique constraint collisions.
2. **Page Objects:**
   - Use `MembersPage.js` for grid interactions and `AddMemberModal.js` for form field entries.
3. **Derived Status Assertions:**
   - When testing status transitions, assert both the visual UI badge color/text and the backend Firestore document `derivedStatus` attribute.

### Execution Commands:
```bash
# Run all Member tests
npx playwright test tests/members

# Run positive flow
npx playwright test tests/members/positive-flow

# Run negative flow
npx playwright test tests/members/negative-flow

# Run edge flow
npx playwright test tests/members/edge-flow
```
