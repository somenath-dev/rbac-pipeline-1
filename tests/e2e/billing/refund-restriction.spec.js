// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { PaymentsPage } = require('../../../pages/PaymentsPage.js');

/**
 * Refund & Sale Correction Authorization Restriction Suite.
 * Covers:
 * - TC-BIL-002: Receptionist cannot access refund via Payment Details -> Three-dot menu -> Correct Sale
 * - TC-BIL-003: Receptionist cannot authorize refunds via Order -> Three-dot menu -> Correct Sale
 */
test.describe('Refund & Sale Correction Restriction Suite', () => {
  // -----------------------------------------------------------------
  // TC-BIL-002: Restrict Refund Access via Payment Details
  // -----------------------------------------------------------------
  test(
    'TC-BIL-002: Receptionist cannot access refund — fail test if Correct Sale is visible',
    { tag: ['@TC-BIL-002', '@receptionist', '@refund-restriction'] },
    async ({ receptionistPage: page }) => {
      const paymentsPage = new PaymentsPage(page);

      await test.step('1. Navigate to payments workspace', async () => {
        await paymentsPage.goto();
        await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
        await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });

        const firstRow = paymentsPage.dataRows.first();
        await expect(firstRow).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Open payment details for transaction', async () => {
        const firstRow = paymentsPage.dataRows.first();

        const viewDetailsBtn = firstRow.getByRole('menuitem', { name: 'View payment details' })
          .or(firstRow.locator('button[aria-label="View payment details"]'))
          .or(firstRow.locator('button:has-text("View details")'));

        if (await viewDetailsBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
          await viewDetailsBtn.click();
        } else {
          const orderLink = firstRow.locator('button[aria-label^="ORD"], .order-cell-order');
          if (await orderLink.isVisible({ timeout: 2000 }).catch(() => false)) {
            await orderLink.click();
          } else {
            await firstRow.click();
          }
        }

        const detailsDialog = page.getByRole('dialog').filter({ hasText: /payment details|transaction details|order/i });
        await expect(detailsDialog.first()).toBeVisible({ timeout: 15000 });
      });

      await test.step('3. Go to three-dot menu in payment details', async () => {
        const detailsDialog = page.getByRole('dialog').filter({ hasText: /payment details|transaction details|order/i }).first();

        const moreActionsBtn = detailsDialog.getByRole('button', { name: 'More actions' })
          .or(detailsDialog.locator('button[aria-label="More actions"], button[aria-label*="action" i], button[aria-label="more"]'))
          .or(page.getByRole('button', { name: 'More actions' }))
          .first();

        await expect(moreActionsBtn).toBeVisible({ timeout: 10000 });
        await moreActionsBtn.click();

        const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
        await expect(popoverMenu.first()).toBeVisible({ timeout: 5000 });
      });

      await test.step('4. Check "Correct sale" option — if visible then fail the test', async () => {
        const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
        const correctSaleOption = popoverMenu.getByRole('menuitem', { name: /correct sale/i })
          .or(popoverMenu.locator('text=/correct sale/i'))
          .or(page.getByRole('menuitem', { name: /correct sale/i }));

        const isCorrectSaleVisible = await correctSaleOption.first().isVisible({ timeout: 3000 }).catch(() => false);

        if (isCorrectSaleVisible) {
          expect(isCorrectSaleVisible, 'RBAC VIOLATION: "Correct sale" option is visible to Receptionist! Receptionists must not have refund/correct sale privileges.').toBe(false);
        }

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

        await expect(correctSaleOption.first()).toBeHidden();
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-BIL-003: Restrict Refund Access via Order Menu
  // -----------------------------------------------------------------
  test(
    'TC-BIL-003: Receptionist cannot authorize refunds via Order > Three-dot menu > Correct Sale',
    { tag: ['@TC-BIL-003', '@receptionist', '@refund-restriction'] },
    async ({ receptionistPage: page }) => {
      const paymentsPage = new PaymentsPage(page);

      await test.step('1. Go to payment section (/payments-workspace/payments)', async () => {
        await paymentsPage.goto();
        await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
        await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });
        await expect(paymentsPage.dataRows.first()).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Click order number button to open order details drawer', async () => {
        const orderButton = page.locator('.order-cell-order, button[aria-label^="ORD"]').first();
        await expect(orderButton).toBeVisible({ timeout: 10000 });
        await orderButton.click();

        const orderDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
          .filter({ hasText: /order|details|invoice|status/i });
        await expect(orderDrawer.first()).toBeVisible({ timeout: 10000 });
      });

      await test.step('3. Click three-dot menu (More actions) in order details drawer', async () => {
        const orderDrawer = page.locator('.MuiDrawer-root, [role="dialog"]').last();

        const moreActionsBtn = orderDrawer.locator(
          'button[aria-label="More actions"], button[aria-label*="action" i], button[aria-label="more"], button:has([data-testid*="More"])'
        );
        await expect(moreActionsBtn.first()).toBeVisible({ timeout: 10000 });
        await moreActionsBtn.first().click();

        const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
        await expect(popoverMenu.first()).toBeVisible({ timeout: 5000 });
      });

      await test.step('4. Inspect "Correct sale" option and verify refund access is restricted to Admins', async () => {
        const popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
        const correctSaleItem = popoverMenu.getByRole('menuitem', { name: /correct sale/i })
          .or(popoverMenu.locator('text=/correct sale/i'));

        const isCorrectSaleVisible = await correctSaleItem.first().isVisible({ timeout: 3000 }).catch(() => false);

        if (!isCorrectSaleVisible) {
          await expect(correctSaleItem.first()).toBeHidden();
        } else {
          await correctSaleItem.first().click();
          await page.waitForTimeout(1500);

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
            const dialog = page.locator('[role="dialog"]');
            await expect(dialog.getByRole('button', { name: /confirm refund|process refund/i })).toBeHidden();
          }
        }
      });
    }
  );
});
