# 02 — Tenant Management Manual & Automation QA Checklist

This checklist translates the ScoreFit Tenant Management business specification (`docs/business-specification/02-tenant-management.md`) and the comprehensive End-to-End test suites from `tests/tenentmanagement/` and `tests/sign-up/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/create-business`, `/branches`, `/departments`, `/tenant-settings`, `/pricing`
- **Coverage**: Tenant Onboarding, Workspace Plan Tiers, Branch/Department Lifecycle, Auto-Slugging, GSTIN Invoicing Configurations, RBAC Claims Propagation, and Tier Gate Enforcements.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify workspace creation, branch configuration, department setup, and tenant settings for valid business owners.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-POS-01` | Create Workspace (Owner Onboarding) | User registered on `/signup` with plan claimed. | 1. Navigate to `/create-business`.<br>2. Enter unique Business Name, Contact Person, and 10-digit Phone.<br>3. Submit onboarding form. | Tenant is created with `Active` status on chosen plan; default `main` branch created; owner gets `admin` claims and is routed to `/`. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tenantmanagement-positive.spec.js`) |
| `TC-TENANT-POS-02` | Business-ID Availability Check | User on `/create-business`. | 1. Type business name (e.g. "Iron Fitness").<br>2. Check generated slug (`iron-fitness`).<br>3. Blur field to trigger verification. | API confirms slug availability; displays green checkmark indicator. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-POS-03` | Create Branch | Workspace owner/admin on multi-branch tier. | 1. Navigate to `/branches`.<br>2. Click "Add Branch".<br>3. Fill Branch Name, Address, City, and Phone.<br>4. Click "Save". | Branch is successfully created and appears in the branches list under the active tenant. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-POS-04` | Create Department | Admin user in active branch. | 1. Navigate to `/departments`.<br>2. Click "Add Department".<br>3. Enter unique Department Name (e.g. "Personal Training").<br>4. Click "Create". | Department is created successfully under the active branch and listed in the data table. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-TENANT-POS-05` | Update Tenant Settings | Workspace owner. | 1. Navigate to `/tenant-settings`.<br>2. Edit contact info, brand colors, and logo.<br>3. Click "Save Changes". | Settings update successfully, confirmation toast displays, and changes persist across page refresh. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-POS-06` | Auto-Slug Real-Time Generation | User on `/create-business`. | 1. Type "Gold's Gym Mumbai 2026". | Form auto-generates normalized slug `golds-gym-mumbai-2026` in real-time. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-POS-07` | Multi-Department Assignment to Staff | Department exists. | 1. Navigate to `/staff` -> Add Staff.<br>2. Open Department dropdown.<br>3. Select newly created department. | Department is selectable and properly linked to the staff profile. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify tier restrictions, duplicate prevention, format validations, and access controls.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-NEG-01` | Duplicate Business ID | Business ID already exists. | 1. Navigate to `/create-business`.<br>2. Input an existing registered business ID slug.<br>3. Submit form. | System displays error: `"Business ID is already taken."` Submission blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-02` | Invalid Business ID Format | Navigated to `/create-business`. | 1. Manually edit business ID with uppercase letters or special chars (e.g. `Gym@123`).<br>2. Submit form. | Client-side validation blocks submission (`^[a-z0-9-]+$`); shows format warning. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-03` | Branch Tier Limit Reached | Tenant on `free` / `basic` plan (1 branch limit). | 1. Navigate to `/branches`.<br>2. Attempt to add a 2nd branch. | Create button is blocked or action prompts `"Tier limit reached. Upgrade plan"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-04` | Unauthorized Branch Creation | Staff without `branches:create` claim. | 1. Log in as Front Desk staff.<br>2. Attempt to access `/branches` or dispatch POST request. | UI hides creation controls; direct API requests return HTTP `403 Forbidden`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-05` | Unauthorized Tenant Settings Update | Staff without `tenants:write` claim. | 1. Log in as Trainer/Front Desk.<br>2. Attempt to save changes on `/tenant-settings`. | Action blocked by Firestore Security Rules; error alert displayed. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-06` | Invalid GSTIN Format When Tax Enabled | Navigated to `/tenant-settings`. | 1. Toggle "Enable Tax Invoicing".<br>2. Enter malformed GSTIN (e.g. 12 characters instead of 15).<br>3. Click "Save". | Zod validation displays: `"GSTIN must be exactly 15 alphanumeric characters."` Save is blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-07` | Missing Required Business Profile Fields | Navigated to `/create-business`. | 1. Leave "Business Name" or "Contact Person" blank.<br>2. Click "Create Workspace". | Submission is blocked; empty fields are highlighted with `"This field is required"`. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-08` | Empty Department Name Creation | Navigated to `/departments`. | 1. Click "Add Department".<br>2. Leave department name blank and submit. | Input shows validation error: `"Department name is required."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-NEG-09` | Invalid Business Phone Number | Navigated to `/create-business`. | 1. Enter non-numeric or 8-digit phone number in Business Phone field.<br>2. Submit. | Form validation error: `"Please enter a valid 10-digit phone number."` | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify real-time tier recomputation, auto-slug overrides, phone composition, and fallback states.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TENANT-EDGE-01` | Plan Change Live Claim Recomputation | Super-Admin modifies tenant plan. | 1. Super-Admin upgrades tenant `workspacePlan` from `free` to `pro`.<br>2. Tenant admin performs action. | `onTenantUpdated` Cloud Function triggers; client listeners update claims seamlessly without re-login. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-EDGE-02` | Auto-Slug Manual Override Behavior | Navigated to `/create-business`. | 1. Type "Mega Gym".<br>2. Manually edit slug to `custom-slug-99`.<br>3. Edit Business Name to "Mega Gym Deluxe". | Manual edits permanently disable auto-slugging; `custom-slug-99` is retained. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-EDGE-03` | International Phone Composition Edge | Navigated to `/create-business`. | 1. Select international country code (e.g. `+1`, `+44`, `+971`).<br>2. Enter valid local number.<br>3. Submit. | Phone parses, validates according to selected country format, and stores normalized E.164 string. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-EDGE-04` | Undefined Plan Grace State Handling | Legacy tenant with undefined `workspacePlan`. | 1. Load tenant where `workspacePlan` is null/undefined.<br>2. Inspect navigation menus. | `useWorkspaceGate.gateActive` defaults to false, keeping modules accessible (grace fallback). | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-EDGE-05` | Rapid Double-Click on Workspace Creation | Navigated to `/create-business`. | 1. Fill valid business details.<br>2. Rapidly double-click "Create Workspace". | Button debounces; only one tenant workspace is provisioned. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-TENANT-EDGE-06` | Special Characters & Emojis in Business Name | Navigated to `/create-business`. | 1. Enter `PowerHouse 🏋️‍♂️ (Andheri West & Co.)` as Business Name. | Display name preserves emojis and symbols; slug strips symbols to `powerhouse-andheri-west-co`. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Tenant Management

1. **Test Configurations:**
   - Centralize onboarding test constants in `tests/tenentmanagement/configs/tenant-config.js`.
2. **Slug Verification Debounce:**
   - On `/create-business`, allow a 500ms debounce after typing the name before asserting availability state.
3. **Multi-Branch Tier Testing:**
   - When asserting `TC-TENANT-NEG-03`, mock the `useWorkspaceGate` response or seed a test tenant with `workspacePlan: 'free'` to verify that branch addition controls are properly disabled.

### Execution Commands:
```bash
# Run all Tenant Management tests
npx playwright test tests/tenentmanagement

# Run positive flow
npx playwright test tests/tenentmanagement/positive-flow

# Run negative flow
npx playwright test tests/tenentmanagement/negative-flow

# Run edge flow
npx playwright test tests/tenentmanagement/edge-flow
```
