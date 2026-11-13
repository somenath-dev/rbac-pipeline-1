# 13 — Staff & Roles Manual & Automation QA Checklist

This checklist translates the ScoreFit Staff Management & RBAC business specification (`docs/business-specification/13-staff-and-roles.md`) and the comprehensive End-to-End test suites from `tests/staff/` and `tests/sign-in/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/staff`, `/staff/new`, `/staff/roles`, `/departments`
- **Coverage**: Staff Profile Creation, RBAC Role Assignment (`owner`, `admin`, `manager`, `trainer`, `front_desk`), Department Linking, Live Token Refresh (`claimsUpdatedAt`), Form Boundaries, and Privilege Escalation Guards.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify staff creation, role assignment, department mapping, and UI permission enforcement.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-POS-01` | Create Valid Staff Profile | Admin on `/staff`. | 1. Click "Add Staff".<br>2. Enter Name, 10-digit Phone, Email, and select Role (`trainer`).<br>3. Save staff member. | Staff profile created; appears in staff directory grid with assigned role badge. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-positive-documentation.md`) |
| `TC-STAFF-POS-02` | Assign RBAC Role with Fine-Grained Permissions | Admin on `/staff/roles`. | 1. Assign `Front Desk` role with permissions (`members:read`, `members:create`, `attendance:write`).<br>2. Save. | Custom claims update in Firebase; Front Desk user can access members & attendance but not financial reports. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-STAFF-POS-03` | Staff Profile Edit & Department Assignment | Staff and Department exist. | 1. Open Staff Edit modal.<br>2. Assign staff to "Personal Training" department.<br>3. Save changes. | Department is linked to staff profile; staff becomes selectable in session plans. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-STAFF-POS-04` | Staff Directory Search & Department Filter | Multiple staff members exist. | 1. Enter query in staff search box.<br>2. Filter by Department and Role. | Grid dynamically filters to show matching active staff members. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-STAFF-POS-05` | Staff Profile Deactivation | Active staff member. | 1. Toggle staff status to "Inactive".<br>2. Confirm deactivation. | Staff status updates to `Inactive`; login access is revoked immediately. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & RBAC Guards)

**Goal:** Prevent duplicate emails, invalid phone formats, privilege escalation, and missing mandatory fields.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-NEG-01` | Missing Staff Name Validation | Navigated to Add Staff modal. | 1. Leave Name field empty.<br>2. Fill phone and email, click Save. | Submission is blocked; staff name input displays error: `"Name is required."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-negative-documentation.md`) |
| `TC-STAFF-NEG-02` | Invalid Phone Length (9 or 11 Digits) | Navigated to Add Staff modal. | 1. Enter 9-digit or 11-digit phone number.<br>2. Click Save. | System blocks creation and displays validation warning: `"Phone must be exactly 10 digits."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-negative-documentation.md`) |
| `TC-STAFF-NEG-03` | Invalid Staff Email Format | Navigated to Add Staff modal. | 1. Enter `staff#domain.com` in email field.<br>2. Click Save. | Form validation error: `"Please enter a valid email address."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-negative-documentation.md`) |
| `TC-STAFF-NEG-04` | Duplicate Staff Email | Email already registered to another staff member. | 1. Enter existing email in Add Staff modal.<br>2. Click Save. | Error displayed: `"A staff member with this email already exists."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-STAFF-NEG-05` | Privilege Escalation Guard | Staff user with `Front Desk` role. | 1. Attempt to dispatch POST request to assign `admin` role to self. | Request rejected with HTTP `403 Forbidden`; unauthorized audit event logged. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-STAFF-NEG-06` | Whitespace-Only Required Fields | Navigated to Add Staff modal. | 1. Enter pure spaces in Name and Email fields.<br>2. Submit form. | Client validation catches empty state and blocks submission. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-edge-documentation.md`) |

---

## 3. Edge Case Checklist (Boundaries, Concurrency & State Toggling)

**Goal:** Verify rapid role toggling, extreme input lengths, non-standard characters, and inactive trainer flows.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-STAFF-EDGE-01` | Extreme Input Lengths for Staff Profiles | Navigated to Add Staff modal. | 1. Input >255 characters in staff name and email fields.<br>2. Submit form. | System safely truncates or rejects input with clean validation without breaking UI layout. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-edge-documentation.md`) |
| `TC-STAFF-EDGE-02` | Rapid Role Toggling (RBAC Race Condition Guard) | Navigated to Staff Permissions. | 1. Rapidly toggle multiple RBAC checkboxes 10 times.<br>2. Click Save immediately. | UI captures final state accurately; backend processes payload without state corruption. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-edge-documentation.md`) |
| `TC-STAFF-EDGE-03` | Complex Character & Emoji Search in Staff Grid | Staff directory open. | 1. Search using emojis (e.g. `🏋️`) or SQL/XSS payloads (`' OR 1=1--`). | Search handles query safely, returns empty or matching state without errors. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-edge-documentation.md`) |
| `TC-STAFF-EDGE-04` | Inactive Trainer Assignment Flow (`TC-FLOW-STAFF-TRAINER-01`) | Trainer marked inactive. | 1. Attempt to assign inactive trainer to new service plan or client. | System prevents assignment; displays warning that trainer is inactive. | - [ ] Pass<br>- [ ] Fail | `Automated` (`staff-my-flow-documentation.md`) |
| `TC-STAFF-EDGE-05` | Real-Time Custom Claims Update on Active Session | Staff currently signed in. | 1. Admin revokes `reports:read` permission.<br>2. Staff navigates to `/reports`. | Real-time claims listener triggers; user is redirected away without requiring manual logout. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Staff & Roles

1. **Page Objects:** `StaffDirectoryPage.js` and `AddStaffModal.js`.
2. **Dynamic Staff Credentials:** Suffix staff names and emails with timestamps (`trainer_${Date.now()}@scorefit.test`) to prevent duplicate email conflicts.
