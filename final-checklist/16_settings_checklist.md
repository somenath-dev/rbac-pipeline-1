# 16 — Settings Manual & Automation QA Checklist

This checklist translates the ScoreFit Workspace Configuration & Settings specification (`docs/business-specification/16-settings.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/settings`, `/settings/general`, `/settings/tax`, `/settings/branding`
- **Coverage**: Business Profile, Operating Hours, Tax Invoicing Settings, Brand Customization (Logo, Accent Colors), Payment Gateway Configurations, and Security Audit Logs.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify gym profile updates, operating hours configuration, tax settings, and branding changes.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-POS-01` | Update Business General Details | Owner/Admin on `/settings/general`. | 1. Update Gym Name, Phone, Email, and Address.<br>2. Save Changes. | Settings update successfully; updated name reflects in header and invoice templates. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-02` | Configure Gym Operating Hours & Shift Slots | Navigated to Operating Hours. | 1. Set Monday-Saturday: 6:00 AM - 10:00 PM; Sunday: 7:00 AM - 1:00 PM.<br>2. Save. | Operating hours persist; attendance check-in module enforces these bounds. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-03` | Enable Tax Invoicing & Set Default GST Slabs | Navigated to Tax Settings. | 1. Toggle "Enable GST".<br>2. Enter valid GSTIN, Legal Name, and Default SAC code.<br>3. Save. | Tax settings apply globally across POS checkout and invoice generation. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-04` | Brand Customization (Logo & Primary Color) | Navigated to Branding. | 1. Upload new gym logo (PNG < 1MB).<br>2. Select Brand Primary Color `#E63946`.<br>3. Save. | Logo updates in sidebar and header; UI accent theme dynamically updates. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent malformed GSTIN numbers, invalid operational time ranges, and non-admin access.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-NEG-01` | Invalid GSTIN Format Validation | Navigated to Tax Settings. | 1. Enter 10-digit PAN or invalid 14-character string.<br>2. Attempt to save. | Zod validation blocks save: `"GSTIN must be exactly 15 characters."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-02` | Operating Hours Close Time Earlier than Open Time | Navigated to Operating Hours. | 1. Set Open: 8:00 PM, Close: 6:00 AM without overnight shift toggle.<br>2. Click Save. | Form validation warns: `"Closing time must be after opening time."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-03` | Non-Admin Access to Financial Settings | Staff with Trainer role. | 1. Attempt to navigate to `/settings/tax`. | Route is guarded; user redirected to general dashboard. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify oversized logo uploads, color contrast compliance, and real-time settings synchronization.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-EDGE-01` | Oversized / Corrupted Logo Upload | Navigated to Branding. | 1. Attempt to upload a 25MB file or `.exe` disguised as `.png`. | Client validation rejects file: `"File size exceeds 2MB limit or format is unsupported."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-02` | Concurrent Settings Update by Two Admins | Two admins edit settings simultaneously. | 1. Admin 1 updates gym address.<br>2. Admin 2 updates operating hours. | Firestore optimistic locking or field-level merges apply both updates cleanly. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Settings

1. **Page Objects:** `SettingsGeneralPage.js` and `TaxSettingsPage.js`.
