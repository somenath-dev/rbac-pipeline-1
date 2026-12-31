# 17 — Notifications Manual & Automation QA Checklist

This checklist translates the ScoreFit Notifications business specification (`docs/business-specification/17-notifications.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/notification-settings`, `/settings` (`Notification Preferences`), and the bell drawer in the CRM header
- **Coverage**: Bell drawer, unread count, filter tabs, inline actions, 7 notification categories, urgent pop-up, quiet hours, browser push, and event-based notifications.
- **Channels**: In-app and push only. The spec states that no email or SMS notification channel exists. SMS and WhatsApp campaigns belong to checklist 14.
- **No longer available**: `/settings/notifications` returns a raw 404 page.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Automated` | An existing Playwright test performs and asserts the scenario. |
| | `Partial` | Existing code covers only part of the scenario. |
| | `Pending` | No automated test exists in this repository. |

> **Test data:** Push tests reach real devices. Use throwaway members and test devices only. Note the original settings before changing them and restore them afterwards. `Mark all as read` has no documented undo.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify the bell drawer, notification preferences, and notifications created by business events.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-POS-01` | Membership Expiry Reminder | Legacy | Test member with a push-enabled device; memberships ending in 7 and 3 days. | 1. Wait for the daily job (00:30 IST).<br>2. Check the member app and device. | Member receives an expiring-soon notification for each case. Branch staff receive a summary of memberships ending in the next 7 days. *(Sent as push and in-app, not SMS or WhatsApp.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-02` | Bell Drawer & Unread Count | Live | Signed in; at least one unread notification. | 1. Click the bell in the CRM header.<br>2. Compare the header count with the `Unread` tab. | Drawer opens with the heading `Notifications, <N> unread`. The `Unread <N>` tab shows the same number. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-03` | Mark Notifications as Read | Live / Legacy | Throwaway user with at least 2 unread notifications. | 1. Mark one notification as read.<br>2. Check the unread count.<br>3. Click `Mark all as read`.<br>4. Reload the page. | Count drops by one, then to zero. Items stay read after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-04` | Payment Received Notification | Legacy | Test member with a push-enabled device. **Creates a sale.** | 1. Complete a paid sale for the member (see checklist 07).<br>2. Check the member app and device. | Member receives a payment notification after the payment, and an order-completed notification when the order is fully paid. *(No email or SMS receipt is documented.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-05` | Drawer Filter Tabs | Live | Notifications from this week and last week, read and unread. | 1. Open the bell drawer.<br>2. Select `Recent`, `Unread <N>`, `This week`, and `Last week`. | All 4 tabs are present. `Unread` lists only unread items, and the week tabs list only items from that week. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-06` | Drawer Footer Links | Live | Bell drawer is open. | 1. Click `Settings`.<br>2. Reopen the drawer and click `See previous notifications`.<br>3. Reopen the drawer and click `See all`. | `Settings` opens `/notification-settings`. The other links show older or all notifications without an error (destinations are not documented; see Open Question 1). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-07` | Inline `Renew` & `Call now` | Live | Notification for a session pack that ends soon or expired today; test member's phone number. | 1. Click `Renew` and check the member and plan. Do not complete the sale.<br>2. Go back and click `Call now`. | `Renew` starts a renewal for the correct member. `Call now` starts a call to that member's number. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-08` | Notification Kinds in the Drawer | Live | Branch with recent activity. | 1. Open the drawer and review the items.<br>2. Compare several items with the source records. | Kinds seen live: sales today, inactive members, revenue milestone, low attendance, daily summary, memberships ending in 7 days / expired today / activated today, session pack ends soon / expired today, and bookings ended today. Names and figures match the records. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-09` | Notification Settings Content | Live | Signed in. | 1. Open `/workspace-settings` and select notification settings under `PROFILES`.<br>2. Check each category and its description. | `/notification-settings` lists 7 categories: `Money`, `Memberships`, `Leads`, `Sales & payments in`, `Milestones`, `AI insights`, and `Other`. Each has a `Show in the app` and a `Push notifications` toggle. `Pop-up for urgent ones` and `No push from 10 pm to 7 am` are also shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-10` | Save Category Preferences | Live / Derived | Throwaway user on `/notification-settings`. | 1. Turn off `Show in the app` for one category.<br>2. Turn off `Push notifications` for another.<br>3. Reload the page.<br>4. Restore the original settings. | Only the changed toggles change. Both choices remain after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-11` | In-App & Push Work Separately | Live / Derived | `Pop-up for urgent ones` is off; browser push is allowed; quiet hours are off. | 1. For `Sales & payments in`, turn in-app on and push off, then create a test sale.<br>2. Reverse both toggles and create another. | First sale appears in the drawer without a push. Second sale sends a push without a drawer item. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-12` | Urgent Pop-Up Setting | Live | Throwaway user on `/notification-settings`. | 1. Turn `Pop-up for urgent ones` off and reload.<br>2. Turn it on and reload. | Choice is saved each time. The page explains that it overrides the category toggles above it. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-13` | Quiet Hours | Live / Derived | Browser push is allowed; push is on for the tested category. | 1. Turn on `No push from 10 pm to 7 am`.<br>2. Trigger a non-urgent notification during that period.<br>3. Trigger another outside it. | No push arrives during quiet hours. Push arrives outside them. Check whether the first item still appears in the drawer. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-14` | Browser Push Switch | Live / Legacy | Browser notification permission not yet set. | 1. Open `/settings` and find `Notification Preferences`.<br>2. Turn the switch on and allow notifications.<br>3. Trigger a notification.<br>4. Turn the switch off and trigger another. | Push arrives when the switch is on and stops when it is off. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-15` | Overdue Payment Alerts | Legacy | Test member with an overdue balance and a push-enabled device. | 1. Wait for the daily job (01:00 IST).<br>2. Check the member app and the staff drawer. | Member receives an overdue payment notification. Branch staff receive a pending payments summary. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-16` | Lead Follow-Up Alerts | Legacy | One lead assigned to staff with a follow-up due; one unassigned lead with an overdue follow-up. | 1. Wait for the daily job (04:00 IST).<br>2. Check the assigned person's drawer and another staff member's drawer. | Assigned person is told about the due follow-up. Branch staff are told about the overdue, unassigned lead. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-17` | Membership Activated, Renewed & Expired | Legacy | Test members with a push-enabled device. | 1. Let an upcoming membership become active.<br>2. Renew a membership so its end date moves later.<br>3. Let a membership expire and wait for the daily job (00:30 IST). | Member receives the matching notification for each event. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-POS-18` | Offer, Welcome & Inactivity Messages | Legacy | Isolated test branch with test members only. **Publishing an offer notifies all branch members.** | 1. Make an offer public.<br>2. Convert a lead to a member.<br>3. Leave a test member inactive until the daily job (02:00 IST) picks them up. | Branch members receive the offer. The converted lead receives a welcome message. The inactive member receives an inactivity message. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Muting, Permissions & Missing Channels)

**Goal:** Verify that notifications are not sent when they should not be, and that failures do not affect other work.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-NEG-01` | Muted Category | Live / Derived | `Pop-up for urgent ones` is off; both toggles are off for `Sales & payments in`. | 1. Create a test sale.<br>2. Check the drawer and device.<br>3. Restore the settings. | No in-app item or push is received for that category. Other categories still work. *(Campaign opt-outs belong to checklist 14.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-02` | Recipient Has No Push Device | Legacy | Test member who has never used the member app. | 1. Complete a sale for the member. | Push is skipped. The sale completes normally with no error shown to staff. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-03` | No Email or SMS Notifications | Live / Legacy | Test member with a reachable email address and phone. | 1. Check `/notification-settings` for email or SMS options.<br>2. Complete a test sale and check the mailbox and phone. | No email or SMS option is shown, and no notification email or SMS is sent. *(Replaces the SMS gateway retry test; no such feature is documented.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-04` | Old Notification Settings URL | Live | Signed in. | 1. Open `/settings/notifications` directly. | Should show a branded page or redirect. **Known defect:** shows the raw `404 Not Found` page (`💿 Hey developer 👋`). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-05` | Browser Permission Denied | Legacy | Clean browser profile. | 1. On `/settings`, turn on `Notification Preferences` and block the browser prompt.<br>2. Trigger a notification. | No push arrives. The app stays usable and in-app items still appear. Check that the switch does not wrongly show push as working. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-06` | Settings Page While Signed Out | Derived | Signed out. | 1. Open `/notification-settings` directly. | User is sent to `/signin`. No settings are shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-07` | Unused Notification Types | Legacy | Test member with a push-enabled device. | 1. Check the member in.<br>2. Suspend, then cancel, a test membership. | The spec lists no sender for these events, so no notification is expected. Record any that arrives. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-NEG-08` | Notification Settings by Role | Derived | Signed in as `Manager`, `Receptionist`, and `Trainer` in turn. | 1. Open the bell drawer.<br>2. Open `/notification-settings`.<br>3. Open `/settings`. | Each role sees only its own notifications and preferences. Record which pages each role can open (see Open Question 5). | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Overrides & Sync)

**Goal:** Verify setting overrides, time boundaries, and synchronization.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-NOTIF-EDGE-01` | Several Events in a Short Time | Derived | Test branch; in-app is on for `Sales & payments in`. | 1. Create 5 small test sales quickly.<br>2. Check the drawer and unread count. | No notification is duplicated and the count stays correct. *(The spec defines no rate limit; the former 30-minute limit was removed.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-02` | Unread Count Across Two Tabs | Legacy | Same user signed in on 2 browser tabs with unread items. | 1. In tab 1, click `Mark all as read`.<br>2. Check tab 2 without reloading. | Tab 2 updates to the same unread count. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-03` | Urgent Pop-Up Overrides Muted Category | Live | Both toggles are off for one category; `Pop-up for urgent ones` is on. | 1. Trigger an urgent notification in that category.<br>2. Turn the urgent setting off and repeat. | First one pops up despite the muted category. Second one does not. (See Open Question 2 for what counts as urgent.) | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-04` | Quiet Hours Boundaries | Derived | Quiet hours are on; push is on. | 1. Trigger notifications just before and after 10 pm.<br>2. Repeat just before and after 7 am. | Push is held from 10 pm and resumes at 7 am. Record which time zone is used (see Open Question 3). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-05` | Quiet Hours Window Is Fixed | Live | On `/notification-settings`. | 1. Look for a way to change the quiet hours times. | Only the `No push from 10 pm to 7 am` checkbox is shown. There are no time pickers. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-06` | Urgent Notification During Quiet Hours | Derived | Quiet hours and `Pop-up for urgent ones` are both on. | 1. Trigger an urgent notification between 10 pm and 7 am. | Record whether it pops up or sends a push. The spec does not say which setting wins (see Open Question 2). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-07` | More Than 50 Notifications | Live / Legacy | User with more than 50 unread notifications. | 1. Compare the header count with the listed items.<br>2. Use `See previous notifications`. | Count is correct (72 was observed live). Older items can still be reached even if the first list is limited to 50. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-08` | No Unread Notifications | Derived | All notifications are read. | 1. Open the drawer.<br>2. Select `Unread`. | Count is zero or hidden, and the tab shows a clear empty state. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-09` | Push While the App Is Open | Legacy | Browser push is allowed; CRM tab is in focus. | 1. Trigger a notification.<br>2. Repeat with the tab in the background. | One browser notification appears each time, with no duplicate. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-10` | Member Notifications Stay Out of the CRM Bell | Legacy | Test member and a staff user who is not a gym owner. | 1. Trigger a payment notification for the member.<br>2. Check the staff user's drawer. | Member's own message is not in the staff drawer. A separate staff alert, such as sales today, may still appear. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-11` | Gym Owner Copy of Membership Events | Legacy | Gym owner account; test member membership. | 1. Activate or renew the test membership.<br>2. Check the owner's drawer. | Owner receives one copy of the event, not two. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-NOTIF-EDGE-12` | Rapid Toggle Changes | Derived | Throwaway user on `/notification-settings`. | 1. Click one toggle several times quickly.<br>2. Note the final state and reload. | Final state is saved and other toggles are unchanged. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw 404 page | `/settings/notifications` shows the developer error page. | `TC-NOTIF-NEG-04` | - [ ] |
| Name mismatch | `/notification-settings` calls `/settings` `My profile`, but that page's header is `Account settings`. | `TC-NOTIF-POS-14` | - [ ] |
| Fixed quiet hours | The 10 pm to 7 am window cannot be changed. | `TC-NOTIF-EDGE-05` | - [ ] |
| Split settings | Category settings are on `/notification-settings`; the browser push switch is on `/settings`. | `TC-NOTIF-POS-14` | - [ ] |
| No email notifications | No mail provider is documented (legacy code reference). | `TC-NOTIF-NEG-03` | - [ ] |
| Unused types | 7 types are listed without confirmed use: `subscription_suspended`, `subscription_cancelled`, `lead_converted`, `attendance_checkin`, `attendance_milestone`, `attendance_expired_attempt`, `offer_expiring` (legacy code reference). | `TC-NOTIF-NEG-07` | - [ ] |
| Member feed not in CRM | The CRM bell does not show notifications sent to members (legacy code reference). | `TC-NOTIF-EDGE-10` | - [ ] |

### Open Questions for the Product Team
1. **Drawer links:** Where should `See previous notifications` and `See all` lead, and how do they differ? (`TC-NOTIF-POS-06`)
2. **Urgent notifications:** Which notifications count as urgent, and do they ignore quiet hours? (`TC-NOTIF-EDGE-03`, `EDGE-06`)
3. **Quiet hours:** Which time zone applies? Are held notifications sent after 7 am or dropped? (`TC-NOTIF-POS-13`, `TC-NOTIF-EDGE-04`)
4. **Category mapping:** Which category does each notification belong to? The spec does not map them, e.g. daily summary or bookings ended today. (`TC-NOTIF-POS-11`, `TC-NOTIF-NEG-01`)
5. **Role access:** The spec says staff can use the push switch on `/settings`, but `tests/data/permissions-matrix.js` lists `/settings` as forbidden for `Receptionist` and `Trainer`. Which is correct? (`TC-NOTIF-NEG-08`)
6. **Email:** This spec says there is no email channel, but the Staff & Roles spec mentions invite emails and payslips. Are those sent by email? (`TC-NOTIF-NEG-03`)
7. **Default settings:** What is the default for each category? Only `AI insights` (in-app on, push off), urgent pop-up (on), and quiet hours (off) were recorded, and only for one user. (`TC-NOTIF-POS-09`)

---

## 5. Playwright Automation Guidelines: Notifications

### Current state
- There are no notification specs or page objects in this repository.
- Toast checks in other page objects are not notification coverage.

### Guidelines
1. **Page Objects:** Add `NotificationDrawer.js` for the bell drawer and `NotificationSettingsPage.js` for `/notification-settings`.
2. **Sessions:** Use `authenticateSession()` from `tests/support/auth-helper.js`.
3. **Unread count:** Read the current number at the start of the test. Never hardcode the observed count of 72.
4. **Settings tests:** Save the original toggle values and restore them in a `finally` block. The `Admin` account is shared.
5. **`Mark all as read`:** Run it only with a throwaway user, because it changes the shared feed.
6. **Push:** Automate the settings and the in-app result. Test real push delivery manually on a test device.
7. **Daily jobs and quiet hours:** The browser clock does not control server jobs. Test these manually or with a backend test hook.
8. **Legacy scenarios:** Confirm `Legacy` behavior manually before automating it.

### Suggested automation order
1. `TC-NOTIF-POS-02`, `POS-05`, `POS-06`, `POS-09`, `TC-NOTIF-NEG-04`, `NEG-06`, `TC-NOTIF-EDGE-05` — read-only checks
2. `TC-NOTIF-POS-10`, `POS-12`, `TC-NOTIF-EDGE-12` — saving preferences
3. `TC-NOTIF-POS-03`, `POS-11`, `TC-NOTIF-NEG-01`, `TC-NOTIF-EDGE-02` — unread state and muting, with a throwaway user

### Execution Commands
No notification tests exist yet. Once a spec is added under `tests/`, run it with the project below:

```bash
# Replace <folder> with the new notifications test folder
npx playwright test tests/<folder> --project=all-branches
```
