// @ts-check
const { test, expect } = require('@playwright/test');
const { InvoicePreviewModal } = require('../../pages/InvoicePreviewModal.js');
const { OrdersPage } = require('../../pages/OrdersPage.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');
const { rupeesInWords } = require('../support/amount-in-words.js');
const { openAs, runKnownDefect } = require('../support/workspace-helper.js');

/**
 * Invoice preview tests on existing orders in Main Branch. Read-only: no sale, refund or message is made.
 * They run as Manager, who sees the same invoice as Admin (see itc1) and is fixed to one branch.
 */
const INVOICE_COUNT = 5;

test.describe('Invoice preview', () => {
  /** @type {OrdersPage} */
  let orders;
  /** @type {PaymentsPage} */
  let payments;
  /** @type {InvoicePreviewModal} */
  let invoice;

  /** @param {import('@playwright/test').Page} page */
  const rows = (page) => page.locator('.MuiDataGrid-row');

  /** @param {import('@playwright/test').Locator} row */
  const invoiceNumberOf = async (row) => (await row.locator('button[aria-label^="INV"]').getAttribute('aria-label')) || '';

  /** @param {import('@playwright/test').Page} page @param {string} invoiceNumber */
  const rowFor = (page, invoiceNumber) => rows(page).filter({ has: page.locator(`button[aria-label="${invoiceNumber}"]`) }).first();

  /** Filter orders by status and return the first row, or skip when there is none. */
  const firstOrderWithStatus = async (page, tab, label) => {
    await tab.click();
    await expect(tab).toBeChecked();
    await page.waitForTimeout(1500);
    test.skip((await rows(page).count()) === 0, `Main Branch has no "${label}" order to check`);
    return rows(page).first();
  };

  const openFromRow = async (row) => {
    await row.getByRole('menuitem', { name: 'Download Invoice' }).click();
    return invoice.read();
  };

  test.beforeEach(async ({ page, context, baseURL }) => {
    test.setTimeout(120000);
    orders = new OrdersPage(page);
    payments = new PaymentsPage(page);
    invoice = new InvoicePreviewModal(page);
    // Record print windows and links instead of opening them, so nothing is printed or sent.
    await context.addInitScript(() => {
      const calls = [];
      Object.assign(window, { __opened: calls });
      window.open = (url) => {
        const call = { url: String(url || ''), html: '', printed: 0 };
        calls.push(call);
        const doc = { open() {}, write(h) { call.html += h; }, writeln(h) { call.html += h; }, close() {}, readyState: 'complete', images: [], fonts: { ready: Promise.resolve() } };
        return /** @type {any} */ ({ document: doc, focus() {}, close() {}, print() { call.printed += 1; }, addEventListener() {}, set onload(fn) { setTimeout(fn, 0); } });
      };
    });
    await openAs({ page, context, baseURL }, { role: 'manager', branchId: 'main', path: orders.url });
    await orders.allTimePeriodButton.click();
    await expect(rows(page).first()).toBeVisible({ timeout: 20000 });
  });

  test('[Critical] TC-INV-POS-05 The same invoice opens from all four places', { tag: ['@manager', '@critical', '@invoices'] }, async ({ page }) => {
    const row = rows(page).first();
    const number = await invoiceNumberOf(row);

    const fromOrderRow = await openFromRow(row);
    expect(fromOrderRow.invoiceNumber).toBe(number);
    await invoice.close();

    await test.step('Order drawer', async () => {
      await row.getByRole('menuitem', { name: 'View Details' }).click();
      const drawer = page.getByRole('dialog').filter({ hasText: 'Order summary' });
      await drawer.getByRole('button', { name: 'View invoice' }).first().click();
      expect((await invoice.read()).lines).toEqual(fromOrderRow.lines);
      await invoice.close();
    });

    await payments.goto();
    await payments.filterByRange('all_time');
    const paymentRow = rowFor(page, number);
    await test.step('Payments row', async () => {
      await paymentRow.getByRole('menuitem', { name: 'View invoice' }).click();
      expect((await invoice.read()).lines).toEqual(fromOrderRow.lines);
      await invoice.close();
    });

    await test.step('Payment details drawer', async () => {
      await paymentRow.getByRole('menuitem', { name: 'View payment details' }).click();
      const drawer = page.getByRole('dialog').filter({ hasText: /payment details/i });
      await drawer.getByRole('button', { name: /view invoice/i }).first().click();
      expect((await invoice.read()).lines).toEqual(fromOrderRow.lines);
    });
  });

  test('[Critical] TC-INV-POS-06 Invoice details match the order', { tag: ['@manager', '@critical', '@invoices'] }, async ({ page }) => {
    const row = rows(page).first();
    const orderNumber = await row.locator('button[aria-label^="ORD"]').getAttribute('aria-label');
    const rowText = await row.innerText();
    const data = await openFromRow(row);

    expect(data.orderNumber).toBe(orderNumber);
    expect(data.invoiceNumber).toBe(await invoiceNumberOf(row));
    expect(rowText.toLowerCase()).toContain((data.customer || 'missing customer').toLowerCase());
    expect(rowText).toContain(data.invoiceDate);
    expect(rowText).toContain(`₹${(data.total || 0).toLocaleString('en-IN')}`);
    expect(data.paymentReference).toMatch(/^PAY\d+/);
    for (const value of [data.mobile, data.staff, data.paymentMethod, data.dueDate]) expect(value).toBeTruthy();
    expect(data.lines[0]).toMatch(/^invoice$/i);
    expect(data.lines[1], 'Gym name').toBeTruthy();
    expect(data.text).not.toMatch(/undefined|null|NaN|\[object/);
  });

  test(`[Critical] TC-INV-POS-07, POS-08 Items and totals add up on the last ${INVOICE_COUNT} invoices`, { tag: ['@manager', '@critical', '@invoices'] }, async ({ page }) => {
    const count = Math.min(INVOICE_COUNT, await rows(page).count());
    for (let i = 0; i < count; i++) {
      const row = rows(page).nth(i);
      await test.step(await invoiceNumberOf(row), async () => {
        const data = await openFromRow(row);
        await expect(invoice.columnHeaders).toHaveText([/^#$/, /^item$/i, /^rate \/ item$/i, /^qty$/i, /^amount$/i]);
        expect(data.items.length).toBeGreaterThan(0);
        data.items.forEach((item, index) => {
          expect(item.position).toBe(index + 1);
          expect(item.amount).toBeCloseTo(item.rate * item.quantity, 2);
          if (/(Subscription|Session) Plan/.test(item.text)) expect(item.text).toContain('SAC: 999723');
        });
        expect(data.items.reduce((sum, item) => sum + item.amount, 0)).toBeCloseTo(data.subtotal || 0, 2);
        expect(data.total).toBeLessThanOrEqual(data.subtotal || 0); // GST is off, so only a discount can change it
        expect((data.paid || 0) + (data.balanceDue || 0) + (data.refunded || 0)).toBeCloseTo(data.total || 0, 2);
        if (Number.isInteger(data.total)) {
          expect(data.amountInWords).toBe(`${rupeesInWords(data.total || 0)} Rupees Only`);
        }
        for (const text of ['Terms and conditions', 'Powered by', 'ScoreFit']) expect(data.lines).toContain(text);
        await invoice.close();
      });
    }
  });

  test('[Critical] TC-INV-NEG-01 An issued invoice cannot be edited', { tag: ['@manager', '@critical', '@invoices'] }, async ({ page }) => {
    await openFromRow(rows(page).first());
    await expect(invoice.editableFields).toHaveCount(0);
    await expect(invoice.dialog.getByRole('button', { name: /edit|save|void|delete|cancel/i })).toHaveCount(0);
  });

  test('[High] TC-INV-NEG-02 A paid order has no Void option', { tag: ['@manager', '@high', '@invoices'] }, async ({ page }) => {
    await rows(page).first().getByRole('menuitem', { name: 'View Details' }).click();
    const drawer = page.getByRole('dialog').filter({ hasText: 'Order summary' });
    await expect(drawer).toContainText('Completed');
    await drawer.getByRole('button', { name: 'More actions' }).click();
    const menu = page.getByRole('menu').last();
    await expect(menu.getByRole('menuitem').first()).toBeVisible();
    await expect(page.getByText(/\bvoid\b/i)).toHaveCount(0);
  });

  test('[High] TC-INV-POS-10 A part-paid invoice shows the balance due', { tag: ['@manager', '@high', '@invoices'] }, async ({ page }) => {
    const row = await firstOrderWithStatus(page, orders.paymentDueStatusTab, 'Payment Due');
    const due = Number(((await row.innerText()).match(/due ₹([\d,.]+)/i) || [])[1]?.replace(/,/g, ''));
    const data = await openFromRow(row);
    expect(data.balanceDue).toBeGreaterThan(0);
    expect(data.balanceDue).toBeCloseTo((data.total || 0) - (data.paid || 0), 2);
    expect(data.balanceDue).toBe(due);
    expect(data.refunded).toBeNull();
  });

  test('[High] TC-INV-EDGE-08 A refunded invoice keeps its number and items', { tag: ['@manager', '@high', '@invoices'] }, async ({ page }) => {
    const row = await firstOrderWithStatus(page, orders.cancelledStatusTab, 'Cancelled');
    const number = await invoiceNumberOf(row);
    const data = await openFromRow(row);
    expect(data.invoiceNumber).toBe(number);
    expect(data.items.length).toBeGreaterThan(0);
    expect(data.refunded).toBeGreaterThan(0);
    expect((data.paid || 0) + (data.refunded || 0)).toBeCloseTo(data.total || 0, 2);
  });

  test('[High] TC-INV-POS-02 Thermal and A4 print views contain the invoice', { tag: ['@manager', '@high', '@invoices'] }, async ({ page }) => {
    const data = await openFromRow(rows(page).first());
    const printed = [];
    for (const button of [invoice.thermalButton, invoice.a4Button]) {
      await button.click();
      await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__opened.at(-1)?.html.length || 0)).toBeGreaterThan(200);
      const { html } = await page.evaluate(() => /** @type {any} */ (window).__opened.splice(0).at(-1));
      expect(html).toContain(data.invoiceNumber);
      expect(html).toContain(data.orderNumber);
      printed.push(html);
    }
    expect(printed[0], 'Thermal and A4 should use different layouts').not.toBe(printed[1]);
  });

  test('[High] TC-INV-POS-03 WhatsApp opens with the right number and message', { tag: ['@manager', '@high', '@invoices'] }, async ({ page }) => {
    const data = await openFromRow(rows(page).first());
    await invoice.whatsappButton.click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__opened.length)).toBe(1);
    const url = new URL(await page.evaluate(() => /** @type {any} */ (window).__opened[0].url));
    const message = url.searchParams.get('text') || '';
    expect(url.hostname).toBe('wa.me');
    expect(url.pathname.slice(1)).toContain((data.mobile || 'missing').replace(/\D/g, '').slice(-10));
    expect(url.pathname).toMatch(/^\/\d{11,15}$/);
    expect(message).toContain(data.invoiceNumber);
    expect(message).toContain(data.orderNumber);
    expect(message).toContain(`Total: ₹${(data.total || 0).toFixed(2)}`);
  });

  test('[High] TC-INV-NEW-01 Staff name should not depend on who opens the invoice', { tag: ['@manager', '@receptionist', '@high', '@invoices', '@known-defect'] }, async ({ page, browser, baseURL }) => {
    const row = rows(page).first();
    const number = await invoiceNumberOf(row);
    const asManager = await openFromRow(row);

    const context = await browser.newContext({ baseURL });
    try {
      const other = await context.newPage();
      const otherOrders = new OrdersPage(other);
      await openAs({ page: other, context, baseURL }, { role: 'receptionist', branchId: 'main', path: otherOrders.url });
      await otherOrders.allTimePeriodButton.click();
      await rowFor(other, number).getByRole('menuitem', { name: 'Download Invoice' }).click();
      const asReceptionist = await new InvoicePreviewModal(other).read();
      expect(asReceptionist.invoiceNumber).toBe(number);
      expect(asReceptionist.items).toEqual(asManager.items);
      await runKnownDefect('"Staff:" shows the signed-in user, so one invoice shows different staff names', async () => {
        expect(asReceptionist.staff).toBe(asManager.staff);
      });
    } finally {
      await context.close();
    }
  });

  test('[Medium] TC-INV-NEG-08 Only the documented output buttons exist', { tag: ['@manager', '@medium', '@invoices'] }, async ({ page }) => {
    await openFromRow(rows(page).first());
    const names = (await invoice.dialog.getByRole('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') || b.textContent || ''))).map((n) => n.trim());
    expect(names.sort()).toEqual(['A4 / Office', 'Close', 'Thermal (80mm)', 'WhatsApp']);
  });

  test('[Medium] TC-INV-EDGE-03 Two previews open at once show their own invoice', { tag: ['@manager', '@medium', '@invoices'] }, async ({ page, context }) => {
    test.skip((await rows(page).count()) < 2, 'Needs two orders');
    const second = await context.newPage();
    const secondOrders = new OrdersPage(second);
    await secondOrders.goto();
    await secondOrders.allTimePeriodButton.click();
    await expect(rows(second).nth(1)).toBeVisible({ timeout: 20000 });
    const numbers = [await invoiceNumberOf(rows(page).nth(0)), await invoiceNumberOf(rows(second).nth(1))];
    await rows(page).nth(0).getByRole('menuitem', { name: 'Download Invoice' }).click();
    await rows(second).nth(1).getByRole('menuitem', { name: 'Download Invoice' }).click();
    const shown = await Promise.all([invoice.read(), new InvoicePreviewModal(second).read()]);
    expect(shown.map((s) => s.invoiceNumber)).toEqual(numbers);
    expect(numbers[0]).not.toBe(numbers[1]);
  });

  test('[Medium] TC-INV-EDGE-04 Trainer should appear once, without an internal ID', { tag: ['@manager', '@medium', '@invoices', '@known-defect'] }, async ({ page }) => {
    const count = Math.min(10, await rows(page).count());
    const trainerLines = [];
    for (let i = 0; i < count; i++) {
      const data = await openFromRow(rows(page).nth(i));
      trainerLines.push(...data.items.filter((item) => item.text.includes('Trainer:')).map((item) => item.text));
      await invoice.close();
    }
    test.skip(trainerLines.length === 0, 'No service line with a trainer in the last 10 invoices');
    await runKnownDefect('Trainer is repeated with a raw staff ID on a service line', async () => {
      for (const line of trainerLines) expect(line.match(/Trainer:/g)).toHaveLength(1);
    });
  });

  test('[Boundary] TC-INV-EDGE-06, BND-01 Every listed invoice number has the right format and is unique', { tag: ['@manager', '@boundary', '@invoices'] }, async ({ page }) => {
    const numbers = await page.locator('.MuiDataGrid-row button[aria-label^="INV"]').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') || ''));
    expect(numbers.length).toBeGreaterThan(0);
    for (const number of numbers) {
      expect(number).toMatch(/^INV\d{2}\d{10}$/);
      expect(number).toHaveLength(15);
    }
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers, 'Newest order first, so numbers go down').toEqual([...numbers].sort().reverse());
  });

  test('[Low] TC-INV-NEG-04 /invoices should show a normal "page not found" page', { tag: ['@manager', '@low', '@invoices', '@known-defect'] }, async ({ page }) => {
    await page.goto('/invoices');
    await expect(page.getByText(/404|not found/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('grid')).toHaveCount(0);
    await runKnownDefect('/invoices shows the raw developer error page', async () => {
      await expect(page.getByText(/Unexpected Application Error|Hey developer/i)).toHaveCount(0);
    });
  });
});
