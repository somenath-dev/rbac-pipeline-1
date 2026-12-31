# 18 — Integrations Manual & Automation QA Checklist

This checklist translates the ScoreFit Integrations business specification (`docs/business-specification/18-integrations.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/devices`, `/sales-access`, `/plugins`, `/ai-assistant`, `/member-settings`, `/lead-settings`, `/calendar/public-events`, `/billing-invoice`, `/tenant-settings`, `/notification-settings`
- **Public site**: `https://scorefit-website-dev.web.app` (join page, lead forms, public events)
- **Coverage**: Biometric devices, expiry grace period, plugin marketplace, Score.fit AI, join QR, lead embed and links, public event pages, SaaS billing links, and WhatsApp links.
- **Not built yet**: Gym-to-member online payments, WhatsApp Business API, webhooks and REST API, and bulk messaging are all `Coming soon`. Test that they are clearly unavailable, not that they work.
- **Covered elsewhere**: Lead form builder (checklist 04), POS payments (07 and 08), attendance records (10), settings forms (16), notification preferences (17), event management (20).

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Live / Legacy` | Part was seen live and part comes from code references. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing test performs and asserts the scenario. The file is named. |
| | `Partial` | An existing test covers only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

> **Test data safety:** Cases marked **[Care]** create real records, use the shared weekly AI quota, or could contact a real person. Use throwaway data and your own phone number.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify that live integrations work and that planned ones are shown correctly.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-POS-01` | Razorpay Plugin Listing | Live | Signed in as `Admin`. | 1. Navigate to `/plugins` → `Discover`.<br>2. Find `Razorpay`. | Listed as `Coming soon` with `Install` and `SETTINGS` disabled. No API key form is offered. *(The former "connect gateway" flow does not exist yet.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-02` | Add a Biometric Device | Live | Signed in as `Admin`; a throwaway device entry is agreed with the team. **[Care]** | 1. Navigate to `/devices`.<br>2. Click `Add a device`.<br>3. Fill `Device name`, `Records as`, `Device maker`, `Model`, and `Serial number`.<br>4. Submit. | Device is saved for the current branch and appears under `Connected`. *(The form has no IP address field. The tab it appears under is assumed; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-03` | WhatsApp Outreach Link | Live | Test lead or member with your own phone number. **[Care]** | 1. Click the WhatsApp action for that person.<br>2. Check the opened link, but do not send. | A `wa.me` link opens for the correct number. The CRM does not send the message itself. *(The former Business API setup does not exist.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-04` | Devices Page Layout | Live | Signed in as `Admin` in `Main Branch`. | 1. Navigate to `/devices`.<br>2. Switch between `Connected` and `Discover`. | Both tabs open and the page shows `Branch ID: main`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-05` | Supported Device Makers | Live | On `/devices`. | 1. Open `Discover`.<br>2. Open `Add a device` and check `Device maker`. | `ZKTeco`, `eSSL`, and `Hikvision` are available. `Turnstile Controller` and `Smart Scale` are shown as coming soon. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-06` | `Records as` Options | Live | `Add a device` form is open. | 1. Open `Records as`. | Exactly 3 options: `Check-in`, `Check-out`, `Check-in-out`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-07` | Set Fingerprint Grace Period | Live | Signed in as `Admin`. Note the original value first. **[Care]** | 1. Navigate to `/sales-access` → `Fingerprint access after expiry`.<br>2. Set `Grace period` to `5` and save.<br>3. Reload.<br>4. Restore the original value. | The new value is kept after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-08` | Plugin Marketplace Content | Live | Signed in as `Admin`. | 1. Navigate to `/plugins`.<br>2. Check `Yours`, then `Discover`. | `Yours` is empty. `Discover` lists 5 plugins, all `Coming soon`: `Razorpay` (`3,120`), `WhatsApp Business` (`2,740`), `Google Calendar` (`905`), `Webhooks & REST API` (`760`), `Score.fit MCP Server` (`310`). The counts are placeholders. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-09` | Score.fit AI Page Layout | Live | Signed in as `Admin`. | 1. Navigate to `/ai-assistant`. | Shows `New chat`, `Search chats`, the `WEEKLY AI USAGE` meter, the composer (`Ask Score.fit AI anything…`) with `Attach`, `Ask by voice`, and `Send`, a disclaimer, and 5 starter prompts. Past chats appear under `PREVIOUS 30 DAYS` when they exist. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-10` | Ask a Question | Live | On `/ai-assistant`. **[Care]** uses AI quota. | 1. Type a simple question about the gym.<br>2. Click `Send`. | The question and a reply appear in the chat. Check facts in the reply against the CRM. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-11` | Starter Prompt | Live | On `/ai-assistant` in a new chat. **[Care]** uses AI quota. | 1. Click one of the 5 starter prompts. | The prompt is used in the chat without retyping. Record whether it is sent at once or only fills the composer. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-12` | Chat History and Search | Live / Derived | At least one past chat exists. | 1. Reload `/ai-assistant`.<br>2. Open a past chat from the list.<br>3. Use `Search chats` with a word from it.<br>4. Click `New chat`. | The past chat opens with its messages, search finds it, and `New chat` starts an empty chat. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-13` | Weekly AI Usage Meter | Live | On `/ai-assistant`. | 1. Read `WEEKLY AI USAGE`.<br>2. Click `Get more`. | Meter shows the plan name, percent used, and reset time (audit example: `Growth`, `0% used`, `Resets in 6 days`). `Get more` responds. Its destination is not defined in the spec. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-14` | Attach and Voice Input | Live / Derived | On `/ai-assistant`; a harmless test file and a microphone. | 1. Click `Attach` and choose the file.<br>2. Click `Ask by voice` and allow the microphone. | The file is attached and voice input starts. Neither control breaks the composer. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-15` | AI on the Dashboard | Live | Signed in as `Admin`. | 1. Open the Dashboard.<br>2. Click `Ask Score.fit AI`. | The AI entry point opens and is ready for a question. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-16` | AI on Member `Insights` | Live | Test member with some history. **[Care]** uses AI quota. | 1. Open the member's `Insights` tab.<br>2. Check the churn score and risk factors.<br>3. Click `Rewrite` on the WhatsApp draft, but do not send it. | Score and risk factors are shown, and the draft text is rewritten. Full tab checks are in checklist 03. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-17` | `AI insights` Notification Category | Live | Signed in as `Admin`. | 1. Navigate to `/notification-settings`. | An `AI insights` category is listed. Preference behavior is covered in checklist 17. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-18` | Member Join QR | Live | Signed in as `Admin` in `Main Branch`. | 1. Navigate to `/member-settings` → `Member Access`.<br>2. Scan the QR with a phone.<br>3. Compare it with the link shown. | QR and link both open `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`, with plan browsing and an enquiry form. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-19` | Submit the Join Enquiry Form | Live / Derived | Join page is open; throwaway name and your own phone number. **[Care]** creates a record. | 1. Fill in the enquiry form and submit once.<br>2. Look for the enquiry in the CRM. | Submission is accepted once and the enquiry reaches the correct branch. Follow-up steps are in checklist 04. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-20` | Direct Lead Form Link | Live | A published website form. **[Care]** creates a lead. | 1. Copy the direct link from `/lead-settings`.<br>2. Open it in a private window.<br>3. Submit throwaway details. | Link starts with `https://scorefit-website-dev.web.app/f/`, the form loads without sign-in, and the lead appears in `/leads`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-21` | Website Embed Script | Live / Derived | A published website form and a local test HTML page. | 1. Copy the embed code from `/lead-settings`.<br>2. Paste it in the test page and open it. | Embed code uses `lead-form-v1.js` and the form displays in the test page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-22` | Public Event Page | Live | A published event. | 1. On `/calendar/public-events`, open the event's public link in a private window. | Page loads without sign-in at `https://scorefit-website-dev.web.app/events/...` and shows the correct event. Event management is in checklist 20. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-23` | SaaS Invoice Link | Live | Signed in as `Admin`; a **paid** invoice exists. | 1. Navigate to `/billing-invoice`.<br>2. Open a paid invoice link. **Do not make a payment.** | Opens a Razorpay page at `https://rzp.io/rzp/...` for the gym's own ScoreFit subscription. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-24` | WhatsApp Invoice Message Builder | Live | Signed in as `Admin`. | 1. Navigate to `/tenant-settings` → invoice message.<br>2. Change one option without saving. | The message preview updates. Field limits and saving are covered in checklist 16. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-25` | Fingerprint Punch Reaches Attendance | Legacy | Real ZKTeco device connected to a test branch; test member enrolled on it. | 1. Scan the member's fingerprint.<br>2. Open `/attendance`. | A biometric check-in is added for the correct member and branch, and the member's last visit is updated. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Unavailable Features)

**Goal:** Verify that unavailable integrations cannot be used and that bad input is handled safely.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-NEG-01` | No Payment Gateway Setup Available | Live | Signed in as `Admin`. | 1. Open `/plugins/razorpay-payments`.<br>2. Open `/settings/payment-gateways`. | The plugin page shows `Coming soon` with no place to enter keys. The old settings route shows a raw 404 page. *(There are no API keys to validate, so the former "invalid secret" test does not apply.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-02` | Webhooks & REST API Not Available | Live | Signed in as `Admin`. | 1. On `/plugins` → `Discover`, find `Webhooks & REST API`. | Shown as `Coming soon` with both controls disabled. No endpoint, secret, or API key is shown. *(The former signature test does not apply until this feature ships.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-03` | Plugin Controls Stay Disabled | Live | On `/plugins` → `Discover`. | 1. Check `Install` and `SETTINGS` on all 5 plugins.<br>2. Try to reach them with the keyboard. | All are disabled. Nothing is installed and `Yours` stays empty. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-04` | Add Device with Empty Fields | Derived | `Add a device` form is open. | 1. Leave all fields blank and submit.<br>2. Fill all except `Serial number` and submit. | Submission is blocked and the missing fields are indicated. No device is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-05` | Grace Period Out of Range | Live | On `/sales-access`. | 1. Try to set `Grace period` to `-1`, then `31`. | Neither value can be saved. The allowed range is `0–30` days. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-06` | Old Check-In Links | Live | None. | 1. Open `/p/demogym/checkin`.<br>2. Open `/p/demogym/main/checkin`. | **Known defect:** both return `404 Not Found`. No QR or link in the CRM should point to them. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-07` | Join Link with Invalid Gym or Branch | Legacy | None. | 1. Open the join link with `tenantId=doesnotexist`.<br>2. Open it with the correct gym and `branchId=doesnotexist`. | An invalid-link state is shown and no enquiry can be submitted. Backend codes are `TENANT_INVALID` and `BRANCH_INVALID`; the on-screen wording is undefined. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-08` | Unknown Fingerprint User | Legacy | Real device with a user who is not linked to any member or staff. | 1. Scan that user's fingerprint.<br>2. Open `/attendance`. | The punch is skipped. No attendance row is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-09` | Empty AI Message | Derived | On `/ai-assistant`. | 1. Leave the composer empty and try to send.<br>2. Enter only spaces and try again. | Nothing is sent and usage does not change. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-10` | Coming Soon Hardware | Live / Derived | On `/devices` → `Discover`. | 1. Try to add `Turnstile Controller`.<br>2. Try to add `Smart Scale`. | Neither can be set up. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-11` | No Online Payment for Members | Live | Test member; do not complete the sale. | 1. Open the `New Sale` dialog and check the payment methods. | No Razorpay or online gateway option is offered. `rzp.io` links are only for the gym's own subscription. See checklists 07 and 08. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-12` | Bulk Messaging Not Available | Live | Signed in as `Admin`. | 1. Navigate to `/tenant-settings`.<br>2. Find `Bulk Messaging APIs (Coming Soon)`. | Placeholder names MSG91, Twilio, and Wati. No provider can be connected and no message can be sent. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-13` | Signed-Out Access | Derived | Signed out. | 1. Open `/devices`, `/plugins`, `/sales-access`, and `/ai-assistant` directly. | Each redirects to sign-in and shows no gym data. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-14` | Staff Role Access | Derived | `Manager`, `Receptionist`, and `Trainer` accounts. | 1. As each role, open `/devices`, `/plugins`, `/sales-access`, and `/ai-assistant` directly.<br>2. Record which pages open and which can be edited. | Access matches the approved rules. The spec does not define them; see Open Question 2. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-15` | Microphone Permission Denied | Derived | On `/ai-assistant`; microphone blocked in the browser. | 1. Click `Ask by voice`. | The user is told voice input is unavailable, and typing still works. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Branches & Known Quirks)

**Goal:** Verify limits, branch separation, and behavior around known issues.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-EDGE-01` | Webhook Plugin State After Reload | Live / Derived | On `/plugins`. | 1. Check `Webhooks & REST API`.<br>2. Reload, then sign out and in again. | It is still `Coming soon` and `Yours` is still empty. *(Replay protection cannot be tested because no webhook feature exists.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-02` | Device Goes Offline | Legacy | Real connected device on a test branch. | 1. Note the device's state on `/devices`.<br>2. Disconnect its network.<br>3. Check again later, then reconnect. | Record what is shown. The backend stores a last handshake time, but the spec defines no online or offline label and no timeout. No other device is affected. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-03` | Grace Period Limits | Live | On `/sales-access`. Note the original value first. **[Care]** | 1. Save `0` and reload.<br>2. Save `30` and reload.<br>3. Restore the original value. | Both values are accepted and kept. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-04` | Grace Period Effect at the Device | Live / Derived | Real device; test members expired inside and outside the grace period. **[Care]** | 1. Set a grace period of `3` days in a test branch.<br>2. Scan a member who expired 2 days ago.<br>3. Scan a member who expired 10 days ago. | The first member is allowed and the second is refused. Only the setting was seen live, not its effect. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-05` | Devices Are Separate per Branch | Live / Derived | Two branches; a device in one of them. | 1. Open `/devices` in the first branch.<br>2. Switch branch. | `Branch ID` changes and the first branch's device is not listed in the other. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-06` | Duplicate Serial Number | Derived | A test device exists. **[Care]** | 1. Add a second device with the same `Serial number`. | The duplicate is refused or clearly handled. The first device is not silently replaced. The spec does not define this. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-07` | `Records as` vs Recorded Punch | Live / Legacy | Real ZKTeco device set to `Check-out`. | 1. Scan a test member.<br>2. Open `/attendance`. | **Possible mismatch:** the form offers `Check-out`, but the backend is documented as always recording a check-in. Record actual behavior (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-08` | Weekly AI Quota Used Up | Derived | Dedicated test workspace whose quota is used up. Never use up the shared quota. | 1. Send another message. | User is told the limit was reached and when it resets. Past chats stay readable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-09` | AI Model Not Shown | Live | On `/ai-assistant`. | 1. Look through the page for a model or provider name. | None is shown in the UI. This is documented behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-10` | Join Page First Load | Live | Private window with an empty cache. | 1. Open the join link.<br>2. Watch the logo and cover while the page loads.<br>3. Reload. | **Known defect:** logo and cover show a visual glitch on first load. Plans and the enquiry form must still be usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-11` | Join QR per Branch | Live / Derived | Workspace with 2 or more branches. | 1. Open `/member-settings` in `Main Branch` and copy the link.<br>2. Switch branch and compare. | `branchId` in the link matches the selected branch. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-12` | eSSL Copy Typo | Live | On `/devices`. | 1. Read the text for adding an `eSSL` device. | **Known defect:** reads `"Add a eSSL device"` instead of "an eSSL device". | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-13` | Unpublished Event Link | Derived | Throwaway event that was published and then unpublished. | 1. Open its old public link in a private window. | Event details are no longer open to the public, and no raw error is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-14` | Script Text in AI and Device Fields | Derived | On `/ai-assistant`, then `Add a device`. **[Care]** | 1. Send `<script>alert(1)</script>` to the AI.<br>2. Use the same text as a `Device name`. | The script never runs. Any accepted value is displayed as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-15` | WhatsApp Without a Phone Number | Derived | Test lead or member with no phone number, if the CRM allows one. | 1. Use the WhatsApp action. | The action is unavailable or explains the problem. No broken `wa.me` link opens. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-16` | Rapid Clicks When Adding a Device | Derived | `Add a device` form is filled in. **[Care]** | 1. Click the submit button several times quickly. | Only one device is added. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Old check-in links | `/p/demogym/checkin` and `/p/demogym/main/checkin` return `404 Not Found`. | `TC-INT-NEG-06` | - [ ] |
| Join page glitch | Logo and cover display wrongly on first load. | `TC-INT-EDGE-10` | - [ ] |
| Copy typo | `/devices` shows `"Add a eSSL device"`. | `TC-INT-EDGE-12` | - [ ] |
| Placeholder install counts | Plugins that cannot be installed show install counts such as `3,120`. | `TC-INT-POS-08` | - [ ] |
| All 5 plugins unavailable | `Coming soon`, including the member payment gateway. | `TC-INT-POS-01`, `TC-INT-NEG-03` | - [ ] |
| Hardware unavailable | `Turnstile Controller` and `Smart Scale` are coming soon. | `TC-INT-NEG-10` | - [ ] |
| Bulk messaging unavailable | Placeholder only in `/tenant-settings`. | `TC-INT-NEG-12` | - [ ] |
| WhatsApp is link-only | No Business API. Staff send each message themselves. | `TC-INT-POS-03` | - [ ] |

### Open Questions for the Product Team
1. **Device life cycle:** Does a new device appear under `Connected` at once, or only after it first connects? Can devices be edited or removed? Which fields are required? (`TC-INT-POS-02`, `TC-INT-NEG-04`, `TC-INT-EDGE-06`)
2. **Role access:** Which roles may open and change `/devices`, `/plugins`, `/sales-access`, and `/ai-assistant`? The spec's permission table covers only backend actions. (`TC-INT-NEG-14`)
3. **Punch direction:** Does `Records as` change what is recorded? The form offers 3 options, but the legacy rule says punches are always check-ins. (`TC-INT-EDGE-07`)
4. **Device status:** Should the UI show online and offline states, and after how long? (`TC-INT-EDGE-02`)
5. **AI limits:** What happens at 100% usage, where should `Get more` lead, and which file types can be attached? (`TC-INT-POS-13`, `TC-INT-POS-14`, `TC-INT-EDGE-08`)
6. **Messages:** What is the approved wording for device form errors, an out-of-range grace period, and an invalid join link? (`TC-INT-NEG-04`, `TC-INT-NEG-05`, `TC-INT-NEG-07`)

---

## 5. Playwright Automation Guidelines: Integrations

### Current state
- There are no integration specs and no page objects for `/devices`, `/plugins`, `/ai-assistant`, or `/sales-access`. Every case above is `Pending`.
- `pages/LeadPage.js` has a locator for the WhatsApp button on a lead row, but no test uses it to check the link.
- `tests/data/permissions-matrix.js` has no entries for these routes.

### Guidelines
1. **Page Objects:** Add `DevicesPage.js`, `PluginsPage.js`, and `AiAssistantPage.js` when automating those screens. Extend `BasePage.js` like the other page objects.
2. **Session reuse:** Use `authenticateSession()` from `tests/support/auth-helper.js`.
3. **Disabled plugins:** Assert `toBeDisabled()` on `Install` and `SETTINGS`. Do not try to click them.
4. **External links:** Check the link's `href` for `wa.me` and `rzp.io`. Do not send messages or load payment pages in automated runs.
5. **Public pages:** Use a new context with no saved session for `scorefit-website-dev.web.app`. Submit forms only with throwaway data.
6. **AI replies:** Never assert exact reply text. Assert that a reply appears, and keep the number of prompts small because the quota is shared.
7. **Real hardware:** Test `TC-INT-POS-25`, `NEG-08`, `EDGE-02`, `EDGE-04`, and `EDGE-07` manually.
8. **Settings changes:** Restore the grace period in `afterEach`, because the value affects a shared workspace.

### Suggested automation order
1. `TC-INT-POS-01`, `POS-08`, `NEG-02`, `NEG-03`, `NEG-12` — read-only checks for unavailable features
2. `TC-INT-POS-04`, `POS-05`, `POS-06`, `POS-09`, `POS-18`, `POS-23` — page content and link targets
3. `TC-INT-NEG-05`, `NEG-06`, `NEG-13`, `EDGE-03`, `EDGE-11` — validation, routes, and branches

### Execution Commands
```bash
# Refresh saved sessions (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> There is no integration test to run yet. When one is added, run it with `--project=all-branches`.
