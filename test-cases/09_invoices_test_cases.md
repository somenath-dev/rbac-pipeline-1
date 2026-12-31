# 09 — Invoices: Manual Test Cases

Step-by-step manual test cases for the ScoreFit invoice preview, printing, WhatsApp sharing, GST, and invoice settings. IDs match the [checklist](../final-checklist/09_invoices_checklist.md). `RBAC`, `BND`, and `NEW` cases were added here.

- **Application:** `https://scorefit-dev.web.app`
- **Checked against the live app on:** 1 January 2027
- **Branches:** `Main Branch`, `max branch`, `basic branch`

## 1. Summary

| Class | Cases | Automated | Partly automated | Manual only |
| :--- | ---: | ---: | ---: | ---: |
| Critical | 17 | 13 | 0 | 4 |
| High | 14 | 5 | 2 | 7 |
| Medium | 8 | 4 | 1 | 3 |
| Low | 2 | 1 | 1 | 0 |
| Boundary | 7 | 5 | 0 | 2 |
| **Total** | **48** | **28** | **4** | **16** |

| Class | Meaning | When to run |
| :--- | :--- | :--- |
| Critical | Access, money, or the main job of the page. A failure blocks the release. | Every build |
| High | Important function with no easy way around it. | Every release |
| Medium | Secondary function or error handling. | Every release, if time allows |
| Low | Text, layout, or rare input. | Major releases |
| Boundary | Values at and just past a limit. | When the form or rule changes |

## 2. RBAC matrix

Same result in all 3 branches. ✅ full access · 👁️ view only · ❌ no access

| Page or action | Admin | Manager | Receptionist | Trainer | Test |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Sales orders (`/sales/orders`) | ✅ | ✅ | ✅ | ❌ | RBAC-01 to 04 |
| Open the invoice preview | ✅ | ✅ | ✅ | ❌ | RBAC-01 to 04 |
| Payments (`/payments-workspace/payments`) | ✅ | ✅ | ✅ | ❌ | RBAC-01 to 04 |
| Print and WhatsApp | ✅ | ✅ | ✅ | ❌ | POS-02, POS-03 |
| Edit an issued invoice | ❌ | ❌ | ❌ | ❌ | NEG-01 |
| Invoice settings (`/tenant-settings`) | ✅ | ✅ | ❌ | ❌ | RBAC-01 to 04 |
| ScoreFit billing (`/billing-invoice`) | ✅ | ❌ | ❌ | ❌ | RBAC-01 to 04 |

Trainer is moved from `/sales/orders` to `/sales/memberships`. The other blocked pages show `You don’t have access to this page`.

Sources: the app’s own `Staff → Roles` page and a check with each role’s login. The automated tests read the same rules from [`permissions-matrix.js`](../tests/data/permissions-matrix.js). If access changes, update both.

## 3. Before you start

- On `/sales/orders` and `/payments-workspace/payments`, select `All time` first. The default is `This month`, which can be empty.
- `/tenant-settings` changes the whole workspace. Do not click `Save Changes` on `Demogym`.
- Run GST tests in a separate test workspace only.
- Do not send WhatsApp messages to real customers. Do not pay on `/billing-invoice`.
- Checklist 12 (Inventory) also uses `TC-INV-` IDs. Quote the module number, e.g. "09 / TC-INV-POS-05".

## 4. Critical cases

### TC-INV-RBAC-01 — Admin has full invoice access

- **Role:** Admin
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Admin login. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/sales/orders`, select `All time`, and click `Download Invoice` on a row. | Invoice preview opens. |
| 2 | Open `/payments-workspace/payments`. | Page opens. |
| 3 | Open `/billing-invoice`. | `Billing & Invoices` opens. |
| 4 | Open `/tenant-settings`. | `Invoice message` and the GST switches are shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-RBAC-02 — Manager can view invoices, but not ScoreFit billing

- **Role:** Manager
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Manager login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open an invoice from `/sales/orders`. | Invoice preview opens. |
| 2 | Open `/payments-workspace/payments` and `/tenant-settings`. | Both open. |
| 3 | Open `/billing-invoice`. | `You don’t have access to this page` |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-RBAC-03 — Receptionist can view invoices only

- **Role:** Receptionist
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Receptionist login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open an invoice from `/sales/orders`. | Invoice preview opens. |
| 2 | Open `/payments-workspace/payments`. | Page opens. |
| 3 | Open `/billing-invoice`, then `/tenant-settings`. | Both show `You don’t have access to this page`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-RBAC-04 — Trainer has no invoice access

- **Role:** Trainer
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Trainer login of the branch under test. Repeat in all 3 branches.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/sales/orders`. | Page moves to `/sales/memberships`. No invoice can be opened. |
| 2 | Open `/payments-workspace/payments`, `/billing-invoice`, and `/tenant-settings`. | All show `You don’t have access to this page`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-RBAC-05 — Signed-out visitor cannot open invoice pages

- **Role:** Signed out
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Private browser window, not signed in.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/sales/orders`, `/payments-workspace/payments`, `/billing-invoice`, and `/tenant-settings`. | Each one moves to `/signin`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-09 — Trainer cannot view invoices

- **Role:** Trainer
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Same check as `TC-INV-RBAC-04`.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Follow `TC-INV-RBAC-04`. | No invoice can be opened. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-10 — ScoreFit billing is hidden from other roles

- **Role:** Manager, Receptionist, Trainer
- **Automation:** Automated ([`itc1`](../tests/invoicemanagement/itc1-invoice-rbac.spec.js))
- **Before:** Signed in as each role.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/billing-invoice` directly. | `You don’t have access to this page` |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-05 — The same invoice opens from 4 places

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** Newest paid order

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Download Invoice` on the row. | Preview opens. Nothing is downloaded. Write down the invoice number. |
| 2 | Click `View Details`, then `View invoice`. | Same invoice. |
| 3 | Open `/payments-workspace/payments`, select `All time`, and click `View invoice` on the same payment. | Same invoice. |
| 4 | Click `View payment details`, then the invoice button. | Same invoice. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-06 — Invoice details match the order

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** Newest paid order

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open the preview. | Gym name, address, mobile, and email are at the top. |
| 2 | Compare with the order row. | Order number, invoice number, date, customer, and total are the same. |
| 3 | Look at the other details. | `Due date`, `Mobile`, `Staff`, `Payment`, and `Payment ref.` have values. There is no `undefined` or `null`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-07 — Items table is correct

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** Last 5 invoices

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the column names. | `#`, `ITEM`, `RATE / ITEM`, `QTY`, `AMOUNT` |
| 2 | For each line, multiply rate by quantity. | Result equals `AMOUNT`. |
| 3 | Look at membership and service lines. | `SAC: 999723` is shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-08 — Totals and amount in words

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** Last 5 invoices

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Add all line amounts. | Sum equals `Subtotal`. |
| 2 | Add `Paid`, `Balance due`, and `Refunded`. | Sum equals `Total`. |
| 3 | Read `Total amount (in words)`. | Matches the total. ₹6,100 is `Six Thousand One Hundred Rupees Only`. (The spec adds `INR` in front. The app does not.) |
| 4 | Look at the bottom. | `Terms and conditions` and `Powered by ScoreFit` are shown. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-01 — An issued invoice cannot be edited

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** An invoice is open in the preview.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look for any field or button that changes the invoice. | There is none. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-09 — Invoice after a full payment

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`postc1`](../tests/posmanagement/))
- **Before:** `QA-` member and a plan exist.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete a `Full paid` sale. | Invoice is created and marked as paid. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-01 — GST tax invoice

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace** with a valid GSTIN and GST switched on. Never use `Demogym`.
- **Test data:** 18% taxable item; member in the same state as the gym

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete a sale and open the invoice. | Gym GSTIN is shown. CGST 9% and SGST 9% are listed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-01 — Same state and different state GST

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace** with a valid GSTIN and GST switched on. Never use `Demogym`. Gym in Karnataka.
- **Test data:** Member A in Karnataka, member B in Maharashtra, same 18% item

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Sell to member A. | CGST + SGST. |
| 2 | Sell to member B. | IGST only. Total tax is the same. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-05 — Invoice numbers are shared by all branches

- **Role:** Admin
- **Automation:** Manual only
- **Before:** Two branches. Nobody else is selling.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Sell in branch A, then in branch B. | B gets the next number. No number is used twice. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-07 — Two sales at the same moment

- **Role:** Admin, Manager
- **Automation:** Manual only
- **Before:** Two signed-in browsers with a sale ready.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete both sales at the same time. | Both work and have different invoice numbers. |

Result: ☐ Pass ☐ Fail — Notes:

## 5. High cases

### TC-INV-POS-02 — Print in both sizes

- **Role:** Admin, Manager, Receptionist
- **Automation:** Partly automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js) checks the content sent to print. Check the paper layout by hand.)
- **Before:** An invoice is open in the preview.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `Thermal (80mm)`. | Print view opens in the narrow layout with the full invoice. |
| 2 | Click `A4 / Office`. | Print view opens in the A4 layout with the full invoice. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-03 — Share on WhatsApp

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** An invoice is open in the preview. Use a test member with a phone number you control.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Click `WhatsApp`. | WhatsApp opens for the member’s number. |
| 2 | Read the message. Do not send it to a real customer. | Invoice number, order number, and total are correct. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-04 — Invoice numbers go up by one

- **Role:** Admin
- **Automation:** Manual only
- **Before:** Nobody else is selling.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete two sales one after the other. | The second number is one higher. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-10 — Part-paid invoice shows the balance

- **Role:** Admin, Manager, Receptionist
- **Automation:** Partly automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js) checks a part-paid invoice, not an unpaid one)
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** One `Payment Due` order

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Select `Payment Due` and open the invoice. | `Balance due` equals `Total` minus `Paid`, and equals the due amount in the list. |
| 2 | Manual only: open an unpaid invoice. | Paid is `₹0.00` and `Balance due` equals `Total`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-08 — Invoice after a refund

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.
- **Test data:** One `Cancelled` (refunded) order

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Select `Cancelled` and open the invoice. | Same invoice number and items. `Refunded` is shown, and `Paid` plus `Refunded` equals `Total`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEW-01 — Staff name is the same for every viewer

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** One paid order.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open the same invoice as Admin, Manager, and Receptionist. | `Staff:` should be the same. **Known defect:** it shows the person who is signed in. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-02 — A paid invoice cannot be voided

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** One paid order.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open the order and click `More actions`. | There is no `Void` option. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-11 — Invoice with a discount

- **Role:** Admin
- **Automation:** Manual only
- **Before:** GST off. `QA-` member.
- **Test data:** Item ₹1,000, discount ₹100

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete the sale and open the invoice. | Subtotal ₹1,000, discount ₹100, total ₹900. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-05 — Invalid GSTIN

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace.**
- **Test data:** GSTIN `ABC123`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter the GSTIN, switch GST on, and save. | Settings are refused, or the next invoice has no GST. The wrong GSTIN is never printed. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-06 — GST price switch is disabled while GST is off

- **Role:** Admin, Manager
- **Automation:** Automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js))
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at `Catalog prices include GST (MRP-style)`. | The switch is disabled. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-09 — Which state decides the GST type

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace** with a valid GSTIN and GST switched on. Never use `Demogym`. Gym in Karnataka.
- **Test data:** Member address in Karnataka, member GSTIN from Maharashtra

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete a sale and open the invoice. | IGST is used, because the GSTIN state comes first. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-10 — Prices that already include GST

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace** with a valid GSTIN and GST switched on. Never use `Demogym`. `Catalog prices include GST` ON.
- **Test data:** Item ₹1,180 at 18%

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete a sale and open the invoice. | Total ₹1,180: taxable ₹1,000 and tax ₹180. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-14 — Old invoices do not change with new settings

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace** with one issued invoice, GST off.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Switch GST on. Open the old invoice, then make a new sale. | Old invoice has no tax. Only the new one has GST. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-11 — Invoice with two payments

- **Role:** Admin
- **Automation:** Manual only
- **Before:** Order paid in two parts.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open the invoice and the WhatsApp message. | Both payment numbers are listed. `Paid` is the sum. |

Result: ☐ Pass ☐ Fail — Notes:

## 6. Medium cases

### TC-INV-POS-12 — WhatsApp message options

- **Role:** Admin, Manager
- **Automation:** Partly automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js) switches 4 of the 9 options)
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look under `Show on the invoice`. | 9 options: `Gym address`, `Gym phone`, `Gym email`, `GSTIN`, `Customer phone`, `Staff name`, `Order ID`, `Payment ID(s)`, `Payment method`. |
| 2 | Switch each one off and on. | Preview changes each time. |
| 3 | Leave the page without saving. | Settings stay the same. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-13 — Change the order of message sections

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace.**

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Use `Move … up` and `Move … down`, then save and reload. | Preview follows the new order, and the order is kept. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-14 — Saved message is used when sharing

- **Role:** Admin
- **Automation:** Manual only
- **Before:** **Separate test workspace.**

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Change the title, footer note, and closing line, and save. Click `WhatsApp` on an invoice. | Message uses the saved text. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-POS-15 — ScoreFit billing invoices

- **Role:** Admin
- **Automation:** Automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js))
- **Before:** Signed in as Admin, on `/billing-invoice`. **Do not pay or change the plan.**

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at `Invoice history`. | ScoreFit plan invoices are listed. Member invoices (`INV…`) are not. |
| 2 | Look at the `View invoice` links. | They start with `https://rzp.io/rzp/`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-03 — Member with missing details

- **Role:** Admin
- **Automation:** Manual only
- **Before:** `QA-` member with only the required fields.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Complete a sale and open the invoice. | No `undefined`, `null`, or broken layout. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-08 — Only the documented buttons exist

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** An invoice is open in the preview.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at all buttons. | Only `Thermal (80mm)`, `A4 / Office`, `WhatsApp`, and `Close`. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-03 — Two previews at the same time

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Two orders and two browser tabs.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open a different invoice in each tab. | Each tab shows its own invoice. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-04 — Trainer name on a service line

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Order with a service.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at `Trainer:` on the service line. | Should appear once. **Known defect:** it is repeated with an internal ID. |

Result: ☐ Pass ☐ Fail — Notes:

## 7. Low cases

### TC-INV-NEG-04 — `/invoices` page

- **Role:** Any role
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Signed in.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `/invoices`. | A normal "page not found" page should appear. **Known defect:** a developer error page appears. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-13 — Special characters in the message

- **Role:** Admin, Manager
- **Automation:** Partly automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js) checks the preview only)
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**
- **Test data:** Footer note `Fees & ₹100 💪 <b>x</b>`

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Type the footer note. | Preview shows it exactly as typed. |
| 2 | Manual only, in a separate workspace: save and share an invoice. | Message shows the same text. |

Result: ☐ Pass ☐ Fail — Notes:

## 8. Boundary cases

### TC-INV-EDGE-06 — Invoice number format

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Look at the invoice numbers. | `INV`, 2 year digits, and 10 more digits: 15 characters. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-BND-01 — Invoice numbers are unique

- **Role:** Admin, Manager, Receptionist
- **Automation:** Automated ([`itc2`](../tests/invoicemanagement/itc2-invoice-preview.spec.js))
- **Before:** Any role with invoice access, branch `Main Branch`, on `/sales/orders` with `All time` selected.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Compare the listed numbers. | No number appears twice. Newer orders have higher numbers. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-BND-02 — Title 20 and closing line 40 characters

- **Role:** Admin, Manager
- **Automation:** Automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js))
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**
- **Test data:** 20 and 21 characters; 40 and 41 characters

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Type 20 characters in `Title`, then one more. | Counter shows `20 / 20`. The 21st is not accepted. |
| 2 | Type 40 characters in `Closing line`, then one more. | Counter shows `40 / 40`. The 41st is not accepted. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-BND-03 — Footer note: 3 lines of 60 characters

- **Role:** Admin, Manager
- **Automation:** Automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js))
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**
- **Test data:** 60 and 61 characters; 3 and 4 lines

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Enter 60 characters, then 3 lines. | No warning. |
| 2 | Enter 61 characters, then 4 lines. | `Up to 3 lines of 60 characters. The extra text is cut off when you save.` |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-NEG-07 — Message text limits

- **Role:** Admin, Manager
- **Automation:** Automated ([`itc3`](../tests/invoicemanagement/itc3-invoice-settings.spec.js))
- **Before:** Signed in as `Admin` or `Manager`, on `/tenant-settings`. **Do not click `Save Changes` on `Demogym`.**
- **Test data:** See `TC-INV-BND-02` and `TC-INV-BND-03`.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Follow `TC-INV-BND-02` and `TC-INV-BND-03`. | All limits hold. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-02 — Invoice number at the new financial year

- **Role:** Admin
- **Automation:** Manual only
- **Before:** Sales on 31 March and 1 April (India time).

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Compare the last March number with the first April number. | Year digits change, e.g. `INV26…` to `INV27…`, and the count starts again. |

Result: ☐ Pass ☐ Fail — Notes:

### TC-INV-EDGE-12 — Long content in print

- **Role:** Admin, Manager, Receptionist
- **Automation:** Manual only
- **Before:** Order with many items and long names.

| Step | Action | Expected result |
| ---: | :--- | :--- |
| 1 | Open `Thermal (80mm)`, then `A4 / Office`. | All text and amounts can be read. Nothing is cut off. |

Result: ☐ Pass ☐ Fail — Notes:

## 9. Known defects

Found in the live app on 1 January 2027. The automated tests for these are marked "expected to fail". When a defect is fixed, its test turns red. Then remove the `runKnownDefect` wrapper.

| Test | Current behavior | Fixed? |
| :--- | :--- | :--- |
| `TC-INV-NEW-01` | `Staff:` on an invoice shows the person who is signed in, so the same invoice shows different names. | ☐ |
| `TC-INV-EDGE-04` | The trainer is repeated with an internal ID on service lines. | ☐ |
| `TC-INV-NEG-04` | `/invoices` shows a developer error page. | ☐ |

## 10. Questions for the product team

1. Should `Staff:` be the person who made the sale?
2. Should the amount in words start with `INR`? The spec says yes. The app does not show it.
3. Should a Manager be able to change GST and invoice settings for the whole workspace?
