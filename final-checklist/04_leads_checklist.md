# 04 — Leads Manual & Automation QA Checklist

This checklist translates the ScoreFit Leads business specification (`docs/business-specification/04-leads.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/leads`, `/leads/:id`, `/leads/member-requests`, `/lead-settings`, `/public-profile`
- **Coverage**: Leads Directory, Stage and Priority, Create/Edit/Delete Lead, Lead Detail (3 tabs), Follow-ups, `Mark Lost`, `Convert`, `Member requests`, `Lead setup` forms, and Role Permissions.
- **Test data**: Use throwaway leads. `WhatsApp` and `Call` can reach real people, so use only a phone number you own. Publishing in `Lead setup` changes the live public form, so use a test workspace where possible.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario or expectation not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing test performs the scenario and asserts the result. |
| | `Partial` | Existing code exercises or asserts only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify lead capture, tracking, follow-up, conversion, and form setup.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-POS-01` | Create Valid Lead | Live | User with lead access on `/leads`. | 1. Click `New Lead`.<br>2. Enter `Name` and `Phone`; keep the default `Source`.<br>3. Submit.<br>4. Search for the lead. | Form closes and the lead appears in the table with the entered name and phone. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc6-create-lead.spec.js` as Admin, Manager, and Receptionist) |
| `TC-LEAD-POS-02` | Change Stage from the Table | Live / Legacy | Throwaway lead in `New`. | 1. In the `STAGE` column, change `New` to `Contacted`, then `Follow-up`, then `Trial`.<br>2. Open the lead after each change. | `STAGE` and the `Pipeline Progress` stepper show the new stage, and it stays after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-03` | Convert Lead to Member | Live / Legacy | Throwaway lead in an open stage. | 1. Open the lead and click `Convert`.<br>2. Check that `Join Date` is today.<br>3. Click `Convert & Go →`.<br>4. Check `/members` and the `Won` filter. | An `Inactive` member is created with the lead's contact details. The lead moves to `Won`. *(No plan or payment step is part of conversion; the membership is sold separately.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-04` | Schedule a Follow-up | Live / Legacy | Throwaway lead in `New`. | 1. Open the lead → `Follow-ups`.<br>2. Use `Schedule Next` to set a date.<br>3. Check the table. | The date appears in `Follow-up Schedule` and in `NEXT FOLLOW-UP`. The lead moves from `New` to `Contacted`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-05` | Assign Lead to Staff | Live | Throwaway lead; staff exist. | 1. Edit the lead and choose `Assigned To (Staff)`.<br>2. Save and check the table. | `ASSIGNED TO` shows the selected staff member. *(Bulk assignment is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc6-create-lead.spec.js` picks a staff member when offered but does not assert it) |
| `TC-LEAD-POS-06` | Edit All Lead Details | Live / Derived | Throwaway lead. | 1. Open the lead and click `Edit` in the footer.<br>2. Change every field and save.<br>3. Reopen the lead. | All new values are saved and shown. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc6-create-lead.spec.js` edits all text and list fields; asserts name and phone only) |
| `TC-LEAD-POS-07` | Delete Lead as `Admin` | Live | Throwaway lead. | 1. Open the lead and click `Delete`.<br>2. Confirm.<br>3. Search for the lead. | The lead no longer appears in the table. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc7-delete-lead.spec.js`) |
| `TC-LEAD-POS-08` | View Switcher | Live | On `/leads`. | 1. Select `Member requests`, `Lead setup`, and `Leads` in turn. | Routes are `/leads/member-requests`, `/lead-settings`, and `/leads`. | - [ ] Pass<br>- [ ] Fail | `Pending` (view locators in `LeadPage.js`) |
| `TC-LEAD-POS-09` | Directory Columns | Live | On `/leads`. | 1. Check all columns. | Columns are `LEAD`, `STAGE`, `SOURCE`, `NEXT FOLLOW-UP`, `ASSIGNED TO`, and `ACTIONS`. `LEAD` shows name, phone, and priority. `ACTIONS` has `WhatsApp`, `Call`, and `more`. | - [ ] Pass<br>- [ ] Fail | `Pending` (column locators in `LeadPage.js`) |
| `TC-LEAD-POS-10` | Stage Filters | Live | Leads exist in several stages. | 1. Select `All`, `Overdue`, `New`, `Contacted`, `Follow-up`, `Trial`, `Won`, and `Lost` in turn. | Each stage filter shows only leads in that stage. `Overdue` shows only leads whose follow-up date has passed. | - [ ] Pass<br>- [ ] Fail | `Pending` (`selectStageTab()` in `LeadPage.js`) |
| `TC-LEAD-POS-11` | Change Priority from the Table | Live | Throwaway lead. | 1. In the `LEAD` column, change the priority to `Hot`, then `Cold`.<br>2. Reload. | The selected priority is saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-12` | New Lead Form: Defaults | Live | On `/leads`. | 1. Click `New Lead` and check the form. | `Source` is `Walk-in`, `Interested In` is `Gym Membership`, `Preferred Time` is `Not Discussed`, `Stage` is `New`, and `Priority` is `Warm`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-13` | New Lead Form: `Source` Options | Live | `New Lead` form is open. | 1. Open the `Source` list. | 19 options: `Website`, `Facebook`, `Instagram`, `Google Ads`, `Google My Business`, `WhatsApp`, `JustDial`, `Sulekha`, `Walk-in`, `Phone Call`, `Referral`, `Event`, `Flyer`, `Fitternity`, `Cult.fit Pass`, `ClassPass`, `Other`, `Member App QR`, `Public Form`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-14` | New Lead Form: Other List Options | Live | `New Lead` form is open. | 1. Open `Interested In`, then `Preferred Time`. | `Interested In` has 10 options: `Gym Membership`, `Personal Training`, `Group Classes`, `Swimming`, `Martial Arts`, `Dance`, `Sports`, `Spa & Wellness`, `Nutrition`, `Other`. `Preferred Time` has 5: `Morning (5 AM - 10 AM)`, `Afternoon (10 AM - 4 PM)`, `Evening (4 PM - 9 PM)`, `Flexible`, `Not Discussed`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-15` | Lead Detail Tabs and Footer | Live | Existing open lead. | 1. Open the lead from the table.<br>2. Open the same lead at `/leads/:id`.<br>3. Open each tab. | Tabs are `Overview` (default), `Activity Timeline`, and `Follow-ups`. `Overview` shows `Pipeline Progress` and `Lead Details`. Footer has `Call`, `WhatsApp`, `Edit`, `Mark Lost`, `Convert`, and `Delete`. | - [ ] Pass<br>- [ ] Fail | `Partial` (`tests/membermanagement/tc6-create-lead.spec.js` opens the drawer and asserts the header name and phone) |
| `TC-LEAD-POS-16` | Mark Lead as Lost | Live / Legacy | Throwaway lead in `Contacted`. | 1. Click `Mark Lost`.<br>2. Check the reasons.<br>3. Select one, add `Additional Notes`, and confirm. | 9 reasons: `Price Too High`, `Location Far`, `Joined Competitor`, `Not Interested`, `Timing Issue`, `No Response`, `Medical Reason`, `Relocation`, `Other`. The lead moves to `Lost`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-17` | Call and WhatsApp a Lead | Live / Legacy | Throwaway lead in `New` with a phone number you own. | 1. Click `WhatsApp`.<br>2. On a second new lead, click `Call` and log the call.<br>3. Open `Activity Timeline`. | Each action targets the correct number and is recorded in the timeline. The lead moves from `New` to `Contacted`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-18` | Activity Timeline Records Stage Change | Legacy | Throwaway lead. | 1. Edit the lead and change its stage.<br>2. Open `Activity Timeline`. | The stage change is recorded. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-19` | `Member requests` View | Live | An existing member has submitted a join form. | 1. Open `/leads/member-requests`. | The request is listed. The table has an extra `EXISTING MEMBER` column. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-20` | `Lead setup` Page | Live | Signed in as `Admin`. | 1. Open `/lead-settings`.<br>2. Check `Website form`, then `Member app (QR)`. | Both forms open. The page shows publish status, `Save draft`, `Publish`, `More actions`, `Form version`, `Form text`, and `Fields` with `PROFILE` and `YOUR FIELDS`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-21` | Save Draft, Then Publish | Live / Derived | Test workspace; `Website form` is open. | 1. Change the form text and click `Save draft`.<br>2. Open the public form.<br>3. Click `Publish` and reload the public form. | The draft does not change the public form. After publishing, the new text is public and the status is `Published and live`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-22` | Public Form Creates a Lead | Live / Legacy | Published `Website form`; unused phone number. | 1. Open the `Direct link` while signed out.<br>2. Submit the form with test data.<br>3. Check `/leads`. | A new lead appears with source `Public Form`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-23` | Share Links and Website Embed | Live | Published `Website form`. | 1. Check the `Share` options.<br>2. Check `Connect your website`.<br>3. Check `Live preview`. | `Share` lists `Direct link`, `Website`, `Google Business`, `Instagram`, and `Facebook`. The embed code includes `lead-form-v1.js`. The preview matches the form being edited. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-24` | Gym QR Form Toggle | Live / Legacy | Test workspace; member app user. | 1. On `Member app (QR)`, turn off `Require this form when someone scans the gym QR` and scan the QR.<br>2. Turn it on and scan with another user. | Off: a join request is sent without a form. On: the form must be filled in first. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-POS-25` | Follow-up Reminder | Legacy | Two throwaway leads with a follow-up due: one assigned, one unassigned and overdue. | 1. Wait for the daily 04:00 IST job. | The assigned staff member is notified about the first lead. Branch users are notified about the second. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Validations)

**Goal:** Verify required fields, input limits, and access restrictions.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-NEG-01` | Duplicate Lead Phone Number | Derived | A lead with the phone number exists. | 1. Create a second lead with the same phone. | Record actual behavior. *(The spec has no duplicate rule; see Open Question 2.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-02` | Missing `Name` or `Phone` | Live | `New Lead` form is open. | 1. Submit with both blank.<br>2. Submit with only `Name`.<br>3. Submit with only `Phone`. | Every attempt is blocked and the missing required field is indicated. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-03` | Convert a Lead with Minimum Details | Live / Derived | Throwaway lead with only `Name`, `Phone`, and `Source`. | 1. Click `Convert`.<br>2. Click `Convert & Go →`. | Conversion succeeds. The dialog asks only for `Join Date`; missing email or gender does not block it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-04` | Delete Lead Without Permission | Legacy | Signed in as Manager, then Receptionist. | 1. Check the row `more` menu.<br>2. Open the lead and check the header and footer. | No delete action is shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc7-delete-lead.spec.js`) |
| `TC-LEAD-NEG-05` | Trainer Cannot Open Leads | Derived | Signed in as Trainer. | 1. Check the navigation menu.<br>2. Open `/leads` directly. | `Leads` is not in the menu. The user is redirected away from `/leads` and `New Lead` is not shown. | - [ ] Pass<br>- [ ] Fail | `Automated` (`tests/membermanagement/tc6-create-lead.spec.js`, `tests/membermanagement/tc7-delete-lead.spec.js`) |
| `TC-LEAD-NEG-06` | Read-Only Lead Access | Legacy | Staff user with `leads:read` only. | 1. Open `/leads` and a lead.<br>2. Try to create, edit, convert, mark lost, and log a follow-up. | Leads can be viewed but no change can be saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-07` | Short Phone Number | Legacy | `New Lead` form is open. | 1. Enter a 9-digit `Phone` and submit. | Submission is blocked. *(Members has a defect that accepts 9 digits, `SD-566`; check for the same problem here.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-08` | Invalid Email Format | Legacy | `New Lead` form is open with valid required fields. | 1. Enter `lead#domain.com` and submit.<br>2. Clear `Email` and submit. | The invalid email is blocked. A blank email is accepted. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-09` | Age Outside 10–100 | Legacy | `New Lead` form is open with valid required fields. | 1. Submit with `Age` `9`.<br>2. Submit with `101`. | Both are blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-10` | Mark Lost Without a Reason | Live | `Mark Lead as Lost` dialog is open. | 1. Leave `Reason for Loss` empty and try to confirm. | The action is blocked and the lead keeps its stage. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-11` | `Won` Not Offered on Create | Live | `New Lead` form is open. | 1. Open the `Stage` list. | Only `New`, `Contacted`, `Follow-up`, `Trial`, and `Lost` are listed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-12` | Closed Leads Cannot Be Converted or Marked Lost | Legacy | One `Won` and one `Lost` lead. | 1. Open each lead and check the footer. | `Convert` and `Mark Lost` are hidden on both. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-13` | Required Field on the Public Form | Live / Derived | Published `Website form` with a required custom question. | 1. Submit the public form without answering it. | Submission is blocked and no lead is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-NEG-14` | `/follow-ups` Route | Live | Signed in as `Admin`. | 1. Open `/follow-ups` directly. | Shows `404 Not Found`. Follow-ups are managed inside each lead. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify unusual stage changes, repeated actions, form versions, and known gaps.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-LEAD-EDGE-01` | Inactive Lead Is Not Closed Automatically | Derived | Open lead with no contact for a long period. | 1. Check its stage and whether it is still listed. | The lead keeps its stage and stays in the list. *(The spec has no automatic archiving; it only treats a lead as stale after 7 days without contact.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-02` | Two Staff Convert the Same Lead | Derived | One throwaway lead open in two sessions. | 1. Convert the lead in session 1.<br>2. Without reloading, convert it in session 2. | Only one member is created. *(The spec defines no server-side protection, so a duplicate is possible; report it if it occurs.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-03` | Lead Import Is Not Documented | Derived | Signed in as `Admin`. | 1. Check `/leads` and its menus for an import action. | No import is expected. *(The spec describes no lead import. If one exists, report it so that it can be specified.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-04` | Rapid Double-Click on Submit | Derived | Valid details in the `New Lead` form. | 1. Click submit several times rapidly.<br>2. Search for the lead. | Only one lead is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-05` | Skip Stages | Legacy | Throwaway lead in `New`. | 1. Change `STAGE` directly from `New` to `Trial`. | The change is accepted. Stage order is not enforced. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-06` | Set `Won` Without Converting | Derived | Throwaway lead in `Trial`. | 1. Open the `STAGE` list in the table.<br>2. If `Won` is offered, select it.<br>3. Check `/members`. | Record whether `Won` can be set this way and whether a member is created (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-07` | Reopen a Lost Lead | Live / Legacy | Throwaway lead in `Lost`. | 1. Open the lead and look for a reopen action.<br>2. Try the `STAGE` list in the table. | There is no reopen action. Record whether the `STAGE` list allows a change back to `New`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-08` | Invalid Values When Editing | Legacy | Throwaway lead. | 1. Edit the lead.<br>2. Enter a 9-digit phone, an invalid email, and age `101`.<br>3. Save. | Invalid values should be blocked, as on create. **Known limitation:** updates are documented as not re-validated. Record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-09` | Convert from the Table Menu | Legacy | Throwaway open lead. | 1. Open the row `more` menu and use the convert action, if shown. | **Known limitation:** the action is documented as showing only an alert. Conversion from Lead Detail works. Record actual behavior. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-10` | `All` Count Excludes `Won` | Live | Leads exist in several stages. | 1. Compare the `All` count with the stage counts. | `All` equals the open stages and does not include `Won`. The audit showed `All 20` with `New 13`, `Contacted 6`, `Follow-up 1`, and a separate `Won 7`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-11` | Different Required Fields per Form | Live | Test workspace; `/lead-settings` is open. | 1. Mark a field `Required` on `Website form`.<br>2. Check the same field on `Member app (QR)`. | The second form is not changed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-12` | Older Form on Public Profile | Live | Test workspace; `/public-profile` shows an earlier form version. | 1. Publish a new `Website form` version.<br>2. Check `/lead-settings`. | A warning says that `/public-profile` still shows an older form version. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-13` | Form Version Selection | Live / Derived | Form with more than one version. | 1. Select an older version in `Form version`.<br>2. Open the public form. | The older version is shown in the editor. The public form does not change without publishing. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-14` | Edit Lead Photo Dialog | Live | Throwaway lead; member photos or files already exist. | 1. Edit the lead and open the photo dialog.<br>2. Check `Existing Files`, the camera controls, and image adjustment. | Existing files are listed, only photo capture is offered, and the image can be cropped. **Known defects `SD-573`, `SD-574`, `SD-575`:** the list is empty, a video recording button is shown, and there is no crop control. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-15` | `Referral` Source Has No Referrer Fields | Live | `New Lead` form is open. | 1. Select `Referral` as the source. | No referrer name or phone field is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-16` | Reminder for a Won Lead | Legacy | Converted throwaway lead with a follow-up date that is due. | 1. Wait for the daily 04:00 IST job. | No reminder should be sent. **Known defect:** reminders may still be sent for `Won` leads. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-LEAD-EDGE-17` | Script Input in Text Fields | Derived | Throwaway lead; published test form. | 1. Enter `<script>alert(1)</script>` in `Notes` and save.<br>2. Submit the same text through the public form.<br>3. Open both leads. | Script never executes. Any accepted value is shown as plain text. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Edit Lead photo dialog (`SD-573`, `SD-574`, `SD-575`) | `Existing Files` is empty, a video recording button appears, and there is no crop control. | `TC-LEAD-EDGE-14` | - [ ] |
| `/follow-ups` route | Shows `404 Not Found`. | `TC-LEAD-NEG-14` | - [ ] |
| Older form on public profile | `/public-profile` can show an older form; `/lead-settings` shows a warning. | `TC-LEAD-EDGE-12` | - [ ] |
| No referrer fields | `Referral` can be selected but the referrer cannot be recorded. | `TC-LEAD-EDGE-15` | - [ ] |
| Convert from the table | Shows only an alert (legacy code reference). | `TC-LEAD-EDGE-09` | - [ ] |
| Stage order not enforced | Any stage can be selected (legacy code reference). | `TC-LEAD-EDGE-05` | - [ ] |
| Edits not re-validated | Invalid values may be saved on edit (legacy code reference). | `TC-LEAD-EDGE-08` | - [ ] |
| Reminders for `Won` leads | The reminder job does not exclude them (legacy code reference). | `TC-LEAD-EDGE-16` | - [ ] |

### Open Questions for the Product Team
1. **Validation messages:** What is the approved wording for missing fields, short phone, invalid email, invalid age, and a missing loss reason? (`TC-LEAD-NEG-02`, `NEG-07` to `NEG-10`)
2. **Duplicate phone:** Can two leads, or a lead and a member, share a phone number? (`TC-LEAD-NEG-01`)
3. **Setting `Won`:** Can staff set `Won` from the table without converting? If so, should a member be created? (`TC-LEAD-EDGE-06`)
4. **Moving to `Lost`:** The stage diagram allows `Lost` only from `Contacted`, `Follow-up`, or `Trial`. The create form also offers `Lost`. Which is correct? Should setting `Lost` from the table ask for a reason? (`TC-LEAD-POS-16`, `NEG-11`)
5. **Reopening a lead:** Should a `Lost` lead be allowed to return to `New`? (`TC-LEAD-EDGE-07`)
6. **Role access:** The spec lists permissions, not named roles. The existing tests expect Manager and Receptionist to edit but not delete, and Trainer to have no access. Is this approved? Who may use `Lead setup`? The spec marks staff access as not tested. (`TC-LEAD-NEG-04`, `NEG-05`, `POS-20`)
7. **Plan access:** Leads is documented as a Growth-tier feature. What should `Free` and `Basic` users see?

---

## 5. Playwright Automation Guidelines: Leads

### Current state
- `tests/membermanagement/tc6-create-lead.spec.js` covers create and edit for Admin, Manager, and Receptionist, and blocked access for Trainer, in 3 branches.
- `tests/membermanagement/tc7-delete-lead.spec.js` covers delete for Admin and hidden delete actions for the other roles.
- `pages/LeadPage.js` covers the table, form, detail drawer, and delete dialog. It has no locators for follow-ups, `Mark Lost`, the convert dialog, `Member requests`, or the form builder.
- No automated test covers validation errors, stage changes from the table, follow-ups, conversion, or `Lead setup`.

### Guidelines
1. **Edit assertions:** Extend `tc6` to reopen the lead and assert source, stage, priority, assigned staff, and the other edited fields.
2. **Test data:** Create a uniquely named lead in each test and delete it as Admin afterwards. `tc6` leaves its leads in the workspace.
3. **Conversion:** Conversion creates a member. Clean up both records, and assert the member in `/members` by phone.
4. **Hidden buttons:** `isVisible()` returns immediately and ignores its timeout. Use `await expect(locator).toBeHidden()` after the page has loaded.
5. **Counts:** Do not hardcode audit numbers such as `All 20`. Compare counts read from the page.
6. **Public form:** Run it in a separate signed-out context. It is on a different host (`https://scorefit-website-dev.web.app`).
7. **Messages and calls:** Assert the `WhatsApp` and `Call` targets without sending or dialling.
8. **Legacy scenarios:** Confirm `Legacy` behavior manually before automating it.

### Suggested automation order
1. `TC-LEAD-POS-06`, `POS-12`, `NEG-02`, `NEG-07`, `NEG-08`, `NEG-09`, `NEG-11` — form and validation
2. `TC-LEAD-POS-02`, `POS-10`, `POS-11`, `POS-15`, `POS-16`, `NEG-10` — pipeline and detail
3. `TC-LEAD-POS-03`, `POS-04`, `NEG-12`, `EDGE-11` — conversion, follow-up, and form setup

### Execution Commands
```bash
# Optional: save role sessions first (tests also sign in when no cached session exists)
npx playwright test tests/auth.setup.js --project=setup

# Create and edit leads; delete a lead (changes live data)
npx playwright test tests/membermanagement/tc6-create-lead.spec.js --project=all-branches
npx playwright test tests/membermanagement/tc7-delete-lead.spec.js --project=all-branches
```
