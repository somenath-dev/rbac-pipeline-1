# 14 — Marketing

> **Live UI Audit:** Verified `2026-12-30` on `https://scorefit-dev.web.app/` (Workspace: `Demogym`, Branch: `Main Branch` / ID `main`, Plan: `Growth Plan`, Role: `Admin`).
>
> **Note on backend references:** Firestore paths, Zod schemas, Cloud Functions, triggers, security rules, and source file references preserved from the prior specification are labeled *(legacy code reference — not directly observable in browser UI)*.

## 1. Module Overview

### Purpose

Promotion, community, and acquisition surfaces in ScoreFit. Unlike the earlier spec where Community was marked "Coming soon", **Community is now LIVE** under `/members/community` (configured at `/community-settings`), alongside two **NEW acquisition/marketing surfaces**: **Public Events** (`/calendar/public-events`) and **Business Profile** (`/public-profile`). **Offers** (`/offers`) remains live (unlinked from sidebar & `/setup`), and **Coupons** (`/payments-workspace/coupons`) exists separately gated to `Max` plan. Bulk messaging (`Campaigns`, `SMS`, `WhatsApp Business`) remains unimplemented (`404` routes / `Coming soon` placeholders).

### Scope

- **Community (LIVE):** `/members/community` (`Posts` and `Community Members`) + `/community-settings` (settings & `Badges`). *(Legacy `/messages` returns 404 Not Found.)*
- **Public Events (NEW):** `/calendar/public-events` — competitions/shows on `score.fit` (detailed in chapter 20).
- **Business Profile (NEW):** `/public-profile` — public gym mini-site and QR share landing page (`scorefit-website-dev.web.app/share?...`).
- **Offers (live, unlinked):** `/offers` — percentage-only discounts for `Membership Plans` / `Session Packs`.
- **Coupons (separate, Max plan):** `/payments-workspace/coupons`.
- **Lead 1:1 outreach & QR acquisition:** WhatsApp/call deep links *(legacy code reference)* and QR acquisition.
- **Bulk Campaigns / SMS / WhatsApp Business:** Unimplemented; legacy routes `/campaigns`, `/sms`, `/whatsapp` return raw React Router **404 Not Found**.

### Business Objectives

- Build member engagement via community posts, scan cards, and badges.
- Acquire leads via public gym mini-site, QR codes, and public events.
- Promote discounted bundles via Offers and Coupons.

### Responsibilities

- Manage community posts, member access, and badges.
- Publish public gym profile, public events, and promotional offers.
- *(Planned)* Bulk messaging APIs (MSG91 / Twilio / Wati) and WhatsApp Business plugin.

---

## 2. Business Concepts

| Concept                       | Definition |
| ----------------------------- | ---------- |
| **Community post / space**    | Live feed at `/members/community` supporting `Announcements`, `Fitness scores`, `Meal scans`, `Pushup challenges`, `Activities`, `Training sessions`, and `Reported` posts, plus pinning and images. *(Legacy `.../communityMessages/{id}` chat model — not directly observable in browser UI.)* |
| **Community badge**           | Configurable reward at `/community-settings` (`Title`, `Description`, 8 colors, 5 patterns, 16 icons). |
| **Public Event**              | Competition/show listed on `score.fit` (`https://scorefit-website-dev.web.app/events/...`) with QR codes, public registration, approvals, and check-in pass codes. (See chapter 20.) |
| **Business Profile**          | Public gym mini-site configured at `/public-profile` (branding, social links, toggles for plans/enquiry form). |
| **Offer**                     | Percentage-only promotional bundle of `Membership Plans` / `Session Packs` at `/offers` (unlinked from sidebar & `/setup`). |
| **Coupon**                    | Separate discount entity at `/payments-workspace/coupons` (gated to `Max` plan). |
| **Campaign / SMS / WhatsApp** | Unimplemented features; legacy routes return **404**; placeholders in `/tenant-settings` and `/plugins`. |
| **Lead outreach**             | 1:1 `wa.me` deep link + call from Leads UI *(legacy code reference — not directly observable in browser UI)*. |
| **QR acquisition**            | Public/app QR → `verifyQrScan` → lead creation *(legacy code reference — not directly observable in browser UI)*. |
| **Referral**                  | Lead schema fields/source enum only — no program *(legacy code reference — not directly observable in browser UI)*. |

---

## 3. Actors

| Actor                                | Responsibilities / Permissions |
| ------------------------------------ | ------------------------------ |
| **Admin (live tested)**              | Manage Community (`/members/community`, `/community-settings`), Public Events, Business Profile, and Offers on `Growth Plan`. `Coupons` gated to `Max` plan. |
| **Staff with community access**      | Configured in `/community-settings` under `Give staff access` (`Staff with access` up to **50**). |
| **Staff with `offers:*`**            | Create/publish offers *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with `communityMessages:*`** | Read/write community messages *(legacy code reference — not directly observable in browser UI)*. |
| **Staff with leads access**          | 1:1 outreach to leads *(legacy code reference — not directly observable in browser UI)*. |
| **Member-app user**                  | Read/post community cards when `Members can post` is enabled. *(Legacy rule: own `senderType: 'member'`.)* |
| **Anonymous visitor**                | View published public profile (`scorefit-website-dev.web.app/share?...`), public events, and public offers. |
| **Super Admin**                      | Full access *(legacy code reference — not directly observable in browser UI)*. |

---

## 4. Entry Points

| Entry point                                        | Type         | Live Behavior / Notes |
| -------------------------------------------------- | ------------ | --------------------- |
| `/members/community`                               | Route        | **LIVE:** Sub-tabs `Posts` and `Community Members`. |
| `/community-settings`                              | Route        | **LIVE:** Community toggles, staff access (up to 50), and `Badges`. |
| `/calendar/public-events`                          | Route        | **NEW:** Public Events management (public URLs under `https://scorefit-website-dev.web.app/events/...`; detail in chapter 20). |
| `/public-profile`                                  | Route        | **NEW:** Business Profile mini-site editor. *(No preview/share URL shown on this page itself.)* |
| `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main` | Public URL | QR share landing page rendering plan browsing & enquiry form. *(Logo/cover visual glitch observed on initial load.)* |
| `/offers`                                          | Route        | **Live (unlinked from sidebar & `/setup`):** 0 rows observed; `Add Offer` dialog. |
| `/payments-workspace/coupons`                      | Route        | Separate Coupons module (gated to `Max` plan). |
| `/messages`                                        | Legacy route | Returns raw React Router **404 Not Found**. |
| `/campaigns`, `/sms`, `/whatsapp`                  | Legacy routes | Return raw React Router **404 Not Found**. |
| `/tenant-settings`                                 | Route        | Contains `Bulk Messaging APIs (Coming Soon)` placeholder (MSG91 / Twilio / Wati). |
| `/plugins`                                         | Route        | Lists `WhatsApp Business` plugin as **`Coming soon`**. |
| `/p/:tenantId/offers/:offerId` (`PublicOfferPage`) | Public route | View offer + QR *(legacy code reference — not directly observable in browser UI)*. |
| `/p/:tenantId/checkin` (`PublicCheckinPage`)       | Public route | Acquisition/app deep link *(legacy code reference — not directly observable in browser UI)*. |
| `onOfferWritten` / `verifyQrScan` / `sendCommunityMessage` | Backend | Triggers / callables *(legacy code reference — not directly observable in browser UI)*. |

---

## 5. Features

### 5.1 Community (`/members/community` & `/community-settings` — LIVE)

- **`Posts` sub-tab:**
  - `New post` dialog: `Image (optional)`, `Title`, body (`0/1000` character counter).
  - Filter options: `All posts`, `Announcements`, `Fitness scores`, `Meal scans`, `Pushup challenges`, `Activities`, `Training sessions`, `Reported`.
  - Post actions: `Pin to the top of the app`, `more`.
- **`Community Members` sub-tab:**
  - Observed empty state with `Invite members` action.
- **`/community-settings`:**
  - `Enable community` toggle
  - `Give staff access` (`Staff with access` up to **50**)
  - `Members can post (fitness and diet scan cards)` toggle
  - **`Badges`:** `Create badge` with `Title`, `Description`, **8 colors**, **5 patterns**, and **16 icons**.

### 5.2 Public Events (`/calendar/public-events` — NEW)

- Competitions and shows published on `score.fit` (`https://scorefit-website-dev.web.app/events/...`).
- Includes QR codes, public registration, approvals, and check-in pass codes.
- *(Full specification in chapter 20.)*

### 5.3 Business Profile (`/public-profile` — NEW)

- Public gym mini-site configuration:
  - Cover photo
  - Accent / secondary colors
  - Instagram / Facebook URLs
  - Toggles for membership plans, session plans, and public enquiry form
  - `Unpublish` / `Publish again` actions
- Shows warning banner when `/lead-settings` changed after the last publish.
- **UI gap:** No preview or share URL is displayed on `/public-profile` itself.
- **Verified public QR share page:** `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main` renders plan browsing and enquiry form *(observed logo/cover visual glitch on initial load)*.

### 5.4 Promotional Offers (`/offers` — live, unlinked)

- Unlinked from sidebar and `/setup`; live workspace showed `0` rows.
- `Add Offer` dialog: percentage-only discount, `Membership Plans` / `Session Packs` items, `Save Draft`, `Publish`.
- *(Legacy code reference — not directly observable in browser UI)* Publish sets `status: public`, copies gym snapshot, opens share dialog (link + QR), and triggers `OFFER_PUBLISHED` push.

### 5.5 Coupons (`/payments-workspace/coupons`)

- Separate promotional code module gated to **`Max` plan**.

### 5.6 Bulk Messaging / SMS / WhatsApp

- `/campaigns`, `/sms`, `/whatsapp` return raw **404 Not Found**.
- `/tenant-settings`: `Bulk Messaging APIs (Coming Soon)` placeholder (MSG91 / Twilio / Wati).
- `/plugins`: `WhatsApp Business` plugin listed as `Coming soon`.
- **SMS quotas per `/pricing`:**
  - `Free`: `0` (add-on ready)
  - `Basic`: `100/period`
  - `Growth`: `500/period`
  - `Max`: `unlimited`
  - *(Legacy `workspaceTiers.ts` listed `free 0, basic 100, growth 500, business 2000, enterprise unlimited` — not enforced.)*

### 5.7 Lead 1:1 Outreach & QR Acquisition *(legacy code reference — not directly observable in browser UI)*

- WhatsApp (`wa.me`) and call deep links from `LeadsPage`/`LeadViewPage`; WhatsApp logs follow-up (`type: 'whatsapp'`).
- Member-app QR scan → `verifyQrScan` creates lead (`source: 'member_app_qr'`) + `LEAD_HOT_ASSIGNED` staff push when no member match.

---

## 6. Business Workflows

### 6.1 Publish community post (primary — LIVE)

1. Staff opens `/members/community` → `Posts` → `New post`.
2. Uploads optional image, enters `Title` and body (`0/1000`), saves.
3. Optionally pins via `Pin to the top of the app` or manages via `more`.

### 6.2 Configure & publish Business Profile (primary — NEW)

1. Staff edits cover photo, colors, social URLs, and toggles on `/public-profile`.
2. Clicks `Publish again` (or `Unpublish`). If `/lead-settings` changes later, a warning banner alerts staff to republish.
3. Visitors access plans and enquiry form via the QR share URL (`https://scorefit-website-dev.web.app/share?type=join&tenantId=...&branchId=...`).

### 6.3 Publish offer (alternate)

1. Staff opens `/offers` → `Add Offer`, picks `Membership Plans` / `Session Packs` items and percentage discount, clicks `Save Draft` or `Publish`.
2. *(Legacy code reference — not directly observable in browser UI)* `onOfferWritten` pushes `OFFER_PUBLISHED` to branch members with `uid`.

### 6.4 QR acquisition & lead outreach *(legacy code reference — not directly observable in browser UI)*

1. Member app scans gym QR (`fitzo://join`); `verifyQrScan` links member or creates lead + `LEAD_HOT_ASSIGNED` push.
2. Staff clicks WhatsApp/call on a lead to open external app and log follow-up.

### 6.5 State Diagram — Offer

```text
draft --publish (≥1 item)--> public
public -- validTill passed --> [client "Expired" chip only; legacy status unchanged]
```

---

## 7. Business Rules

| #     | Rule                                                                                                            | Source / Verification |
| ----- | --------------------------------------------------------------------------------------------------------------- | --------------------- |
| BR-1  | Offer price = `round(currentPrice*(1-pct/100))`; publish needs ≥1 item. Percentage-only confirmed in live `Add Offer`. | Live UI (`2026-12-30`); *(legacy: `OffersPage.tsx`, `OfferItemsField.tsx`)* |
| BR-2  | Public offers readable unauthenticated when `status==public`. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules:680-685`)* |
| BR-3  | Offer publish pushes `OFFER_PUBLISHED` to branch members. | *(Legacy code reference — not directly observable in browser UI: `offerTriggers.ts:29-66`)* |
| BR-4  | `OFFER_EXPIRING` type defined but never sent. | *(Legacy code reference — not directly observable in browser UI: `notificationTypes.ts:37`)* |
| BR-5  | Community message: gym `senderType` via staff perm; member-app user may create only own `senderType: 'member'`. | *(Legacy code reference — not directly observable in browser UI: `firestore.rules:1136-1141`)* |
| BR-6  | No push notification on community message. | *(Legacy code reference — not directly observable in browser UI)* |
| BR-7  | Lead WhatsApp normalizes phone to `91`-prefixed and logs follow-up. | *(Legacy code reference — not directly observable in browser UI: `LeadsPage.tsx:90-113`)* |
| BR-8  | QR scan with no member match creates lead + staff push. | *(Legacy code reference — not directly observable in browser UI: `verifyQrScan.ts:255-290`)* |
| BR-9  | Offers accessible on `Growth Plan`; `Coupons` gated to `Max` plan. | Live UI (`2026-12-30`) |
| BR-10 | `/offers` UI gates on `ServiceOffers`, not `MarketingOffers` (duplicate feature). | *(Legacy code reference — not directly observable in browser UI: `OffersPage.tsx:293`)* |
| BR-11 | `/community-settings` limits `Staff with access` to **50**. | Live UI (`2026-12-30`) |
| BR-12 | `/public-profile` displays a warning banner when `/lead-settings` changed after the last publish. | Live UI (`2026-12-30`) |

---

## 8. Validation Rules

### Live UI & Legacy Zod

- **Live `New post`:** Body limited to `1000` characters (`0/1000` counter).
- **Live `Create badge`:** `Title`, `Description`, 8 colors, 5 patterns, 16 icons.
- *(Legacy code reference — not directly observable in browser UI)* `OfferSchema`: name, percentage 0–100, validTill, status enum, items.
- *(Legacy code reference — not directly observable in browser UI)* `CommunityMessageSchema`: `senderId`, `senderType` ('gym'), `senderName`, `text`, `tenantId`.

### Server & Firestore Rules *(legacy code reference — not directly observable in browser UI)*

- `verifyQrScan`: tenant/branch validity, phone presence.
- `sendCommunityMessage`: writes message doc.

| Collection                    | Read                                 | Write |
| ----------------------------- | ------------------------------------ | ----- |
| offers (680-685)              | `offers:read` or anonymous if public | `offers:write` |
| communityMessages (1136-1141) | staff perm or app-user active gym    | staff `communityMessages:write`; member-app own `senderType: 'member'` |
| leads (693-700)               | staff only                           | staff (QR leads via Admin SDK) |

---

## 9. Permission Matrix

| Operation               | Staff | Member-app | Anonymous | Super Admin *(legacy)* |
| ----------------------- | ----- | ---------- | --------- | ---------------------- |
| Manage community (`/members/community`, `/community-settings`) | Staff granted access (up to 50) / Admin | Read/post cards if enabled | ❌ | ✅ |
| Manage public profile / public events | Admin (live tested) | — | View published public pages | ✅ |
| Manage offers (`/offers`) | Admin (live tested) / `offers:*` *(legacy)* | ❌ | ❌ | ✅ |
| Manage coupons (`/payments-workspace/coupons`) | Gated to **`Max` plan** | ❌ | ❌ | ✅ |
| View public offer       | — | — | ✅ (if public, *legacy*) | ✅ |
| Lead outreach           | leads access *(legacy)* | ❌ | ❌ | ✅ |

---

## 10. State Model

- **Community post:** Live feed items (filterable by type and `Reported`), pinnable.
- **Business Profile:** Published / Unpublished (`Unpublish` / `Publish again`); tracks stale state vs `/lead-settings`.
- **Offer:** `draft → public` (`expired` enum unused *(legacy code ref)*; see `05`).
- **Campaigns / SMS / WhatsApp:** No entities (404 routes / `Coming soon` placeholders).

---

## 11. Data Model *(legacy code reference — not directly observable in browser UI)*

- **`.../offers/{id}`:** See `05` (name, percentage, validTill, status, gym snapshot, items).
- **`.../communityMessages/{id}`:** `senderId`, `senderType` ('gym'), `senderName`, `text`, `tenantId`, `createdAt`. `.passthrough()`.
- **Tenant chat config (`tenants/{id}`):** `communityChatEnabled` (default false), `communityChatMode` ('open'/'broadcast', default 'open'). *(Live UI now configures community at `/community-settings`.)*
- **Lead referral fields (`05`/`04` schema):** `referredByMemberId?`, `referredByName?` — schema only, no capture UI.

### Relationships

- Offer items → plans/session-plans (`05`).
- Community messages/posts ↔ member-app users (`appusers.activeGym`).
- QR lead → leads (`04`).

---

## 12. Business Calculations

### 12.1 Offer price

`offerPrice = round(currentPrice*(1-clamp(pct,0,100)/100))` *(legacy code reference — not directly observable in browser UI; see `05`)*.

### 12.2 SMS quota (per `/pricing`, live verified)

| Plan | Live `/pricing` Quota | Legacy `workspaceTiers.ts` *(not enforced)* |
| ---- | --------------------- | ------------------------------------------- |
| `Free` | `0` (add-on ready) | `0` |
| `Basic` | `100/period` | `100` |
| `Growth` | `500/period` | `500` |
| `Business` | *(not listed)* | `2000` |
| `Max` / `Enterprise` | `unlimited` (`Max`) | `unlimited` (`Enterprise`) |

---

## 13. Side Effects

| Operation            | Side effects |
| -------------------- | ------------ |
| Offer publish        | `OFFER_PUBLISHED` push to branch members *(legacy code reference)*. |
| QR scan (no match)   | Lead created + `LEAD_HOT_ASSIGNED` staff push *(legacy code reference)*. |
| Lead WhatsApp action | Follow-up activity logged *(legacy code reference)*. |
| `/lead-settings` change | Triggers stale-publish warning banner on `/public-profile` (live verified). |

---

## 14. Dependencies

**Upstream:** Plans/Session-plans (`05`, offer items & public profile toggles), Tenant (gym snapshot, tier), Leads (`04` & `/lead-settings`).

**Downstream:**

- **Leads (`04`):** QR/public-profile enquiries, outreach logging.
- **Notifications (`17`):** offer/lead pushes *(legacy code reference)*.
- **Members:** community posts/badges, offer-public recipients.
- **Public Events (`20`):** `/calendar/public-events`.

---

## 15. Failure Conditions

| Scenario                        | Behavior |
| ------------------------------- | -------- |
| Accessing `/messages`, `/campaigns`, `/sms`, `/whatsapp` | Raw React Router **404 Not Found**. |
| Accessing `/payments-workspace/coupons` on Growth Plan | Gated to **`Max` plan**. |
| Publish offer with no items     | Publish disabled *(legacy code reference)*. |
| QR invalid tenant/branch        | `TENANT_INVALID`/`BRANCH_INVALID` *(legacy code reference)*. |
| QR without phone                | `PHONE_REQUIRED` *(legacy code reference)*. |
| Member posts non-member message | Rule denies *(legacy code reference)*. |

---

## 16. Edge Cases

- **`/public-profile` missing share URL:** Page offers editing and `Unpublish`/`Publish again` but does not display a preview/share link itself.
- **Public share page visual glitch:** `https://scorefit-website-dev.web.app/share?type=join&tenantId=demogym&branchId=main` exhibited a logo/cover visual glitch on initial load.
- **Offers unlinked:** `/offers` still works directly but is not linked from the sidebar or `/setup`.
- **Offers duplicate feature:** *(Legacy code reference)* appears in both Marketing (`MarketingOffers`) and Plans (`ServiceOffers`); UI gate uses `ServiceOffers`.
- **Referral fields unused:** *(Legacy code reference)* no capture UI.
- **SMS quota cosmetic:** No active bulk SMS send flow in live UI.

---

## 17. External Integrations

| Integration                      | Purpose                  | Status |
| -------------------------------- | ------------------------ | ------ |
| `scorefit-website-dev.web.app`   | Public share mini-site & Public Events (`score.fit`) | Live |
| FCM                              | Offer/lead pushes        | Live *(legacy code reference)* |
| `wa.me` deep links               | 1:1 lead/member outreach | Live (link only, *legacy code reference*) |
| QR codes + Fitzo app             | Acquisition              | Live *(legacy code reference)* |
| MSG91 / Twilio / Wati bulk messaging | Campaigns / SMS / WhatsApp | Placeholder (`Coming Soon` in `/tenant-settings`) |
| WhatsApp Business plugin         | WhatsApp integration     | Placeholder (`Coming soon` in `/plugins`) |

---

## 18. Known Functional Limitations

| Item                           | Status | Evidence |
| ------------------------------ | ------ | -------- |
| Community UI (`/members/community`, `/community-settings`) | **NOW LIVE** | Replaces legacy `/messages` placeholder (now 404). |
| Public Events (`/calendar/public-events`) | **NEW — LIVE** | Chapter 20. |
| Business Profile (`/public-profile`) | **LIVE (minor gaps)** | No preview/share URL on editor page; initial logo/cover glitch on `/share?...`. |
| Offers (`/offers`) navigation  | **Unlinked** | Live (0 rows) but missing from sidebar & `/setup`. |
| Coupons (`/payments-workspace/coupons`) | **Plan-gated** | Restricted to `Max` plan. |
| Campaigns / SMS / WhatsApp routes | **404 Not Found** | `/campaigns`, `/sms`, `/whatsapp`, `/messages` return raw React Router 404. |
| Bulk Messaging APIs            | **Placeholder** | `Bulk Messaging APIs (Coming Soon)` in `/tenant-settings`. |
| WhatsApp Business plugin       | **Placeholder** | `Coming soon` in `/plugins`. |
| Email marketing                | **Not implemented** *(legacy code ref)* | No senders. |
| Referral program               | **Schema only** *(legacy code ref)* | Fields/source enum, no UI. |
| `OFFER_EXPIRING` notification  | **Defined, unused** *(legacy code ref)* | `notificationTypes.ts`. |

---

## 19. Traceability *(legacy code reference — not directly observable in browser UI)*

| Behavior                | Implementation |
| ----------------------- | -------------- |
| Marketing module config | `src/configs/modules.ts:50-59`, `features.ts:205-250` |
| Offers                  | `src/features/offers/**` (see `05`), `functions/src/triggers/offerTriggers.ts` |
| Community messages      | `src/features/community/{model/schema.ts,communityService.ts,components/MessagesPage.tsx}`, `src/components/{CommunityBroadcastComposer,CommunityChatSettings}.tsx`, `functions/src/sendCommunityMessage.ts` |
| Lead outreach           | `src/features/leads/components/{LeadsPage,LeadViewPage}.tsx` |
| QR acquisition          | `functions/src/verifyQrScan.ts`, `PublicCheckinPage.tsx` |
| Chat config             | `src/features/tenants/model/schema.ts:36-37` |
| Tier gating             | `src/configs/workspaceTiers.ts` |
| Rules                   | `firestore.rules` (offers 680-685, communityMessages 1136-1141, leads 693-700) |
