// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');

/**
 * Test Case: TC-BIL-003
 * Role: Receptionist
 * Type: NEGATIVE
 * Layer: UI (per explicit requirement: navigate payments -> click order -> three-dot menu -> correct sale -> inspect refund)
 * Test Scenario: Receptionist attempts to access refund via Correct Sale in Order menu
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Go to payment section (/payments-workspace/payments)
 * 2. Click order number
 * 3. Open three-dot menu (More actions)
 * 4. Inspect "Correct sale" / refund access
 *
 * Expected Result:
 * Receptionist is prevented from authorizing refunds: "Correct sale" is hidden/disabled,
 * or if accessed, displays restriction: "Only Admins can authorize refunds" / 403 Forbidden.
 */
test.describe('TC-BIL-003: Receptionist - UI Verification of Refund Restriction via Correct Sale', () => {
  test('TC-BIL-003: Receptionist cannot authorize refunds via Order > Three-dot menu > Correct Sale', async ({ receptionistPage: page }) => {
    const paymentsPage = new PaymentsPage(page);

    // -----------------------------------------------------------------
    // Step 1: Go to payment section
    // -----------------------------------------------------------------
    await test.step('1. Go to payment section (/payments-workspace/payments)', async () => {
      await paymentsPage.goto();
      await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
      await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });
      await expect(paymentsPage.dataRows.first()).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Click order number to open order details
    // -----------------------------------------------------------------
    await test.step('2. Click order number button to open order details drawer', async () => {
      // Locate the order number button in the first payment row (e.g. Order #00081)
      const orderButton = page.locator('.order-cell-order, button[aria-label^="ORD"]').first();
      await expect(orderButton).toBeVisible({ timeout: 10000 });
      await orderButton.click();

      // Verify the order details drawer is displayed
      const orderDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
        .filter({ hasText: /order|details|invoice|status/i });
      await expect(orderDrawer.first()).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 3: Open three-dot menu (More actions)
    // -----------------------------------------------------------------
    await test.step('3. Click three-dot menu (More actions) in order details drawer', async () => {
      const orderDrawer = page.locator('.MuiDrawer-root, [role="dialog"]').last();

      // Locate the More actions (three-dot) button inside drawer
      const moreActionsBtn = orderDrawer.locator(
        'button[aria-label="More actions"], button[aria-label*="action" i], button[aria-label="more"], button:has([data-testid*="More"])'
      );
      await expect(moreActionsBtn.first()).toBeVisible({ timeout: 10000 });
      await moreActionsBtn.first().click();

      // Verify menu popover appears
      const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
      await expect(popoverMenu.first()).toBeVisible({ timeout: 5000 });
    });

    // -----------------------------------------------------------------
    // Step 4: Inspect "Correct sale" and refund privilege
    // -----------------------------------------------------------------
    await test.step('4. Inspect "Correct sale" option and verify refund access is restricted to Admins', async () => {
      const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
      const correctSaleItem = popoverMenu.getByRole('menuitem', { name: /correct sale/i })
        .or(popoverMenu.locator('text=/correct sale/i'));

      const isCorrectSaleVisible = await correctSaleItem.first().isVisible({ timeout: 3000 }).catch(() => false);

      if (!isCorrectSaleVisible) {
        // ENFORCEMENT SCENARIO A (Optimal RBAC): "Correct sale" (which houses refund functionality)
        // is strictly hidden from the Receptionist menu (only visible to Admin).
        // This satisfies the security constraint at UI layer.
        await expect(correctSaleItem.first()).toBeHidden();
      } else {
        // ENFORCEMENT SCENARIO B: If "Correct sale" is present in menu, click it to inspect refund controls
        await correctSaleItem.first().click();
        await page.waitForTimeout(1500);

        // Verify refund button is disabled or modal indicates only Admins can authorize refunds
        const refundActionBtn = page.getByRole('button', { name: /refund|issue refund|void/i })
          .or(page.locator('button[aria-label*="refund" i]'));

        const adminPromptText = page.getByText(/only admins can authorize refunds/i)
          .or(page.getByText(/unauthorized|forbidden|not permitted|admin only/i));

        const isRefundBtnVisible = await refundActionBtn.first().isVisible({ timeout: 3000 }).catch(() => false);
        const isAdminPromptVisible = await adminPromptText.first().isVisible({ timeout: 3000 }).catch(() => false);

        if (isRefundBtnVisible) {
          await expect(refundActionBtn.first()).toBeDisabled();
        } else if (isAdminPromptVisible) {
          await expect(adminPromptText.first()).toBeVisible();
        } else {
          // If a dialog opened, verify no refund capability is granted
          const dialog = page.locator('[role="dialog"]');
          await expect(dialog.getByRole('button', { name: /confirm refund|process refund/i })).toBeHidden();
        }
      }
    });
  });
});

