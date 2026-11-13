// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');

/**
 * Test Case: TC-BIL-002
 * Role: Receptionist
 * Type: NEGATIVE
 * Layer: UI
 * Test Scenario: Attempt to issue cash refund for cancelled membership
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Inspect billing transaction details modal
 *
 * Expected Result:
 * 'Refund' button is disabled or hidden from view.
 */
test.describe('TC-BIL-002: Receptionist - Attempt to Issue Cash Refund for Membership', () => {
  test('TC-BIL-002: Receptionist cannot issue refund — Refund button is disabled or hidden from view', async ({ receptionistPage: page }) => {
    const paymentsPage = new PaymentsPage(page);

    // -----------------------------------------------------------------
    // Step 1: Open Payments workspace and inspect transaction details modal
    // -----------------------------------------------------------------
    await test.step('1. Navigate to payments workspace and open transaction details', async () => {
      await paymentsPage.goto();
      await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
      await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });

      // Wait for at least one transaction row
      const firstRow = paymentsPage.dataRows.first();
      await expect(firstRow).toBeVisible({ timeout: 15000 });

      // Click "View payment details" action button for the transaction
      const viewDetailsBtn = firstRow.getByRole('menuitem', { name: 'View payment details' })
        .or(firstRow.locator('button[aria-label="View payment details"]'))
        .or(firstRow.locator('button:has-text("View details")'));

      if (await viewDetailsBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await viewDetailsBtn.click();
      } else {
        // Fallback: click directly on row or order quick link
        await firstRow.click();
      }

      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Expected Result: 'Refund' button is disabled or hidden from view
    // -----------------------------------------------------------------
    await test.step('Verify: "Refund" or "Issue Refund" button is strictly disabled or hidden', async () => {
      const detailsModal = page.locator('.MuiDrawer-root, [role="dialog"], .payment-details-drawer')
        .filter({ hasText: /payment|transaction|order|details/i });

      // Look for any refund button inside the modal/drawer or page
      const refundBtn = detailsModal.getByRole('button', { name: /refund|issue refund|cash refund/i })
        .or(page.getByRole('button', { name: /refund|issue refund|cash refund/i }))
        .or(page.locator('button[aria-label*="refund" i]'));

      const isRefundVisible = await refundBtn.first().isVisible({ timeout: 3000 }).catch(() => false);

      if (isRefundVisible) {
        // If the button exists in the DOM, it MUST be disabled for Receptionist role
        await expect(refundBtn.first()).toBeDisabled();
      } else {
        // Button is completely hidden from view — valid RBAC UI enforcement
        await expect(refundBtn.first()).toBeHidden();
      }
    });
  });
});

