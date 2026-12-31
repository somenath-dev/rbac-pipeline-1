# 14 — Marketing Manual & Automation QA Checklist

This checklist translates the ScoreFit Marketing business specification (`docs/business-specification/14-marketing.md`, live UI audit dated `2026-12-30`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Environment**: `https://scorefit-dev.web.app` (audited as `Admin`, workspace `Demogym`, branch `Main Branch`, `Growth Plan`)
- **Target Routes**: `/members/community`, `/community-settings`, `/public-profile`, `/offers`, `/payments-workspace/coupons`, `/calendar/public-events`
- **Public Page**: `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main`
- **Coverage**: Community posts, members, settings, and badges; Business Profile publishing and the public share page; Offers; Coupons plan gate; and the features that are not available yet (Campaigns, SMS, WhatsApp).
- **Covered elsewhere**: Public Events in detail is in checklist 20. The POS `Coupon code` field is in checklist 07. Lead forms are in checklist 04.

> **Test data — read before testing:**
> - Community posts can be seen by real app users. Use clearly labelled test posts and delete them afterwards if the UI allows it.
> - Publishing an offer is documented as sending a push notification to branch members. Use a branch with test members only.
> - `Unpublish` takes the shared public gym page offline. Agree a time with the team and publish again straight away.
> - Submitting the public enquiry form may create a real lead and alert staff. Use test contact details.

### How to read the tables

| Column | Value | Meaning |
| :--- | :--- | :--- |
| **Spec Basis** | `Live` | Behavior was observed in the live UI on `2026-12-30`. A mismatch is a likely defect. |
| | `Legacy` | Behavior comes from code references and was **not** confirmed in the live UI. Confirm a mismatch with the team before logging a defect. |
| | `Derived` | QA scenario not stated in the spec. The expected result is a reasonable standard, not a documented rule. |
| **Automation Status** | `Pending` | No automated test exists in this repository. |

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify community, public profile, offer, and coupon flows for authorized users.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-POS-01` | Create a Coupon (`Max` Plan) | Live / Derived | `Admin` on a branch with the `Max` plan. | 1. Open `/payments-workspace/coupons`.<br>2. Create a test coupon using the fields shown.<br>3. Save. | The page opens without an upgrade prompt and the new coupon is listed. *(The spec does not describe the coupon form; see Open Question 1. The former `/marketing/coupons` route is not in the spec.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-02` | Bulk Campaigns Are Not Available | Live | Signed in as `Admin`. | 1. Open `/campaigns` directly.<br>2. Check `/tenant-settings` for bulk messaging. | `/campaigns` shows a 404 page. `/tenant-settings` shows `Bulk Messaging APIs (Coming Soon)`. *(Replaces the former broadcast test; the feature does not exist.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-03` | Coupon Usage Limit | Derived | `Max` plan branch; test coupon with a usage limit, if the form offers one. | 1. Use the coupon in test sales until the limit is reached.<br>2. Try to use it once more. | Uses are counted correctly and the extra use is refused. *(Usage limits are not in the spec; mark not applicable if there is no such field.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-04` | No Campaign Analytics | Live | Signed in as `Admin`. | 1. Open `/reports` and check the 7 categories. | There is no campaign report. *(Replaces the former campaign performance test; no campaigns exist to report on.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-05` | Community Page Content | Live | Community is enabled. | 1. Open `/members/community`.<br>2. Open `Posts`, then `Community Members`. | Both sub-tabs open. `Community Members` offers `Invite members` when it is empty. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-06` | Publish a Community Post | Live | On `Posts` sub-tab. | 1. Click `New post`.<br>2. Enter a `Title` and body text.<br>3. Save. | Post appears in the feed with the same title and text. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-07` | Publish a Post with an Image | Live | On `Posts` sub-tab. | 1. Click `New post`.<br>2. Add an image under `Image (optional)`, plus a title and body.<br>3. Save. | Post appears with the image shown correctly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-08` | Filter Community Posts | Live / Derived | Posts of different types exist. | 1. Select each filter in turn. | Filters are `All posts`, `Announcements`, `Fitness scores`, `Meal scans`, `Pushup challenges`, `Activities`, `Training sessions`, and `Reported`. Each one shows only matching posts or an empty state. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-09` | Pin a Post | Live / Derived | Two or more posts exist. | 1. Use `Pin to the top of the app` on an older post.<br>2. Reload the page. | Post is marked as pinned and stays pinned after reload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-10` | Community Settings Content | Live | Signed in as `Admin`. | 1. Open `/community-settings`. | Shows `Enable community`, `Give staff access` with `Staff with access`, `Members can post (fitness and diet scan cards)`, and `Badges`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-11` | Give a Staff Member Community Access | Live / Derived | Test staff account without community access. | 1. In `/community-settings`, turn on `Give staff access`.<br>2. Add the staff member under `Staff with access` and save if required.<br>3. Sign in as that staff member and open `/members/community`. | Staff member can open the community. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-12` | Create a Badge | Live | On `/community-settings`. | 1. Click `Create badge`.<br>2. Count the available colors, patterns, and icons.<br>3. Enter a `Title` and `Description`, choose one of each, and save. | 8 colors, 5 patterns, and 16 icons are offered. Badge is listed with the chosen design. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-13` | Business Profile Editor Content | Live | Signed in as `Admin`. | 1. Open `/public-profile`. | Shows the cover photo, accent and secondary colors, Instagram and Facebook URLs, and options for membership plans, session plans, and the public enquiry form. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-14` | Update and Publish the Business Profile | Live / Derived | Agreed test window; note the current values. | 1. Change the accent color and Instagram URL.<br>2. Click `Publish again`.<br>3. Open the public share page in a private window.<br>4. Restore the original values and publish again. | Public page shows the new color and link, then returns to the original after the restore. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-15` | Show or Hide Public Page Sections | Live / Derived | Agreed test window. | 1. Turn off membership plans, session plans, and the enquiry form one at a time, publishing after each.<br>2. Check the public share page each time.<br>3. Turn them back on and publish. | Each section disappears when off and returns when on. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-16` | Public Share Page Without Sign-In | Live | Signed out, private window; profile is published. | 1. Open the public share page. | Plans can be browsed and the enquiry form is shown, with no sign-in needed. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-17` | Submit the Public Enquiry Form | Live / Derived | Profile is published with the enquiry form on; test contact details. | 1. Fill and submit the form on the public share page.<br>2. Open `/leads` as `Admin`. | Visitor sees a confirmation. One new lead appears with the submitted details. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-18` | `Add Offer` Dialog Content | Live | Signed in as `Admin`. | 1. Open `/offers` directly and click `Add Offer`.<br>2. Open the item picker. | Discount is percentage only, with `10` as the default. Items come from `Membership Plans` and `Session Packs`. Actions are `Save Draft` and `Publish`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-19` | Save an Offer as Draft | Live / Legacy | `Add Offer` dialog is open. | 1. Enter a name, percentage, and `Valid Till`, and select one plan.<br>2. Click `Save Draft`. | Offer is listed as a draft. Members get no notification. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-20` | Publish an Offer | Live / Legacy | Branch with test members only; a plan priced at `₹1,000`. | 1. Create an offer with `15`% on the plan.<br>2. Click `Publish`.<br>3. Open the share link in a private window. | Offer price is `₹850`. Status becomes public and a share dialog with a link and QR code opens. The public page loads without sign-in. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-21` | Public Events Entry Point | Live | Signed in as `Admin`. | 1. Open `/calendar/public-events`.<br>2. Use `Open page` on a published event. | Management page loads. The public page opens under `https://scorefit-website-dev.web.app/events/`. Full coverage is in checklist 20. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-22` | SMS Allowance on Pricing Page | Live | None. | 1. Open `/pricing` and compare the SMS allowance per plan. | `Free` 0 (add-on ready), `Basic` 100/period, `Growth` 500/period, `Max` unlimited. *(Text check only; there is no SMS sending in the UI.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Permissions)

**Goal:** Verify plan gates, missing pages, validation, and access limits.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-NEG-01` | Duplicate Coupon Code | Derived | `Max` plan branch; test coupon exists. | 1. Create a second coupon with the same code. | The duplicate is refused and only one coupon has that code. *(Rule not in the spec; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-02` | SMS and WhatsApp Sending Are Not Available | Live | Signed in as `Admin`. | 1. Open `/sms` and `/whatsapp` directly.<br>2. Open `/plugins`. | Both routes show a 404 page. `WhatsApp Business` is listed as `Coming soon`. *(Replaces the former SMS credits test; no sending or balance check exists.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-03` | Coupon with a Past Expiry Date | Derived | `Max` plan branch; coupon form offers an expiry date. | 1. Set the expiry to yesterday and try to save. | Save is refused, or the coupon is clearly expired and cannot be used. *(Rule not in the spec; see Open Question 1.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-04` | Coupons Blocked on `Growth Plan` | Live | `Admin` on a `Growth Plan` branch. | 1. Open `/payments-workspace/coupons`. | The module is not usable and the page shows that the `Max` plan is required. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-05` | Old Community Route | Live | Signed in as `Admin`. | 1. Open `/messages`. | No messages page exists. **Known defect:** shows the raw developer 404 page instead of a branded one or a redirect to `/members/community`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-06` | Post Body Limit | Live | `New post` dialog is open. | 1. Enter exactly 1,000 characters in the body.<br>2. Add one more character. | Counter reaches `1000/1000`. The 1,001st character is not accepted or the post cannot be saved. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-07` | Empty Community Post | Derived | `New post` dialog is open. | 1. Leave the title and body blank and try to save.<br>2. Repeat with only a title, then only a body. | A blank post is not published. Record which of the two fields is required (see Open Question 4). | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-08` | Publish an Offer with No Items | Legacy | `Add Offer` dialog is open. | 1. Enter a name, percentage, and date but select no items. | `Publish` is disabled. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-09` | Offer Percentage Out of Range | Legacy | `Add Offer` dialog is open. | 1. Enter `-5`, then `101`, as the percentage. | Neither value can be saved. Allowed range is 0–100. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-10` | Offer Page Requires Sign-In | Live | Signed out. | 1. Open `/offers`. | Redirected to `/signin?callbackUrl=%2Foffers`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-11` | `Manager` Has No Access to Offers and Coupons | Live / Derived | Signed in as `Manager`. | 1. Open `/offers`, then `/payments-workspace/coupons`. | Neither module can be used. *(`/staff/roles` lists `Offers` and `Coupons` as missing for `Manager`; direct access was not tested.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-12` | Staff Without Community Access | Derived | Staff account not in `Staff with access`; `Admin` rights not held. | 1. Open `/members/community` and `/community-settings`. | Staff member cannot post or change community settings. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-13` | Unsupported File as Post or Cover Image | Derived | `New post` dialog, then `/public-profile`. | 1. Choose a `.pdf` file as the image. | File is rejected and the form stays usable. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-14` | Invalid Social Link | Derived | On `/public-profile`. | 1. Enter `not-a-link`, then `javascript:alert(1)`, as the Instagram URL and try to publish. | Both are rejected. No script can run from the public page. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-15` | Badge Without a Title | Derived | `Create badge` dialog is open. | 1. Leave `Title` blank and try to save. | Badge is not created. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries, Publishing State & Privacy)

**Goal:** Verify limits, stale or unpublished content, simultaneous use, and known display issues.

| Test Case ID | Scenario | Spec Basis | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-EDGE-01` | Two Sales Use the Last Coupon Use | Derived | `Max` plan branch; coupon with one use left; two sessions. | 1. Apply the coupon in both sessions.<br>2. Complete both sales at the same time. | Only one sale gets the discount. *(Usage limits are not in the spec; mark not applicable if there is no such field.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-02` | Bulk Messaging Placeholder | Live | Signed in as `Admin`. | 1. Find the bulk messaging section in `/tenant-settings` and try to use it. | It names MSG91, Twilio, and Wati as coming soon. Nothing can be sent. *(Replaces the former 10,000-recipient email test; there is no bulk email.)* | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-03` | Lead Form Changed After Publishing | Live | Agreed test window; profile is published. | 1. Change and publish the form in `/lead-settings`.<br>2. Open `/public-profile`.<br>3. Click `Publish again`. | A warning banner says the form changed after the last publish. It disappears after publishing again. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-04` | Unpublish and Republish the Profile | Live / Derived | Agreed test window. | 1. Click `Unpublish`.<br>2. Open the public share page in a private window.<br>3. Click `Publish again` and reload the page. | Gym details are not shown while unpublished. They return after publishing. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-05` | No Share Link on `/public-profile` | Live | Signed in as `Admin`. | 1. Look for a preview or share link on the page. | **Known limitation:** neither is shown. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-06` | Public Page First Load | Live | Private window with an empty cache. | 1. Open the public share page and watch the logo and cover.<br>2. Reload. | Logo and cover should show correctly. **Known defect:** a visual glitch was seen on the first load. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-07` | Offers Not Linked in Navigation | Live | Signed in as `Admin`. | 1. Look for Offers in the sidebar and on `/setup`.<br>2. Open `/offers` directly. | **Known limitation:** there is no link, but the page opens directly. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-08` | Offers Are Not Applied at POS | Live / Legacy | A published offer on a plan exists. | 1. Open `New Sale` for a test member and add the plan. | Plan shows its normal price. The offer is display only and separate from `Coupon code`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-09` | Offer Price Is a Snapshot | Live / Legacy | Published offer on a throwaway plan. | 1. Change the plan price.<br>2. Reopen the public offer page. | Offer still shows the prices from the time of publishing. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-10` | Expired Offer | Legacy | Published offer whose `Valid Till` date has passed. | 1. Open the public offer page.<br>2. Check its status in `/offers`. | Public page shows an `Expired` label. The stored status stays public. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-11` | Offer Price Rounding and Limits | Legacy | Throwaway plan priced at `₹999`. | 1. Create offers with `0`, `10`, and `100` percent. | Offer prices are `₹999`, `₹899`, and `₹0`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-12` | Staff Access Limit of 50 | Live | Workspace with more than 50 staff. | 1. Add staff under `Staff with access` up to 50.<br>2. Try to add one more. | 50 are accepted and the 51st is not. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-13` | Turn Off Member Posting | Live / Derived | Member-app test account; agreed test window. | 1. Turn off `Members can post (fitness and diet scan cards)`.<br>2. Try to share a scan card from the member app.<br>3. Turn it back on. | Member cannot post while it is off. Staff can still post. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-14` | Turn Off Community | Live / Derived | Agreed test window; member-app test account. | 1. Turn off `Enable community`.<br>2. Check `/members/community` and the member app.<br>3. Turn it back on. | Community is unavailable while off. Existing posts are still there when it is turned back on. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-15` | Script and Emoji in Public Content | Derived | Test post, badge, and draft offer. | 1. Use `<script>alert(1)</script>` and `Gym 🏋️ & Fitness'` as titles. | Text shows exactly as typed. No script runs. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-16` | Rapid Double-Click When Posting | Derived | `New post` dialog is filled. | 1. Click the save button several times rapidly. | Only one post is created. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Known Defects & Limitations

Recorded in the spec as of `2026-12-30`. Re-check these on each release.

| Item | Current Behavior | Related Test | Fixed? |
| :--- | :--- | :--- | :--- |
| Raw 404 pages | `/messages`, `/campaigns`, `/sms`, and `/whatsapp` show the developer error page. | `TC-MKT-POS-02`, `TC-MKT-NEG-02`, `TC-MKT-NEG-05` | - [ ] |
| No share link in the editor | `/public-profile` shows no preview or public URL. | `TC-MKT-EDGE-05` | - [ ] |
| Public page glitch | Logo and cover display incorrectly on the first load. | `TC-MKT-EDGE-06` | - [ ] |
| Offers not linked | `/offers` can only be opened by typing the URL. | `TC-MKT-EDGE-07` | - [ ] |
| Coupons need `Max` | Page is gated, but POS still shows `Coupon code` on `Growth Plan` (see checklist 07). | `TC-MKT-NEG-04` | - [ ] |
| Bulk messaging not built | Campaigns, SMS, and WhatsApp are placeholders only. There is no email marketing. | `TC-MKT-POS-02`, `TC-MKT-NEG-02`, `TC-MKT-EDGE-02` | - [ ] |
| Offers do not expire | Only a label is shown; the stored status does not change (legacy code reference). | `TC-MKT-EDGE-10` | - [ ] |
| No referral program | Referral fields exist but there is no screen for them (legacy code reference). | — | - [ ] |

### Open Questions for the Product Team
1. **Coupons:** What are the coupon fields and rules (code format, uniqueness, usage limit, expiry, percentage or flat)? Which test branch has the `Max` plan? The spec covers only the plan gate. (`TC-MKT-POS-01`, `POS-03`, `NEG-01`, `NEG-03`, `EDGE-01`)
2. **Stale form banner:** Chapter 14 places the warning on `/public-profile`. Chapter 04 places it on `/lead-settings`. Should it appear on both? (`TC-MKT-EDGE-03`)
3. **Campaigns on `Max`:** `/pricing` advertises marketing campaigns and SMS, but the feature does not exist. Is it planned, or should the text change? (`TC-MKT-POS-02`, `POS-22`)
4. **Post rules and wording:** Are `Title` and body both required? What are the approved messages for posts, badges, offers, and social links? (`TC-MKT-NEG-06`, `NEG-07`, `NEG-14`, `NEG-15`)
5. **Post actions:** What does the `more` menu on a post contain, and how is a `Reported` post handled? (`TC-MKT-POS-08`)
6. **Unpublished profile:** What should a visitor see when the profile is unpublished? (`TC-MKT-EDGE-04`)
7. **Community access:** Do `Manager`, `Receptionist`, and `Trainer` get access by default, or only through `Staff with access`? (`TC-MKT-POS-11`, `NEG-12`)

---

## 5. Playwright Automation Guidelines: Marketing

### Current state
- There are no marketing specs in this repository.
- There are no page objects for Community, Community settings, Business Profile, or Offers.
- `pages/PaymentsPage.js` can switch to the Coupons view, but no test checks that page or its plan gate.
- `tests/data/permissions-matrix.js` has no flags for Community, Offers, Coupons, or Business Profile.

### Guidelines
1. **Page objects:** Add `CommunityPage.js`, `CommunitySettingsPage.js`, `PublicProfilePage.js`, and `OffersPage.js` when automating these flows. Extend `BasePage`.
2. **Public pages:** Test the share page in a fresh context with no session. It is on a different domain, so use the full URL.
3. **Plan gate:** Check the branch's plan before asserting `TC-MKT-NEG-04`. Use `BranchPage.ensureBranch()` to select the branch.
4. **Shared settings:** Do not automate `Unpublish`, `Enable community`, or `Members can post` on the shared workspace. Test them manually in an agreed window.
5. **Real notifications:** Automate offers only up to `Save Draft` unless the branch has test members only.
6. **404 checks:** Assert that module content is missing. Do not assert the developer error text, which should change when the defect is fixed.
7. **Session reuse:** Use `authenticateSession()` from `tests/support/auth-helper.js`.

### Suggested automation order
1. `TC-MKT-POS-02`, `NEG-02`, `NEG-04`, `NEG-05`, `NEG-10`, `EDGE-07` — routes and plan gate
2. `TC-MKT-POS-05`, `POS-10`, `POS-13`, `POS-16`, `POS-18`, `NEG-06` — page content without saving data
3. `TC-MKT-POS-06`, `POS-12`, `POS-19` — create flows with cleanup

### Execution Commands
```bash
# Refresh saved sessions for all roles (signs in only where no cached session exists)
npx playwright test tests/auth.setup.js --project=setup
```

> There is no marketing test to run yet. Once a spec is added under `tests/`, run it by its path with `--project=all-branches`.
