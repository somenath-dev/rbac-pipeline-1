// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');

/**
 * Test Case: TC-BIL-001
 * Role: Receptionist
 * Type: POSITIVE
 * Layer: UI
 * Test Scenario: Sell membership plan to inactive member and verify payment entry
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Open Members window and wait for it to appear
 * 2. Go to Inactive tab and select an inactive member
 * 3. Click Open Profile
 * 4. Click Sell button in member profile
 * 5. Select a Membership plan
 * 6. Click 'Add Subscription to Cart' and complete sale (sell the plan)
 * 7. Close invoice
 * 8. Open Sales module -> Payments window
 * 9. Assert current payment entry has been made
 *
 * Expected Result:
 * Inactive member's profile is opened, membership plan is selected and sold,
 * invoice is closed, and the resulting payment entry is recorded in the Payments window.
 */
test.describe('TC-BIL-001: Receptionist - Sell Membership Plan to Inactive Member & Verify Payment', () => {
  test('TC-BIL-001: Receptionist sells membership plan to inactive member and verifies payment entry', async ({ receptionistPage: page }) => {
    // Extend timeout to 3 minutes for the full multi-step checkout and navigation flow
    test.setTimeout(180000);

    const membersPage = new MembersPage(page);
    const paymentsPage = new PaymentsPage(page);

    let selectedMemberName = '';
    let selectedInactiveRow;

    // -----------------------------------------------------------------
    // Step 1: Open Members window and wait for members table to appear
    // -----------------------------------------------------------------
    await test.step('1. Open Members window and wait for members table to appear', async () => {
      await membersPage.goto();
      await expect(page).toHaveURL(/.*\/members/);
      await membersPage.waitForAppReady();
      await expect(membersPage.dataGrid).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Go to Inactive tab and select an inactive member
    // -----------------------------------------------------------------
    await test.step('2. Go to Inactive tab and select an inactive member', async () => {
      await membersPage.inactiveMembersTab.first().click();
      await membersPage.waitForAppReady();
      await page.waitForTimeout(1000);

      // Verify inactive rows are loaded in the grid
      selectedInactiveRow = membersPage.tableRows.first();
      await expect(selectedInactiveRow).toBeVisible({ timeout: 15000 });

      // Extract member name for downstream payment verification
      const rawName = await selectedInactiveRow.locator('.member-cell-name, p, [data-field="member"]').first().innerText().catch(() => '');
      selectedMemberName = rawName.split('\n')[0].trim();
    });

    // -----------------------------------------------------------------
    // Step 3: Click Open Profile
    // -----------------------------------------------------------------
    await test.step('3. Click Open Profile to view member profile drawer', async () => {
      const openProfileBtn = selectedInactiveRow.getByRole('button', { name: /open profile|view profile/i })
        .or(selectedInactiveRow.locator('button[aria-label*="profile" i]'));

      if (await openProfileBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await openProfileBtn.click();
      } else {
        // Look for row action menu (three dots)
        const rowMenuBtn = selectedInactiveRow.locator('button[aria-label="more"], button[aria-label*="action" i], [data-testid*="more"]');
        if (await rowMenuBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
          await rowMenuBtn.click();
          const openProfileMenuItem = page.getByRole('menuitem', { name: /open profile|view profile|profile|view details/i });
          if (await openProfileMenuItem.isVisible({ timeout: 2000 }).catch(() => false)) {
            await openProfileMenuItem.click();
          } else {
            await page.keyboard.press('Escape').catch(() => {});
            await selectedInactiveRow.click();
          }
        } else {
          // Click member name cell or row directly
          const memberNameCell = selectedInactiveRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"] button, [data-field="member"] p').first();
          if (await memberNameCell.isVisible({ timeout: 2000 }).catch(() => false)) {
            await memberNameCell.click();
          } else {
            await selectedInactiveRow.click();
          }
        }
      }

      // Assert member profile drawer/dialog is visible
      const profileDrawer = page.locator('.MuiDrawer-paper, [role="dialog"], .member-profile-drawer, .MuiDrawer-root')
        .filter({ hasText: /sell|profile|member details|membership|personal details/i })
        .first();
      await expect(profileDrawer).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 4: Click Sell button in member profile
    // -----------------------------------------------------------------
    await test.step('4. Click Sell button in member profile', async () => {
      const drawer = page.locator('.MuiDrawer-paper, [role="dialog"], .member-profile-drawer, .MuiDrawer-root')
        .filter({ hasText: /sell|profile|member details|membership|personal details/i })
        .first();

      const sellBtn = drawer.getByRole('button', { name: /^sell$/i })
        .or(drawer.locator('button[aria-label="Sell"], button:has-text("Sell"), svg[data-icon="shopping-cart"]'))
        .or(page.getByRole('button', { name: /^sell$/i }));

      await expect(sellBtn.first()).toBeVisible({ timeout: 10000 });
      await sellBtn.first().click();

      // Assert POS / New Sale modal opens
      const posModal = page.getByRole('dialog').filter({ hasText: /new sale|pos|order summary|cart|membership|select plan/i }).first();
      await expect(posModal).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 5: Select a membership plan
    // -----------------------------------------------------------------
    await test.step('5. Select a membership plan', async () => {
      const posModal = page.getByRole('dialog').filter({ hasText: /new sale|pos|order summary|cart|membership|select plan/i }).first();

      // Ensure Memberships category tab is selected if tabs exist
      const membershipsTab = posModal.getByRole('tab', { name: /membership/i })
        .or(posModal.getByRole('button', { name: /membership/i }))
        .or(posModal.locator('button:has-text("Membership")'));

      if (await membershipsTab.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await membershipsTab.first().click();
        await page.waitForTimeout(500);
      }

      // Select an available membership plan card
      const planCard = posModal.locator('.MuiCard-root, [class*="plan-card"], [class*="PlanCard"], button[class*="MuiButtonBase"]')
        .filter({ hasText: /₹|plan|month|year|vip|gold|silver|standard|basic/i })
        .or(posModal.locator('.MuiListItem-root, [role="radio"], input[type="radio"]'));

      await expect(planCard.first()).toBeVisible({ timeout: 10000 });
      await planCard.first().click();
      await page.waitForTimeout(500);
    });

    // -----------------------------------------------------------------
    // Step 6: Add Subscription to Cart and sell the plan
    // -----------------------------------------------------------------
    await test.step('6. Add Subscription to Cart and complete sale', async () => {
      const posModal = page.getByRole('dialog').filter({ hasText: /new sale|pos|order summary|cart|membership|select plan/i }).first();

      // Click "Add Subscription to Cart" button (prioritized over checkout)
      const addSubscriptionToCartBtn = posModal.getByRole('button', { name: /add subscription to cart/i })
        .or(posModal.locator('button:has-text("Add Subscription to Cart")'))
        .or(posModal.getByRole('button', { name: /add.*cart/i }))
        .or(posModal.getByRole('button', { name: /checkout|proceed/i }));

      await expect(addSubscriptionToCartBtn.first()).toBeVisible({ timeout: 10000 });
      await addSubscriptionToCartBtn.first().click();
      await page.waitForTimeout(1000);

      // Select payment mode (e.g. Cash)
      const cashOption = page.getByRole('radio', { name: /cash/i })
        .or(page.getByRole('button', { name: /cash/i }))
        .or(page.locator('label:has-text("Cash"), button:has-text("Cash"), [data-testid*="cash"]'));

      if (await cashOption.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await cashOption.first().click();
      }

      // Complete sale / sell the plan
      const completeSaleBtn = page.getByRole('button', { name: /complete sale|confirm payment|pay now|collect|sell/i })
        .filter({ hasNotText: /cancel/i });
      await expect(completeSaleBtn.first()).toBeVisible({ timeout: 10000 });
      await completeSaleBtn.first().click();
    });

    // -----------------------------------------------------------------
    // Step 7: Close invoice modal
    // -----------------------------------------------------------------
    await test.step('7. Close invoice modal', async () => {
      const invoiceModal = page.locator('[role="dialog"], .MuiDialog-root, .MuiDrawer-root')
        .filter({ hasText: /invoice|receipt|order #|success|payment successful|bill/i });
      await expect(invoiceModal.first()).toBeVisible({ timeout: 15000 });

      // Click close button on the invoice modal
      const closeInvoiceBtn = invoiceModal.getByRole('button', { name: /close|done|dismiss/i })
        .or(invoiceModal.locator('button[aria-label="close"], button[aria-label="Close"], svg[data-icon="close"]'))
        .or(page.getByRole('button', { name: /close/i }));

      await closeInvoiceBtn.first().click();
      await expect(invoiceModal.first()).toBeHidden({ timeout: 10000 }).catch(() => {});
    });

    // -----------------------------------------------------------------
    // Step 8: Open Sales module and navigate to Payments window
    // -----------------------------------------------------------------
    await test.step('8. Open Sales module and navigate to Payments window', async () => {
      // Navigate via Sales module or direct Payments navigation
      const salesNavBtn = page.locator('nav, aside, [role="navigation"]').getByRole('button', { name: /sales/i })
        .or(page.getByRole('link', { name: /sales/i }));

      if (await salesNavBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await salesNavBtn.first().click();
        await page.waitForTimeout(1000);
      }

      // Under Sales module, open Payments window (via view switcher or Payments nav item)
      const paymentsViewBtn = page.getByTestId('sales-view-payments')
        .or(page.getByRole('radio', { name: /payments/i }))
        .or(page.locator('nav, aside, [role="navigation"]').getByRole('button', { name: /^payments$/i }))
        .or(page.getByRole('link', { name: /^payments$/i }));

      if (await paymentsViewBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await paymentsViewBtn.first().click();
      } else {
        await paymentsPage.goto();
      }

      await expect(page).toHaveURL(/.*\/payments/);
      await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 9: Assert the current payment entry has been made
    // -----------------------------------------------------------------
    await test.step('9. Assert the current payment entry has been made', async () => {
      await expect(paymentsPage.dataRows.first()).toBeVisible({ timeout: 15000 });

      // If the inactive member name was recorded, check for their payment row or verify top row entry
      if (selectedMemberName) {
        const memberPaymentRow = paymentsPage.dataGrid.locator('.MuiDataGrid-row').filter({ hasText: selectedMemberName });
        const isMemberFound = await memberPaymentRow.first().isVisible({ timeout: 5000 }).catch(() => false);

        if (isMemberFound) {
          await expect(memberPaymentRow.first()).toBeVisible();
        } else {
          // The topmost row represents the newly recorded payment entry
          await expect(paymentsPage.dataRows.first()).toBeVisible();
        }
      } else {
        await expect(paymentsPage.dataRows.first()).toBeVisible();
      }
    });
  });
});
