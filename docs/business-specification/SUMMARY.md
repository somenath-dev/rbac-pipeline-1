# Product Business Specification

Reverse-engineered from the `fitzocrm` source code (the only source of truth). Each chapter documents the implemented business behavior of one module: overview, actors, features, workflows, business/validation rules, permissions, state/data models, calculations, side effects, dependencies, failure/edge cases, integrations, known limitations, and traceability to code.

## Chapters

| #   | Module                                       | Scope                                                                                                  |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 01  | [Authentication](01-authentication.md)       | Firebase Auth, sessions, invites, custom claims, route guards                                          |
| 02  | [Tenant Management](02-tenant-management.md) | Workspaces, branches, departments, tiers, onboarding                                                   |
| 03  | [Members](03-members.md)                     | Member records, status/entitlement, pause, soft-delete, linking                                        |
| 04  | [Leads](04-leads.md)                         | Lead lifecycle, follow-ups, conversion, urgency, QR capture                                            |
| 05  | [Plans & Services](05-plans-and-services.md) | Plans, services (session-plans), offers, fees; service config fields; optional catalog tags            |
| 06  | [Subscriptions](06-subscriptions.md)         | Membership entitlements, queue, expiry, activation, pause                                              |
| 07  | [Sales & Orders (POS)](07-sales.md)          | Checkout, sellable categories, fulfillment strategy registry, POS category labels, cancel/refund/void  |
| 08  | [Payments](08-payments.md)                   | Payment capture, allocation, refunds, overdue                                                          |
| 09  | [Invoices](09-invoices.md)                   | GST invoices, numbering, tax breakdown, balances                                                       |
| 10  | [Attendance](10-attendance.md)               | Punch logs, biometric, retention analytics                                                             |
| 11  | [Products (Catalog)](11-products.md)         | Products, variants, categories, brands, suppliers                                                      |
| 12  | [Inventory (Stock)](12-inventory.md)         | Balances, movements, purchases, cost/profit, restock                                                   |
| 13  | [Staff & Roles](13-staff-and-roles.md)       | Staff, roles, RBAC permissions, overrides, seat limits                                                 |
| 14  | [Marketing](14-marketing.md)                 | Offers, community messages, lead outreach, QR acquisition                                              |
| 15  | [Reports](15-reports.md)                     | Dashboard, financial, attendance, product reports                                                      |
| 16  | [Settings](16-settings.md)                   | Gym/branch/profile settings, tax/GST, tier, sales & access policy toggle                               |
| 17  | [Notifications](17-notifications.md)         | FCM push, in-app feed, owner mirroring                                                                 |
| 18  | [Integrations](18-integrations.md)           | Firebase, ZKTeco, member app, Gemini, QR, placeholders                                                 |
| 19  | [Facilities](19-facilities.md)               | Facility assets, facility plans, facility bookings, legacy reservations; type providers (locker first) |
| 20  | [Training](20-training.md)                   | Member sessions, redemption, workout charts & assignments                                              |

## Conventions

- **Source of truth:** behavior reflects code; documentation/comments are ignored where they diverge.
- **Implemented vs missing:** each chapter's §18 "Known Functional Limitations" flags not-implemented, partial, dummy/placeholder, or feature-flagged behavior verified from code.
- **Traceability:** each chapter's §19 maps business rules to files (and line numbers where relevant).
- **Business calendar:** date-only logic (subscriptions, sessions, expiry) uses `Asia/Kolkata` unless overridden.
- **Server-owned financial state:** orders, invoices, and payments are written only by Cloud Functions; clients are read-only (order notes excepted).

## Cross-cutting concepts

| Concept                                        | Primary chapter         | Related                              |
| ---------------------------------------------- | ----------------------- | ------------------------------------ |
| Permissions / `pMask` claims                   | 13 Staff & Roles        | 01 Authentication                    |
| Tier gating (`workspacePlan`)                  | 02 Tenant Management    | 16 Settings, all modules             |
| GST / tax invoicing                            | 09 Invoices             | 07 Sales, 16 Settings                |
| Member entitlement derivation                  | 03 Members              | 06 Subscriptions, 20 Training        |
| Member sessions / redemption                   | 20 Training             | 05 Plans, 07 Sales, 10 Attendance    |
| Facilities (plans, bookings, reservations)     | 19 Facilities           | 07 Sales, 03 Members                 |
| Idempotent checkout                            | 07 Sales                | 08 Payments, 09 Invoices             |
| Sellable categories / fulfillment strategies   | 07 Sales                | 05 Plans, 19 Facilities              |
| Access separation (`accessRequiresMembership`) | 03 Members, 16 Settings | 05 Plans, 19 Facilities, 20 Training |
| Catalog tags (POS display/filter only)         | 05 Plans, 07 Sales      | 19 Facilities                        |
| FCM notifications                              | 17 Notifications        | 03, 04, 05, 06, 08                   |
