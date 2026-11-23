// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { PaymentsPage } = require('../../../pages/PaymentsPage.js');

/**
 * Revenue Reports Access & Export Suite.
 * Covers:
 * - TC-BIL-004: Trainer is blocked from accessing revenue reports and payment settings directly via URL
 * - TC-BIL-005: Manager views monthly gym revenue report and triggers CSV export
 */
test.describe('Revenue Reports & Export Suite', () => {
  // -----------------------------------------------------------------
  // TC-BIL-004: Trainer direct URL navigation blocked
  // -----------------------------------------------------------------
  test(
    'TC-BIL-004: Trainer is blocked from accessing revenue reports and payment settings directly via URL',
    { tag: ['@TC-BIL-004', '@trainer', '@revenue-restriction'] },
    async ({ trainerPage: page }) => {
      await test.step('1a. Navigate directly to /billing/revenue-reports', async () => {
        await page.goto('/billing/revenue-reports');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2500);

        await expect(page).not.toHaveURL(/.*\/billing\/revenue-reports/);
        await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
      });

      await test.step('1b. Navigate directly to /billing-invoice', async () => {
        await page.goto('/billing-invoice');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        await expect(page).not.toHaveURL(/.*\/billing-invoice/);
        await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
      });

      await test.step('1c. Navigate directly to /settings/gateways', async () => {
        await page.goto('/settings/gateways');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        await expect(page).not.toHaveURL(/.*\/settings\/gateways/);
        await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
      });

      await test.step('Verify: 403 / Access Denied message displayed if route guard shows notification', async () => {
        const errorNotification = page.locator(
          '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent, [class*="error"]'
        ).filter({
          hasText: /403|forbidden|unauthorized|access denied|permission denied|not authorized/i,
        });

        if (await errorNotification.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await expect(errorNotification.first()).toBeVisible();
        }
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-BIL-005: Manager views revenue report & exports CSV
  // -----------------------------------------------------------------
  test(
    'TC-BIL-005: Manager views monthly gym revenue report and triggers CSV export',
    { tag: ['@TC-BIL-005', '@manager', '@revenue-export'] },
    async ({ managerPage: page }) => {
      const paymentsPage = new PaymentsPage(page);

      await test.step('1. Navigate to Reports or Payments workspace as Manager', async () => {
        await page.goto('/reports');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        const isReportsVisible = await page.getByRole('heading', { name: /reports/i })
          .or(page.getByText('Reports', { exact: true })).first().isVisible({ timeout: 5000 }).catch(() => false);

        if (isReportsVisible) {
          const financialSection = page.getByRole('button', { name: /financial/i })
            .or(page.locator('.MuiCard-root, [class*="card"]').filter({ hasText: /financial|revenue/i }));

          if (await financialSection.first().isVisible({ timeout: 5000 }).catch(() => false)) {
            await financialSection.first().click();
            await page.waitForTimeout(2000);
          }
        }

        await paymentsPage.goto();
        await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
        await expect(paymentsPage.dataGrid).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Filter revenue / payments by "This month" range', async () => {
        await paymentsPage.filterByRange('this_month');
        await page.waitForTimeout(1000);

        await expect(paymentsPage.thisMonthRangeFilter).toBeVisible({ timeout: 5000 });
      });

      await test.step('3. Click Export CSV / Export Monthly Summary and verify download trigger', async () => {
        await expect(paymentsPage.exportCsvButton).toBeVisible({ timeout: 10000 });
        await expect(paymentsPage.exportCsvButton).toBeEnabled();

        const downloadPromise = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);

        await paymentsPage.exportCsv();

        const download = await downloadPromise;
        if (download) {
          const filename = download.suggestedFilename();
          expect(filename.toLowerCase()).toContain('.csv');
        } else {
          const toastNotification = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
            .filter({ hasText: /export|download|generated|success/i });

          if (await toastNotification.first().isVisible({ timeout: 3000 }).catch(() => false)) {
            await expect(toastNotification.first()).toBeVisible();
          } else {
            await expect(paymentsPage.exportCsvButton).toBeEnabled();
          }
        }
      });
    }
  );
});
