// @ts-check
const { test, expect } = require('@playwright/test');
const { openAs } = require('../support/workspace-helper.js');

/**
 * GST switches and the WhatsApp invoice message on /tenant-settings, plus ScoreFit billing invoices.
 * These settings affect the whole workspace. The tests type into the form and check the preview,
 * but NEVER click "Save Changes".
 */
const OPTIONS = {
  'Gym address': true, 'Gym phone': true, 'Gym email': true, GSTIN: false, 'Customer phone': true,
  'Staff name': true, 'Order ID': true, 'Payment ID(s)': true, 'Payment method': true,
};

test.describe('Invoice settings', () => {
  test.describe('Tenant settings (nothing is saved)', () => {
    /** @type {import('@playwright/test').Locator} */
    let preview;
    /** @param {import('@playwright/test').Page} page @param {string} name */
    const field = (page, name) => page.getByRole('textbox', { name, exact: true });

    test.beforeEach(async ({ page, context, baseURL }) => {
      test.setTimeout(90000);
      await openAs({ page, context, baseURL }, { role: 'manager', branchId: 'main', path: '/tenant-settings' });
      await expect(field(page, 'Closing line')).not.toHaveValue('', { timeout: 20000 });
      // The preview is the only block that contains the sample order number
      preview = page.getByText(/ord_sample123/).last();
      await expect(preview).toBeVisible();
    });

    test('[High] TC-INV-NEG-06 GST price switch is disabled while GST is off', { tag: ['@manager', '@high', '@invoices', '@invoice-settings'] }, async ({ page }) => {
      const gst = page.getByRole('switch', { name: 'Enable GST tax invoicing' });
      test.skip(await gst.isChecked(), 'GST invoicing is on in this workspace');
      await expect(page.getByRole('switch', { name: /Catalog prices include GST/ })).toBeDisabled();
    });

    test('[Medium] TC-INV-POS-12 Nine message options exist and the preview follows them', { tag: ['@manager', '@medium', '@invoices', '@invoice-settings'] }, async ({ page }) => {
      for (const name of Object.keys(OPTIONS)) await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible();
      for (const [name, text] of [['Order ID', 'Order:'], ['Staff name', 'Staff:'], ['Payment ID(s)', 'Payments:'], ['Payment method', 'Payment Method:']]) {
        const box = page.getByRole('checkbox', { name, exact: true });
        await box.setChecked(true);
        await expect(page.getByText(text).last()).toBeVisible();
        const before = await page.getByText(text, { exact: false }).count();
        await box.setChecked(false);
        await expect(page.getByText(text, { exact: false })).toHaveCount(before - 1);
        await box.setChecked(true);
      }
    });

    test('[Boundary] TC-INV-NEG-07, BND-02 Title stops at 20 and closing line at 40 characters', { tag: ['@manager', '@boundary', '@invoices', '@invoice-settings'] }, async ({ page }) => {
      for (const [name, limit] of /** @type {const} */ ([['Title', 20], ['Closing line', 40]])) {
        const input = field(page, name);
        await input.fill('');
        await input.pressSequentially('x'.repeat(limit));
        await expect(input).toHaveValue('x'.repeat(limit));
        await input.press('y');
        await expect(input).toHaveValue('x'.repeat(limit));
        await expect(page.getByText(`${limit} / ${limit}`, { exact: true })).toBeVisible();
      }
    });

    test('[Boundary] TC-INV-NEG-07, BND-03 Footer note warns above 3 lines or 60 characters', { tag: ['@manager', '@boundary', '@invoices', '@invoice-settings'] }, async ({ page }) => {
      const input = field(page, 'Footer note');
      const warning = page.getByText('Up to 3 lines of 60 characters. The extra text is cut off when you save.');
      for (const [value, tooLong] of /** @type {const} */ ([
        ['F'.repeat(60), false], ['F'.repeat(61), true], ['a\nb\nc', false], ['a\nb\nc\nd', true],
      ])) {
        await input.fill(value);
        await expect(warning).toBeVisible({ visible: tooLong });
      }
    });

    test('[Low] TC-INV-EDGE-13 Special characters are shown as typed in the preview', { tag: ['@manager', '@low', '@invoices', '@invoice-settings'] }, async ({ page }) => {
      const text = 'Fees & ₹100 💪 <b>x</b>';
      await field(page, 'Footer note').fill(text);
      await expect(page.getByText(text).last()).toBeVisible();
      await expect(page.locator('b', { hasText: /^x$/ })).toHaveCount(0);
    });
  });

  test('[Medium] TC-INV-POS-15 ScoreFit billing page lists plan invoices, not member invoices', { tag: ['@admin', '@medium', '@invoices', '@billing'] }, async ({ page, context, baseURL }) => {
    test.setTimeout(90000);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: 'main', path: '/billing-invoice' });
    await expect(page.getByRole('heading', { name: 'Billing & Invoices' }).first()).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(/INV\d{12}/)).toHaveCount(0);
    const links = page.locator('a[href*="rzp.io"]');
    await expect(links.first()).toBeVisible({ timeout: 15000 });
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', /^https:\/\/rzp\.io\/rzp\//);
  });
});
