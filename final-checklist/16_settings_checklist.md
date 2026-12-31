# 16 — Settings Manual & Automation QA Checklist

This checklist translates the ScoreFit Settings business specification (`docs/business-specification/16-settings.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/workspace-settings`, `/tenant-settings`, `/devices`, `/plugins`, `/sales-access`, `/member-settings`, `/community-settings`, `/public-profile`, `/settings`, `/notification-settings`, `/terms`, `/privacy`
- **Coverage**: Settings Hub, Business Settings, GST, Logos, WhatsApp Invoice Message, Devices, Plugins, Sales and Renewal Rules, Member Pause, Join QR, Custom Member Fields, Community and Badges, Business Profile, My Profile, and Legal Pages.
- **Covered elsewhere**: `/branches`, `/billing-invoice`, `/pricing`, and the Danger Zone are in checklist 02. Password reset and Google status are in checklist 01. Details of `/notification-settings` are in checklist 17.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Pending` | No automated test exists in this repository. |

### ⚠️ Test data safety
- Settings affect the **whole workspace or branch** and every tester using it. Note the original value, restore it after each test, and do not run these cases while other suites are running.
- `Require an active membership`, the pause policy, and late fines change member status, access, and prices. Prefer a throwaway workspace.
- `Unpublish` takes the public page offline. Do not use it on a page shared with real people.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that each settings page shows the documented controls, saves changes, and applies them.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-POS-01` | Update Business Details | Live / Legacy | Signed in as `Admin`. | 1. Open `/workspace-settings` → `Business settings`.<br>2. Update `Support Email`, `Support Phone Number`, `Street Address`, and `City`.<br>3. Save and reload.<br>4. Restore the original values. | `/tenant-settings` opens. All changes persist after reload. *(The former `/settings/general` route is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-02` | Operating Hours Are Not Available | Live | Signed in as `Admin`. | 1. Check every page linked from `/workspace-settings` for business hours or shift slots. | No operating hours setting exists. *(Replaces "Configure Gym Operating Hours"; the feature is not implemented.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-03` | Enable GST Tax Invoicing | Live / Legacy | Signed in as `Admin`; valid test GSTIN; throwaway workspace. | 1. On `/tenant-settings`, enter `Tax ID / GSTIN`.<br>2. Turn on `Enable GST tax invoicing`.<br>3. Save and reload.<br>4. Create a sale and open its invoice. | Setting persists and the new invoice uses the GST details. *(There is no default SAC code field in the spec; tax calculation is covered in checklist 09.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-04` | Upload Business Logos | Live | Signed in as `Admin` on `/tenant-settings`; valid image files. | 1. Check the 4 logo slots: Square and Wide, each for Light and Dark.<br>2. Use `Change Photo` on one slot, save, and reload.<br>3. Use `Remove Photo`, save, and reload. | Each slot offers `Change Photo`, `Remove Photo`, and `Use on invoice`. The new logo persists, then is removed. *(Brand colors are not on this page; see `TC-SET-POS-25`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-05` | Settings Hub Content & Links | Live | Signed in as `Admin`. | 1. Navigate to `/workspace-settings`.<br>2. Open each link. | Lists 11 pages in 2 groups. `BUSINESS & PLANS`: `/tenant-settings`, `/billing-invoice`, `/branches`, `/devices`, `/plugins`, `/sales-access`, `/member-settings`, `/community-settings`. `PROFILES`: `/public-profile`, `/settings`, `/notification-settings`. Every page loads. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-06` | Logo Display Toggles | Live / Derived | Signed in as `Admin`; a logo is uploaded. | 1. Turn off `Show Gym Logo in App Header`, save, and check the app header.<br>2. Turn off `Show Gym Logo on Invoices`, save, and open an invoice.<br>3. Turn both on again. | Logo is hidden and shown in the matching place for each toggle. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-07` | Wide Logo Crop | Live / Derived | Wide logo is uploaded. | 1. Move the crop slider to `0`, `50`, and `100`.<br>2. Save and reload. | Slider accepts `0–100`, the preview updates, and the saved crop persists. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-08` | GST-Inclusive Prices Unlock | Live / Legacy | Signed in as `Admin` on `/tenant-settings`; valid GSTIN entered. | 1. Turn on `Enable GST tax invoicing`.<br>2. Check `Catalog prices include GST (MRP-style)`.<br>3. Leave without saving. | The option changes from disabled to enabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-09` | WhatsApp Invoice Message Builder | Live / Derived | Signed in as `Admin` on `/tenant-settings`. | 1. Change `Title`, `Footer note`, and `Closing line`.<br>2. Turn some of the 9 checkboxes off, including `GSTIN`.<br>3. Reorder the 5 sections.<br>4. Save and reload. | The live preview follows each change. Text, checkboxes, and order persist after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-10` | Custom Integrations Section | Live | Signed in as `Admin` on `/tenant-settings`. | 1. Click the `Lead capture form` link.<br>2. Return and check the bulk messaging section. | The link opens the lead capture form setup; record the page it opens, because the spec does not name it. `Bulk Messaging APIs (Coming Soon)` is a placeholder that mentions MSG91, Twilio, and Wati. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-11` | Plan & Billing Link | Live | Signed in as `Admin` on `/tenant-settings`. | 1. Click the plan and billing link. | Opens `/billing-invoice`. *(Billing tests are in checklist 02.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-12` | Devices Page Content | Live | Signed in as `Admin` on `Main Branch`. | 1. Navigate to `/devices`.<br>2. Open the `Connected` and `Discover` tabs. | Shows `Branch ID: main`. `Discover` lists `ZKTeco`, `eSSL`, and `Hikvision`. `Turnstile Controller` and `Smart Scale` are marked as coming soon. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-13` | Add a Biometric Device | Live / Derived | Signed in as `Admin`; test device serial number. | 1. On `/devices`, open `Add a device`.<br>2. Check the form fields.<br>3. Enter valid details and submit.<br>4. Open `Connected`. | Form has `Device name`, `Records as` (`Check-in`, `Check-out`, `Check-in-out`), `Device maker`, `Model`, and `Serial number`. The new device is listed under `Connected`. *(Punch processing is covered in checklists 10 and 18.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-14` | Plugins Catalog | Live | Signed in as `Admin`. | 1. Navigate to `/plugins`.<br>2. Open `Yours`, then `Discover`. | `Yours` is empty. `Discover` lists `Razorpay`, `WhatsApp Business`, `Google Calendar`, `Webhooks & REST API`, and `Score.fit MCP Server`, all marked `Coming soon`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-15` | Require an Active Membership | Live / Legacy | Throwaway workspace; one member with only a session plan whose access policy is **not** `during_service`. | 1. On `/sales-access`, turn on `Require an active membership` and save.<br>2. Trigger a status update for the member and check the status.<br>3. Turn the setting off and repeat. | Member is `inactive` while the setting is on and `active` while it is off. The setting persists after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-16` | Fingerprint Access Grace Period | Live / Derived | Signed in as `Admin`. | 1. On `/sales-access`, set `Fingerprint access after expiry` → `Grace period` to `3` days.<br>2. Save and reload.<br>3. Restore the original value. | Value persists after reload. *(Door access after expiry is covered in checklist 10.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-17` | Default Payment Method | Live / Derived | Signed in as `Admin`. | 1. On `/sales-access`, check the options.<br>2. Select `Cash`, save, and start a new sale.<br>3. Repeat with `Ask every time`.<br>4. Restore the original value. | Options are `Ask every time`, `UPI`, `Cash`, and `Card`. A new sale starts with the chosen method, or with none for `Ask every time`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-18` | Renewal Start Date Rule | Live / Derived | Throwaway member with an expired membership. | 1. On `/sales-access`, select `The day after the old plan ended`, save, and start a renewal.<br>2. Leave the renewal without completing it.<br>3. Repeat with `On the day they renew`. | The suggested start date follows the selected rule each time. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-19` | Late Renewal Fine Settings | Live / Derived | Signed in as `Admin`. | 1. On `/sales-access`, turn on `Charge a fine for late renewal`.<br>2. Set `Grace period` to `5` days and `Fine per late day` to `₹20 / day`.<br>3. Save and reload. | Values persist after reload. *(The fine amount during a renewal is covered in checklist 06.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-20` | Renewal Suggestion Toggle | Live / Derived | Signed in as `Admin`; member due for renewal. | 1. On `/sales-access`, turn off `Suggest what to renew` and save.<br>2. Start a renewal.<br>3. Turn it on and repeat. | A suggestion is shown only while the setting is on. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-21` | Member Pause Policy | Live / Derived | Signed in as `Admin`; member with an active membership. | 1. On `/member-settings`, check the `Member Pause` controls.<br>2. Set maximum days to `30`, save, and reload.<br>3. Open the pause dialog for the member.<br>4. Restore the original value (`90` observed). | Controls cover enable, maximum days, minimum days, require reason, allow partial pause, and auto-select access items. The pause dialog uses the new maximum. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-22` | Join QR and Link | Live | Signed in as `Admin` on `Main Branch`. | 1. On `/member-settings`, find `Member Access`.<br>2. Open the link and scan the QR code. | Both lead to `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`. *(Replaces the old `fitzo://join` link.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-23` | Custom Member Fields | Live / Derived | Signed in as `Admin`. | 1. On `/member-settings` → `Member details`, add one field of each type and save.<br>2. Open the add member form.<br>3. Remove the test fields. | Types are `Short text`, `Paragraph`, `Single choice`, `Multiple choice`, and `Date`. The new fields appear on the member form. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-24` | Community Settings and Badges | Live / Derived | Signed in as `Admin`. | 1. On `/community-settings`, check the toggles.<br>2. Turn on `Give staff access` and add a staff member to `Staff with access`.<br>3. Click `Create badge`, enter `Title` and `Description`, choose a color, pattern, and icon, and save.<br>4. Edit the badge, then delete it. | Toggles are `Enable community`, `Give staff access`, and `Members can post (fitness and diet scan cards)`. The badge dialog offers 8 colors, 5 patterns, and 16 icons. The badge is created, updated, and removed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-25` | Edit Business Profile | Live / Derived | Signed in as `Admin`. | 1. On `/public-profile`, change `Cover photo`, `Accent color`, `Secondary color`, and the Instagram and Facebook URLs.<br>2. Turn the membership plans, session plans, and public form toggles off and on.<br>3. Save and reload. | All changes persist and apply to the current branch only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-26` | Unpublish and Publish Again | Live / Derived | Throwaway branch with a published profile; its public address is known. | 1. On `/public-profile`, click `Unpublish` and check the public page.<br>2. Click `Publish again` and check the page again. | The public page is unavailable after unpublishing and returns after publishing. The button changes with the state. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-27` | Edit My Profile | Live / Legacy | Signed in. | 1. On `/settings` → `Profile`, change name, phone, job title, and bio.<br>2. In `Emergency Contact`, enter name, relationship, and phone.<br>3. Save and reload.<br>4. Restore the original values. | The header is `Account settings`. All changes persist after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-28` | Browser Push Switch | Live / Legacy | Signed in; browser notifications allowed. | 1. On `/settings` → `Notification Preferences`, turn the push switch on.<br>2. Reload.<br>3. Turn it off and reload. | The browser asks for permission if needed. The switch keeps its state after each reload. *(Delivery is covered in checklist 17.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-POS-29` | Terms and Privacy Pages | Live | Signed out. | 1. Open `/terms`, then `/privacy`.<br>2. Use the back button on each. | Each page loads and shows 5 clauses. The back button leaves the page. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Verify validation, access control, and unavailable features.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-NEG-01` | Invalid GSTIN Format | Legacy | Signed in as `Admin` on `/tenant-settings`; `Enable GST tax invoicing` is on. | 1. Enter a 10-character PAN, a 14-character value, and 15 characters in the wrong format.<br>2. Attempt to save each. | Save is blocked each time with a GSTIN validation message. *(A blank GSTIN is covered in `TC-TENANT-NEG-06`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-02` | No Timezone or Currency Settings | Live | Signed in as `Admin`. | 1. Check every page linked from `/workspace-settings` for timezone and currency options. | Neither exists. Amounts are always in `INR`. *(Replaces "Close Time Earlier than Open Time"; operating hours do not exist.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-03` | Staff Without Permission Cannot Edit Business Settings | Legacy | Signed in as `Trainer`, then `Receptionist`. | 1. Open `/tenant-settings`, `/sales-access`, and `/member-settings` directly.<br>2. If a page opens, attempt to change and save a value. | No change can be saved: the page is blocked, saving is disabled, or the save is rejected. *(The former target `/settings/tax` returns 404 for everyone.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-04` | Old Settings URLs | Live | Signed in as `Admin`. | 1. Open `/settings/workspace`, `/settings/payment-gateways`, `/settings/tax`, and `/settings/notifications` directly. | No settings are shown. **Known defect:** each shows the raw developer error page (`💿 Hey developer 👋`) instead of a branded 404 page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-05` | Blank Business Name | Live | Signed in as `Admin` on `/tenant-settings`. | 1. Clear `Business Name *`.<br>2. Attempt to save.<br>3. Reload. | Save is blocked, the field is indicated as required, and the original name remains. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-06` | Email Cannot Be Changed | Live / Legacy | Signed in. | 1. On `/settings` → `Profile`, attempt to edit the email. | Email is read-only. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-07` | Plugins Cannot Be Installed | Live | Signed in as `Admin` on `/plugins` → `Discover`. | 1. Check `Install` and `SETTINGS` for all 5 plugins. | Both controls are disabled for every plugin. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-08` | GST-Inclusive Prices While GST Is Off | Live | Signed in as `Admin` on `/tenant-settings`; `Enable GST tax invoicing` is off. | 1. Attempt to turn on `Catalog prices include GST (MRP-style)`. | The control is disabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-09` | Fingerprint Grace Period Out of Range | Live / Derived | Signed in as `Admin` on `/sales-access`. | 1. Attempt to set `Fingerprint access after expiry` → `Grace period` to `-1` and `31`.<br>2. Attempt to save. | Values outside `0–30` cannot be saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-10` | Minimum Pause Longer Than Maximum | Derived | Signed in as `Admin` on `/member-settings`. | 1. Set minimum days to `20` and maximum days to `10`.<br>2. Attempt to save. | Save is blocked with a message, or the values are corrected. An impossible range is never saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-11` | Invalid Fine or Grace Value | Derived | Signed in as `Admin` on `/sales-access`; late fine is on. | 1. Enter a negative value, letters, and a blank value in `Fine per late day` and the renewal `Grace period`.<br>2. Attempt to save. | Invalid values are not saved and existing values remain. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-12` | Missing Device Details | Derived | Signed in as `Admin`; `Add a device` form is open. | 1. Leave `Device name` blank and submit.<br>2. Repeat with `Serial number` blank. | Device is not added and the missing field is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-13` | Badge Without a Title | Derived | `Create badge` dialog is open. | 1. Leave `Title` blank and attempt to save. | Badge is not created and the missing title is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-14` | Invalid Social Links | Derived | Signed in as `Admin` on `/public-profile`. | 1. Enter `not a url` and `javascript:alert(1)` as the Instagram URL.<br>2. Attempt to save. | Invalid or unsafe links are rejected. No script runs from the public page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-15` | No In-App Password Change | Live | Signed in on `/settings`. | 1. Check `Account & Security` for a new password field. | No password field exists. `Send Reset Email` is the only option. *(Tested in `TC-AUTH-POS-18`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-NEG-16` | Staff Access to Own Account Settings | Legacy | Signed in as `Receptionist`, then `Trainer`. | 1. Open `/settings` directly.<br>2. If it opens, edit the bio and save. | Per the spec, any signed-in user can edit their own profile. The repository's permissions data says this route is blocked for both roles. Record actual behavior (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify limits, simultaneous edits, branch scope, and known UI defects.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SET-EDGE-01` | Oversized or Invalid Logo File | Derived | Signed in as `Admin` on `/tenant-settings`. | 1. Attempt to upload a very large image (about 25 MB).<br>2. Attempt to upload a non-image file renamed to `.png`. | File is rejected or handled with a clear message, and the existing logo remains. *(Size and format limits are not documented; see Open Question 4.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-02` | Two Admins Edit Different Settings | Derived | 2 `Admin` sessions on `/tenant-settings`, both loaded before any change. | 1. In session 1, change `City` and save.<br>2. In session 2, change `Short Description` and save without reloading.<br>3. Reload both. | Both changes are kept. If the first change is lost, log it as a defect. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-03` | Invoice Message Length Limits | Live | Signed in as `Admin` on `/tenant-settings`. | 1. Enter 20, then 21 characters in `Title`.<br>2. Enter 40, then 41 characters in `Closing line`.<br>3. Enter 60, then 61 characters and a 4th line in `Footer note`. | `Title` stops at 20, `Closing line` at 40, and `Footer note` at 3 lines / 60 characters. Counters match the text length. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-04` | Fingerprint Grace Period Boundaries | Live | Signed in as `Admin` on `/sales-access`. | 1. Set the fingerprint `Grace period` to `0`, save, and reload.<br>2. Repeat with `30`.<br>3. Restore the original value. | Both values are accepted and persist. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-05` | Slider Accessibility Values | Live | Signed in as `Admin`; browser developer tools or a screen reader. | 1. Inspect `Fine per late day` on `/sales-access`.<br>2. Inspect minimum pause days on `/member-settings`. | The announced maximum should be a real limit. **Known defect:** both report `valuemax="0"`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-06` | Community Staff Access Limit | Live | Workspace with more than 50 staff. | 1. On `/community-settings`, add 50 staff to `Staff with access`.<br>2. Attempt to add one more. | 50 staff are accepted and the 51st is not. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-07` | Old Product Name | Live | Signed in as `Admin`. | 1. Search `/tenant-settings`, `/settings`, and `/terms` for `Fitzo`. | The old name should not appear. **Known defect:** `Fitzo CRM` appears on `/tenant-settings` (×2) and `/settings`, and `Fitzo Business` on `/terms` (×2). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-08` | Empty Privacy Section | Live | Signed in on `/settings`. | 1. Find `Privacy & Analytics`. | **Known limitation:** the section has a heading but no controls. *(The Danger Zone is covered in `TC-TENANT-EDGE-11`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-09` | Unlabelled Buttons | Live | Browser developer tools or a screen reader. | 1. On `/settings`, check the icon button beside `Send Reset Email`.<br>2. Check the back button on `/terms` and `/privacy`. | Every button should have an accessible name. **Known defect:** none of these has one. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-10` | No Link to the Public Page | Live | Signed in as `Admin`; profile is published. | 1. On `/public-profile`, look for a preview or share link. | **Known limitation:** no link or preview is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-11` | Device Vendor Wording | Live | Signed in as `Admin` on `/devices`. | 1. Open the option to add an `eSSL` device. | Should read "Add an eSSL device". **Known defect:** shows `Add a eSSL device`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-12` | Account Page Name Mismatch | Live | Signed in. | 1. On `/notification-settings`, find the reference to the account page.<br>2. Open `/settings` and compare the header. | Both should use one name. **Known defect:** `My profile` on the first page, `Account settings` on the second. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-13` | Join Link in Another Branch | Derived | Signed in as `Admin`; at least 2 branches. | 1. Note the join link on `/member-settings` for `Main Branch`.<br>2. Switch branch and check it again. | `tenantId` stays the same and `branchId` changes to the selected branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-14` | Devices Are Branch-Specific | Live / Derived | Signed in as `Admin`; one branch has a device. | 1. Open `/devices` in that branch.<br>2. Switch to another branch and open `/devices`. | `Branch ID` changes and the first branch's device is not listed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-15` | Theme Is Saved Per Browser | Legacy | Same account in 2 browsers. | 1. In browser 1, set `Appearance` to `Dark`.<br>2. Reload both browsers. | Browser 1 stays dark. Browser 2 is unchanged because the theme is stored locally. *(Theme options are tested in `TC-AUTH-POS-20`.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-16` | Script Text in Business Settings | Derived | Throwaway workspace. | 1. Enter `<script>alert(1)</script>` in `Short Description` and `Footer note`.<br>2. Save, then check the message preview and public page. | Script never runs. Any accepted value is shown as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-17` | Turn GST Off Again | Derived | Throwaway workspace; GST invoicing and GST-inclusive prices are both on. | 1. Turn off `Enable GST tax invoicing`, save, and reload.<br>2. Open an invoice created while GST was on. | `Catalog prices include GST (MRP-style)` is disabled again. The older invoice is unchanged. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-18` | Leave With Unsaved Changes | Derived | Signed in as `Admin` on `/tenant-settings`. | 1. Change `Short Description` without saving.<br>2. Go to another page, then return. | The unsaved value is not stored. Record whether a warning is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-SET-EDGE-19` | Outdated Public Form Warning | Live | Signed in as `Admin`; branch profile whose public form is out of date. | 1. Navigate to `/public-profile`. | A warning banner about the outdated form is shown. *(The condition that triggers it is not documented; see Open Question 5.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw 404 pages | 4 old `/settings/*` URLs show the developer error page. | `TC-SET-NEG-04` | - [ ] |
| Wrong slider maximum | `Fine per late day` and minimum pause days report `valuemax="0"`. | `TC-SET-EDGE-05` | - [ ] |
| Old branding | `Fitzo` text remains on `/tenant-settings`, `/settings`, and `/terms`. | `TC-SET-EDGE-07` | - [ ] |
| Empty privacy section | `Privacy & Analytics` has no controls. | `TC-SET-EDGE-08` | - [ ] |
| Unlabelled buttons | Icon button on `/settings`; back buttons on `/terms` and `/privacy`. | `TC-SET-EDGE-09` | - [ ] |
| No public page link | `/public-profile` shows no preview or share link. | `TC-SET-EDGE-10` | - [ ] |
| Typo | `Add a eSSL device`. | `TC-SET-EDGE-11` | - [ ] |
| Name mismatch | `My profile` and `Account settings` refer to the same page. | `TC-SET-EDGE-12` | - [ ] |
| Plugins not available | All 5 plugins, including `Razorpay`, are `Coming soon`. | `TC-SET-NEG-07` | - [ ] |
| Bulk messaging not available | Placeholder only on `/tenant-settings`. | `TC-SET-POS-10` | - [ ] |
| Missing settings | No operating hours, timezone, or currency options. | `TC-SET-POS-02`, `TC-SET-NEG-02` | - [ ] |
| Legal pages are stubs | `/terms` and `/privacy` have 5 short clauses each. | `TC-SET-POS-29` | - [ ] |

Branch and billing defects are listed in checklist 02.

### Open Questions for the Product Team
1. **Edit permission:** Which permission controls business settings? The Settings spec says `tenants:update`; the Tenant Management spec says `tenants:write`. (`TC-SET-NEG-03`)
2. **Staff account page:** Should `Receptionist` and `Trainer` open `/settings`? The spec allows any signed-in user to edit their own profile, but `tests/data/permissions-matrix.js` lists the route as forbidden for both. (`TC-SET-NEG-16`)
3. **Branding count:** The Settings spec counts `Fitzo CRM` 4 times on `/settings`; the Authentication spec counts 2. Which is correct? (`TC-SET-EDGE-07`)
4. **Logo files:** What are the allowed file types and maximum size? (`TC-SET-EDGE-01`)
5. **Outdated form banner:** What triggers it, and what is its exact wording? (`TC-SET-EDGE-19`)
6. **Limits:** What are the allowed ranges for pause days, the renewal grace period, and the late fine? Only the observed values are documented. (`TC-SET-NEG-10`, `NEG-11`)
7. **Validation messages:** What is the approved wording for an invalid GSTIN and a blank business name? (`TC-SET-NEG-01`, `NEG-05`)
8. **Scope of settings:** Which settings pages apply to the whole workspace and which to one branch? The spec is clear only for devices, the business profile, and the join link. (`TC-SET-EDGE-13`, `EDGE-14`)

---

## 5. Playwright Automation Guidelines: Settings

### Current state
- There are no settings specs or settings page objects in this repository. Every case is `Pending`.
- `tests/data/permissions-matrix.js` lists `/settings` as forbidden for `Receptionist` and `Trainer`, but no test opens the route. This is data, not coverage.
- `pages/BranchPage.js` can switch branches for the branch-specific cases.

### Guidelines
1. **Page Objects:** Add one per page, e.g. `WorkspaceSettingsPage.js`, `BusinessSettingsPage.js`, `SalesAccessPage.js`, and `MemberSettingsPage.js`. Extend `BasePage.js`.
2. **Restore settings:** Read the original value first and restore it in `afterEach`, so it is restored even when the test fails.
3. **Run in sequence:** Keep `workers: 1`. Changes to sales or pause settings can break sales and member specs that run at the same time.
4. **Assert after reload:** A success message alone does not prove that a setting was saved.
5. **Disabled controls:** For `NEG-07` and `NEG-08`, assert `toBeDisabled()`. Do not try to click them.
6. **Known defects:** Mark their tests with `test.fail()` and a reason, so they alert the team when the defect is fixed.
7. **Push permission:** For `POS-28`, grant `notifications` through the browser context. Test real delivery manually.
8. **Sessions:** Use `authenticateSession()` from `tests/support/auth-helper.js`, and `ensureBranch()` before branch-specific checks.

### Suggested automation order
1. `TC-SET-POS-05`, `POS-12`, `POS-14`, `POS-22`, `NEG-04`, `NEG-06`, `NEG-07`, `NEG-08` — read-only checks
2. `TC-SET-NEG-05`, `EDGE-03`, `NEG-09` — validation; nothing is saved
3. `TC-SET-POS-01`, `POS-16`, `POS-17`, `POS-19`, `POS-27` — save, reload, and restore
4. `TC-SET-NEG-03`, `NEG-16` — role access, once Open Questions 1 and 2 are answered

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> No settings spec exists yet, so there is no command that runs this module. When one is added, run it with `--project=all-branches`.
