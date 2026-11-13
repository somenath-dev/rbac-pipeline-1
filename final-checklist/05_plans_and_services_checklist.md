# 05 — Plans & Services Manual & Automation QA Checklist

This checklist translates the ScoreFit Plans & Services business specification (`docs/business-specification/05-plans-and-services.md`) and the comprehensive End-to-End test suites from `tests/membership-plan/` and `tests/service-plan/` into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/plans`, `/plans/new`, `/session-plans`, `/session-plans/new`
- **Coverage**: Membership Plans (duration, access limits, pricing), Service/Session Plans (trainer assignment, gym access toggles), Tax/GST Rules, Plan Deactivation, and Constraint Validations.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify creation, editing, trainer linkage, and lifecycle of membership and service plans.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-POS-01` | Create Valid Membership Plan | Admin on `/plans`. | 1. Click "Add Plan".<br>2. Enter Plan Name (e.g. "Annual Gold"), Duration (365 days), and Price (₹12,000).<br>3. Save Plan. | Plan is successfully created, appears in plans grid, and becomes available for POS purchase. | - [ ] Pass<br>- [ ] Fail | `Automated` (`membership-positive-documentation.md`) |
| `TC-CAT-POS-02` | Create Service / Session Plan | Admin on `/session-plans`. | 1. Click "Add Service".<br>2. Enter Service Name (e.g. "Personal Training 12 Sessions"), Validity (60 days), Price (₹8,000).<br>3. Save Service. | Service plan is created and listed in session plans catalog. | - [ ] Pass<br>- [ ] Fail | `Automated` (`service-positive-documentation.md`) |
| `TC-CAT-POS-03` | Service Plan with "Membership Not Required" | Service plan creation modal open. | 1. Toggle "Membership required to purchase" to "Not Required".<br>2. Set "Gym access while active" to "Grant access during service".<br>3. Save plan. | Plan can be purchased by non-members and automatically grants gym entry during validity. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-CAT-POS-04` | Assign Default Trainer to Service Plan | Active trainers exist in tenant. | 1. Open Add/Edit Service Plan modal.<br>2. Select default trainer from dropdown.<br>3. Save service plan. | Trainer is successfully linked as default trainer for all purchases of this plan. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn1_positive.spec.js`) |
| `TC-CAT-POS-05` | Edit Plan Price & Duration | Existing plan. | 1. Click "Edit" on plan card.<br>2. Update price from ₹5,000 to ₹5,500.<br>3. Click "Save". | Updated price immediately reflects in POS catalog; existing subscriptions retain original rate. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-POS-06` | Plan Tax (GST) Configuration | Tenant with GST enabled. | 1. Set Plan Tax Rate to 18% GST (Tax Inclusive or Exclusive).<br>2. Save Plan. | Tax breakdown (9% CGST + 9% SGST) is computed accurately on checkout. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-POS-07` | Plan Deactivation / Archiving | Plan with no new sales allowed. | 1. Toggle plan status to "Inactive" or "Archive". | Plan is hidden from POS checkout catalog but existing active subscriptions remain valid. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify price boundaries, validity constraints, duplicate names, and missing field validations.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-NEG-01` | Zero or Negative Plan Price | Navigated to Add Plan modal. | 1. Enter `-50` or `0` in Price field.<br>2. Attempt to save. | Validation error: `"Plan price must be greater than 0."` Submission blocked. | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_negative.spec.js`) |
| `TC-CAT-NEG-02` | Zero or Negative Plan Duration / Validity | Navigated to Add Plan modal. | 1. Set Duration / Validity to `0` or `-10` days.<br>2. Attempt to save. | Validation error: `"Plan duration must be at least 1 day."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_negative.spec.js`) |
| `TC-CAT-NEG-03` | Duplicate Plan Name | Plan named "Gold Plan" exists. | 1. Attempt to create another plan named "Gold Plan".<br>2. Click Save. | Validation error: `"A plan with this name already exists."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignUp_negative.spec.js`) |
| `TC-CAT-NEG-04` | Missing Mandatory Plan / Service Name | Navigated to Add Plan modal. | 1. Leave Plan Name blank.<br>2. Fill price and duration, click Save. | Submission blocked; displays `"Plan name is required."` | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-NEG-05` | Service Plan Zero/Negative Validity | Navigated to Add Service modal. | 1. Enter `-5` in "Validity (days)".<br>2. Click Save. | Validation error: `"Validity must be at least 1 day."` | - [ ] Pass<br>- [ ] Fail | `Automated` (`SignIn_negative.spec.js`) |
| `TC-CAT-NEG-06` | Assign Deleted / Inactive Trainer to Plan | Trainer marked inactive. | 1. Attempt to select inactive trainer in service plan modal. | Inactive trainer is filtered out of dropdown or displays warning. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify extreme plan durations, decimal rounding, and rapid button clicks.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-CAT-EDGE-01` | Extreme Plan Duration Boundary | Navigated to Add Plan modal. | 1. Enter `3650` days (10 years) in duration field.<br>2. Save plan. | System validates upper boundary policy limits safely without calculation overflows. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-EDGE-02` | Decimal Price and Currency Formatting | Navigated to Add Plan modal. | 1. Enter price `999.99`.<br>2. Save and inspect POS cart display. | Price is formatted cleanly with 2 decimal places and handles GST cents accurately. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-EDGE-03` | Rapid Double-Click on "Add Plan" | Navigated to Add Plan modal. | 1. Fill valid plan details.<br>2. Rapidly double-click "Save Plan". | Form debounces submit; exactly one plan record created in database. | - [ ] Pass<br>- [ ] Fail | `Automated` |
| `TC-CAT-EDGE-04` | Plan Deactivation with Live Subscribers | Plan has 50 active member subscriptions. | 1. Admin archives plan. | Active subscribers continue unaffected; only future POS purchases are disabled. | - [ ] Pass<br>- [ ] Fail | `Automated` |

---

## 4. Playwright Automation Guidelines: Plans & Services

1. **Page Objects:** `PlansPage.js` and `ServicePlansPage.js`.
2. **Dynamic Plan Names:** Append timestamp suffixes (e.g. `Plan_${Date.now()}`) to prevent duplicate plan name validation failures in automated test runs.
