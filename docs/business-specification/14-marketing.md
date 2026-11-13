# 14 — Marketing

## 1. Module Overview

### Purpose

Promotion and acquisition surfaces: **promotional offers** (live), **community messages** (infra only), and **lead-level 1:1 outreach** (WhatsApp/call deep links + QR acquisition). Bulk campaigns, SMS, WhatsApp Business, email, and referral programs are **placeholders or not implemented**.

### Scope

- Marketing nav module: Offers (live), Campaigns/SMS/WhatsApp (dummy, no routes/pages).
- Community Messages (separate nav module; backend + rules exist, CRM UI is "Coming soon").
- Acquisition: public offer pages + QR, member-app QR → lead.

### Business Objectives

- Promote discounted bundles publicly.
- Capture leads via QR/public pages.
- Enable staff 1:1 member/lead outreach.

### Responsibilities

- Manage and publish offers.
- (Planned) community broadcast and bulk messaging.

> **Implementation note:** Marketing is **thin**. Only Offers is fully shipped. See §18.

---

## 2. Business Concepts

| Concept                       | Definition                                                                              |
| ----------------------------- | --------------------------------------------------------------------------------------- |
| **Offer**                     | Promotional snapshot of plans/session-plans at a discount; public shareable (see `05`). |
| **Community message**         | `.../communityMessages/{id}`: gym↔member chat message; `senderType` gym or member.      |
| **Campaign / SMS / WhatsApp** | Premium nav features marked `dummy` — no implementation.                                |
| **Lead outreach**             | 1:1 `wa.me` deep link + call from Leads UI (logged as follow-up).                       |
| **QR acquisition**            | Public/app QR → `verifyQrScan` → lead creation.                                         |
| **Referral**                  | Lead schema fields/source enum only — no program.                                       |

---

## 3. Actors

| Actor                                | Responsibilities / Permissions                                |
| ------------------------------------ | ------------------------------------------------------------- |
| **Staff with `offers:*`**            | Create/publish offers.                                        |
| **Staff with `communityMessages:*`** | Read/write community messages.                                |
| **Staff with leads access**          | 1:1 outreach to leads.                                        |
| **Member-app user**                  | Read community messages; create own (`senderType: 'member'`). |
| **Anonymous visitor**                | Read public offers.                                           |
| **Super Admin**                      | Full access.                                                  |

---

## 4. Entry Points

| Entry point                                        | Type         | Trigger                                        |
| -------------------------------------------------- | ------------ | ---------------------------------------------- |
| `/offers` (`OffersPage`)                           | Route        | Offer CRUD + publish/share.                    |
| `/p/:tenantId/offers/:offerId` (`PublicOfferPage`) | Public route | View offer + QR.                               |
| `/messages` (`MessagesPage`)                       | Route        | Community messages (placeholder UI).           |
| `/p/:tenantId/checkin` (`PublicCheckinPage`)       | Public route | Acquisition/app deep link.                     |
| Lead WhatsApp/call quick-actions                   | UI           | 1:1 outreach.                                  |
| `onOfferWritten`                                   | Trigger      | Push on offer publish.                         |
| `verifyQrScan`                                     | Callable     | QR → lead + staff push.                        |
| `sendCommunityMessage`                             | Callable     | Write community message (no CRM caller found). |

> Routes `/campaigns`, `/sms`, `/whatsapp` are defined in feature config but **not registered** in the router.

---

## 5. Features

### 5.1 Promotional offers (live)

- **Purpose:** Public discounted bundles.
- **Description:** CRUD offers; publish sets `status: public`, copies gym snapshot, opens share dialog (link + QR); members notified.
- **Preconditions:** `offers:*`; Growth+ tier.
- **Postconditions:** Offer public; readable unauthenticated; `OFFER_PUBLISHED` push.

### 5.2 Community messages (infra only)

- **Purpose:** Gym↔member messaging.
- **Description:** Schema, service, Firestore rules, `sendCommunityMessage` callable, tenant `communityChatEnabled`/`communityChatMode` fields exist. CRM `MessagesPage` is a "Coming soon" placeholder; composer/settings components are orphaned (not wired).
- **Preconditions:** `communityMessages:*` (basic+ tier).
- **Postconditions:** Message persisted (no push notification).

### 5.3 Lead 1:1 outreach (live)

- **Purpose:** Contact leads directly.
- **Description:** WhatsApp (`wa.me`) and call deep links from `LeadsPage`/`LeadViewPage`; WhatsApp logs a follow-up activity (`type: 'whatsapp'`).
- **Postconditions:** External app opens; follow-up recorded.

### 5.4 QR acquisition (live)

- **Purpose:** Convert scans to leads.
- **Description:** Member-app QR scan → `verifyQrScan` creates lead (`source: 'member_app_qr'`) + `LEAD_HOT_ASSIGNED` staff push when no member match.

---

## 6. Business Workflows

### 6.1 Publish offer (primary)

1. Staff builds offer (items + percentage), publishes.
2. `status: public` + gym snapshot; share dialog (link + QR).
3. `onOfferWritten` pushes `OFFER_PUBLISHED` to branch members with `uid`.
4. Public page renders pricing/QR (display only, no checkout).

### 6.2 QR acquisition (alternate)

1. Member app scans gym QR (`fitzo://join`).
2. `verifyQrScan`: member match → link; else create lead + `LEAD_HOT_ASSIGNED` push.

### 6.3 Lead outreach (alternate)

1. Staff clicks WhatsApp/call on a lead.
2. External app opens with prefilled message; follow-up logged.

### 6.4 Community message (infra)

1. (When wired) gym posts broadcast or member posts; doc persisted; no push.

### 6.5 State Diagram — Offer

```
draft --publish (≥1 item)--> public
public -- validTill passed --> [client "Expired" chip only; status unchanged]
```

---

## 7. Business Rules

| #     | Rule                                                                                                            | Source                                  |
| ----- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| BR-1  | Offer price = `round(currentPrice*(1-pct/100))`; publish needs ≥1 item.                                         | `OffersPage.tsx`, `OfferItemsField.tsx` |
| BR-2  | Public offers readable unauthenticated when `status==public`.                                                   | `firestore.rules:680-685`               |
| BR-3  | Offer publish pushes `OFFER_PUBLISHED` to branch members.                                                       | `offerTriggers.ts:29-66`                |
| BR-4  | `OFFER_EXPIRING` type defined but never sent.                                                                   | `notificationTypes.ts:37`               |
| BR-5  | Community message: gym `senderType` via staff perm; member-app user may create only own `senderType: 'member'`. | `firestore.rules:1136-1141`             |
| BR-6  | No push notification on community message.                                                                      | no trigger on `communityMessages`       |
| BR-7  | Lead WhatsApp normalizes phone to `91`-prefixed and logs follow-up.                                             | `LeadsPage.tsx:90-113`                  |
| BR-8  | QR scan with no member match creates lead + staff push.                                                         | `verifyQrScan.ts:255-290`               |
| BR-9  | Offers gated Growth+; community basic+; campaigns business-only (dummy).                                        | `workspaceTiers.ts`                     |
| BR-10 | `/offers` UI gates on `ServiceOffers`, not `MarketingOffers` (duplicate feature).                               | `OffersPage.tsx:293`                    |

---

## 8. Validation Rules

### Client (Zod)

- `OfferSchema`: name, percentage 0–100, validTill, status enum, items.
- `CommunityMessageSchema`: `senderId`, `senderType` ('gym'), `senderName`, `text`, `tenantId`.

### Server

- `verifyQrScan`: tenant/branch validity, phone presence.
- `sendCommunityMessage`: writes message doc.

### Firestore Rules

| Collection                    | Read                                 | Write                                                                  |
| ----------------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| offers (680-685)              | `offers:read` or anonymous if public | `offers:write`                                                         |
| communityMessages (1136-1141) | staff perm or app-user active gym    | staff `communityMessages:write`; member-app own `senderType: 'member'` |
| leads (693-700)               | staff only                           | staff (QR leads via Admin SDK)                                         |

---

## 9. Permission Matrix

| Operation               | Staff                     | Member-app        | Anonymous      | Super Admin |
| ----------------------- | ------------------------- | ----------------- | -------------- | ----------- |
| Manage offers           | `offers:*`                | ❌                | ❌             | ✅          |
| View public offer       | —                         | —                 | ✅ (if public) | ✅          |
| Read community messages | `communityMessages:read`  | ✅ (active gym)   | ❌             | ✅          |
| Post community message  | `communityMessages:write` | ✅ own (`member`) | ❌             | ✅          |
| Lead outreach           | leads access              | ❌                | ❌             | ✅          |

---

## 10. State Model

- **Offer:** `draft → public` (`expired` enum unused; see `05`).
- **Community message:** immutable post (no status).
- **Campaigns/SMS/WhatsApp:** no entities (dummy features).

---

## 11. Data Model

### `.../offers/{id}`

See `05` (name, percentage, validTill, status, gym snapshot, items).

### `.../communityMessages/{id}`

`senderId`, `senderType` ('gym'), `senderName`, `text`, `tenantId`, `createdAt`. `.passthrough()`.

### Tenant chat config (`tenants/{id}`)

`communityChatEnabled` (default false), `communityChatMode` ('open'|'broadcast', default 'open'). Not wired into settings UI.

### Lead referral fields (`05`/`04` schema)

`referredByMemberId?`, `referredByName?` — schema only, no capture UI.

### Relationships

- Offer items → plans/session-plans (`05`).
- Community messages ↔ member-app users (`appusers.activeGym`).
- QR lead → leads (`04`).

---

## 12. Business Calculations

### 12.1 Offer price

`offerPrice = round(currentPrice*(1-clamp(pct,0,100)/100))`. (see `05`)

### 12.2 SMS quota (display only)

Per tier: free 0, basic 100, growth 500, business 2000, enterprise unlimited — **not enforced**. (`workspaceTiers.ts`)

---

## 13. Side Effects

| Operation            | Side effects                                   |
| -------------------- | ---------------------------------------------- |
| Offer publish        | `OFFER_PUBLISHED` push to branch members.      |
| QR scan (no match)   | Lead created + `LEAD_HOT_ASSIGNED` staff push. |
| Lead WhatsApp action | Follow-up activity logged.                     |
| Community message    | Persisted only (no push).                      |

---

## 14. Dependencies

**Upstream:** Plans/Session-plans (`05`, offer items), Tenant (gym snapshot, tier, chat config), Leads (`04`).

**Downstream:**

- **Leads (`04`):** QR-created leads, outreach logging.
- **Notifications (`17`):** offer/lead pushes.
- **Members:** offer-public recipients; community messaging.

---

## 15. Failure Conditions

| Scenario                        | Behavior                             |
| ------------------------------- | ------------------------------------ |
| Publish offer with no items     | Publish disabled.                    |
| QR invalid tenant/branch        | `TENANT_INVALID`/`BRANCH_INVALID`.   |
| QR without phone                | `PHONE_REQUIRED`.                    |
| Member posts non-member message | Rule denies.                         |
| Access campaigns/SMS/WhatsApp   | No route/page (premium placeholder). |

---

## 16. Edge Cases

- **Offers duplicate feature:** appears in both Marketing (`MarketingOffers`) and Plans (`ServiceOffers`); UI gate uses `ServiceOffers`.
- **Community messages shipped halfway:** schema/rules/callable exist; CRM UI placeholder, no push, composer/settings orphaned.
- **`sendCommunityMessage` has no CRM caller.**
- **Referral fields unused:** no capture UI.
- **SMS quota cosmetic:** no send flow.

---

## 17. External Integrations

| Integration                      | Purpose                  | Status                      |
| -------------------------------- | ------------------------ | --------------------------- |
| FCM                              | Offer/lead pushes        | Live                        |
| `wa.me` deep links               | 1:1 lead/member outreach | Live (link only)            |
| QR codes + Fitzo app             | Acquisition              | Live                        |
| MSG91/Twilio/Wati bulk messaging | Campaigns/SMS/WhatsApp   | Placeholder ("Coming Soon") |
| Email/SMS providers              | —                        | Not implemented             |

---

## 18. Known Functional Limitations

| Item                           | Status              | Evidence                                   |
| ------------------------------ | ------------------- | ------------------------------------------ |
| Campaigns                      | **Dummy**           | Feature `status: 'dummy'`, no route/page.  |
| SMS marketing                  | **Dummy**           | No provider, quota not enforced.           |
| WhatsApp Business API          | **Dummy**           | Only `wa.me` links.                        |
| Email marketing                | **Not implemented** | No senders.                                |
| Referral program               | **Schema only**     | Fields/source enum, no UI.                 |
| Community messages UI          | **Placeholder**     | "Coming soon"; orphaned composer/settings. |
| Community message push         | **Not implemented** | No trigger.                                |
| `OFFER_EXPIRING` notification  | **Defined, unused** | `notificationTypes.ts`.                    |
| Bulk messaging API key storage | **Placeholder**     | `TenantSettingsPage.tsx:1022-1028`.        |

---

## 19. Traceability

| Behavior                | Implementation                                                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Marketing module config | `src/configs/modules.ts:50-59`, `features.ts:205-250`                                                                                                                                                        |
| Offers                  | `src/features/offers/**` (see `05`), `functions/src/triggers/offerTriggers.ts`                                                                                                                               |
| Community messages      | `src/features/community/{model/schema.ts,communityService.ts,components/MessagesPage.tsx}`, `src/components/{CommunityBroadcastComposer,CommunityChatSettings}.tsx`, `functions/src/sendCommunityMessage.ts` |
| Lead outreach           | `src/features/leads/components/{LeadsPage,LeadViewPage}.tsx`                                                                                                                                                 |
| QR acquisition          | `functions/src/verifyQrScan.ts`, `PublicCheckinPage.tsx`                                                                                                                                                     |
| Chat config             | `src/features/tenants/model/schema.ts:36-37`                                                                                                                                                                 |
| Tier gating             | `src/configs/workspaceTiers.ts`                                                                                                                                                                              |
| Rules                   | `firestore.rules` (offers 680-685, communityMessages 1136-1141, leads 693-700)                                                                                                                               |
