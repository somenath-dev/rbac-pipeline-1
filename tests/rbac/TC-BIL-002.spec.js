// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');

/**
 * Test Case: TC-BIL-002
 * Role: Receptionist
 * Type: NEGATIVE
 * Layer: UI
 * Test Scenario: Attempt to access refund via Payment Details -> Three-dot menu -> Correct Sale
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Navigate to Payments workspace (/payments-workspace/payments)
 * 2. Open payment details for a transaction
 * 3. Go to three-dot menu (More actions)
 * 4. Check for "Correct sale" option — if visible, fail the test
 *
 * Expected Result:
 * Receptionists must not have authorization to issue refunds or correct sales.
 * If the "Correct sale" option is visible in the menu, the test fails.
 * The option must remain hidden from the Receptionist role.
 */
test.describe('TC-BIL-002: Receptionist - Restrict Refund Access via Payment Details Three-Dot Menu', () => {
  test('TC-BIL-002: Receptionist cannot access refund — fail test if Correct Sale is visible', async ({ receptionistPage: page }) => {
    const paymentsPage = new PaymentsPage(page);

    // -----------------------------------------------------------------
    // Step 1: Open Payments workspace
    // -----------------------------------------------------------------
    await test.step('1. Navigate to payments workspace', async () => {
      await paymentsPage.goto();
      await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
      await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });

      // Wait for at least one transaction row
      const firstRow = paymentsPage.dataRows.first();
      await expect(firstRow).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Open payment details
    // -----------------------------------------------------------------
    await test.step('2. Open payment details for transaction', async () => {
      const firstRow = paymentsPage.dataRows.first();

      // Look for "View payment details" button, order link, or click row directly
      const viewDetailsBtn = firstRow.getByRole('menuitem', { name: 'View payment details' })
        .or(firstRow.locator('button[aria-label="View payment details"]'))
        .or(firstRow.locator('button:has-text("View details")'));

      if (await viewDetailsBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await viewDetailsBtn.click();
      } else {
        // Fallback: click directly on row or order quick link
        const orderLink = firstRow.locator('button[aria-label^="ORD"], .order-cell-order');
        if (await orderLink.isVisible({ timeout: 2000 }).catch(() => false)) {
          await orderLink.click();
        } else {
          await firstRow.click();
        }
      }

      // Assert payment details dialog is visible (targeting active dialog, avoiding hidden presentation drawers)
      const detailsDialog = page.getByRole('dialog').filter({ hasText: /payment details|transaction details|order/i });
      await expect(detailsDialog.first()).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 3: Go to three-dot menu in payment details
    // -----------------------------------------------------------------
    await test.step('3. Go to three-dot menu in payment details', async () => {
      const detailsDialog = page.getByRole('dialog').filter({ hasText: /payment details|transaction details|order/i }).first();

      // Locate exact three-dot menu button: button "More actions" in the dialog banner
      const moreActionsBtn = detailsDialog.getByRole('button', { name: 'More actions' })
        .or(detailsDialog.locator('button[aria-label="More actions"], button[aria-label*="action" i], button[aria-label="more"]'))
        .or(page.getByRole('button', { name: 'More actions' }))
        .first();

      await expect(moreActionsBtn).toBeVisible({ timeout: 10000 });
      await moreActionsBtn.click();

      // Verify menu popover appears
      const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
      await expect(popoverMenu.first()).toBeVisible({ timeout: 5000 });
    });

    // -----------------------------------------------------------------
    // Step 4: Check "Correct sale" — if visible then fail the test
    // -----------------------------------------------------------------
    await test.step('4. Check "Correct sale" option — if visible then fail the test', async () => {
      const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
      const correctSaleOption = popoverMenu.getByRole('menuitem', { name: /correct sale/i })
        .or(popoverMenu.locator('text=/correct sale/i'))
        .or(page.getByRole('menuitem', { name: /correct sale/i }));

      const isCorrectSaleVisible = await correctSaleOption.first().isVisible({ timeout: 3000 }).catch(() => false);

      // If the option "Correct sale" is visible, fail the test
      if (isCorrectSaleVisible) {
        expect(isCorrectSaleVisible, 'RBAC VIOLATION: "Correct sale" option is visible to Receptionist! Receptionists must not have refund/correct sale privileges.').toBe(false);
      }

      // Also verify Linked order if present (to ensure refund is not exposed through linked order overflow menu)
      const detailsDialog = page.getByRole('dialog').filter({ hasText: /payment details|transaction details|order/i }).first();
      const linkedOrderBtn = detailsDialog.getByRole('button', { name: 'Linked order' })
        .or(detailsDialog.locator('button:has-text("Linked order")'));

      if (await linkedOrderBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await page.keyboard.press('Escape').catch(() => {});
        await linkedOrderBtn.first().click();
        await page.waitForTimeout(1000);

        const orderDialog = page.getByRole('dialog').filter({ hasText: /order/i }).last();
        const orderMoreBtn = orderDialog.getByRole('button', { name: 'More actions' })
          .or(orderDialog.locator('button[aria-label="More actions"]'));

        if (await orderMoreBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await orderMoreBtn.first().click();
          const orderMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
          const orderCorrectSale = orderMenu.getByRole('menuitem', { name: /correct sale/i });
          const isOrderCorrectSaleVisible = await orderCorrectSale.first().isVisible({ timeout: 2000 }).catch(() => false);
          if (isOrderCorrectSaleVisible) {
            expect(isOrderCorrectSaleVisible, 'RBAC VIOLATION: "Correct sale" option is visible in Linked Order menu to Receptionist!').toBe(false);
          }
        }
      }

      // Assert that "Correct sale" is strictly hidden
      await expect(correctSaleOption.first()).toBeHidden();
    });
  });
});
