# 14 — Marketing Manual & Automation QA Checklist

This checklist translates the ScoreFit Marketing & Promotions business specification (`docs/business-specification/14-marketing.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/marketing`, `/marketing/campaigns`, `/marketing/coupons`
- **Coverage**: Discount Coupon Lifecycle, Campaign Broadcasts (SMS, Email, Push), Target Audience Segmentation, Usage Limit Enforcement, and Campaign ROI Analytics.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify coupon creation, broadcast scheduling, member segmentation, and analytics tracking.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-POS-01` | Create Discount Coupon (Percentage / Flat) | Admin on `/marketing/coupons`. | 1. Click "Add Coupon".<br>2. Set Code (`SUMMER20`), Discount (20%), Max Uses (100), Expiry (30 days).<br>3. Save. | Coupon created successfully and becomes usable at POS checkout. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-02` | Create Broadcast Campaign (SMS / Email) | Marketing credits available. | 1. Click "New Campaign".<br>2. Select Audience: `Members Expiring in 7 Days`.<br>3. Compose message template and schedule dispatch. | Campaign queued; target audience count calculates accurately; dispatch executes at scheduled time. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-03` | Coupon Usage Limit Tracking | Coupon with `maxUses = 10`. | 1. Redeem coupon on 10 separate POS checkouts. | Usage counter increments to 10/10; status automatically changes to `exhausted`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-POS-04` | Campaign Performance Analytics | Completed campaign exists. | 1. Open Campaign Report.<br>2. View Sent, Delivered, Clicked, and Converted metrics. | Metrics display accurately in conversion funnel chart. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Constraints)

**Goal:** Prevent duplicate coupon codes, expired coupon usage, and broadcasts without credits.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-NEG-01` | Duplicate Coupon Code Creation | Coupon `SAVE10` already exists. | 1. Attempt to create another coupon with code `SAVE10`. | System blocks creation: `"A coupon with this code already exists."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-02` | Broadcast Dispatch with Insufficient SMS Credits | SMS balance = 0. | 1. Attempt to dispatch SMS campaign to 500 members. | System blocks dispatch with warning: `"Insufficient SMS credits. Please top up."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-NEG-03` | Invalid Coupon Expiry Date | Navigated to Add Coupon modal. | 1. Set expiry date to yesterday.<br>2. Submit form. | Validation error: `"Expiry date must be in the future."` | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify concurrent coupon redemptions on last available use and large audience batch dispatches.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MKT-EDGE-01` | Concurrent Checkout on Last Available Coupon Use | Coupon has 1 use remaining. | 1. Two cashiers apply coupon simultaneously at POS terminals. | First checkout succeeds; second checkout alerts `"Coupon usage limit has been reached."` | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-MKT-EDGE-02` | Large Broadcast Dispatch (10,000 Recipients) | Tenant with 10k members. | 1. Trigger bulk email broadcast. | Cloud Function processes in chunks of 500 without memory overflow or timeout. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Marketing

1. **Page Objects:** `CouponsPage.js` and `CampaignsPage.js`.
2. **Coupon Redemption Testing:** Link coupon creation directly to `TC-POS-POS-02` POS checkout automation.
