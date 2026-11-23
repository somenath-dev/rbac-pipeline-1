// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');

/**
 * Staff Payroll & Sensitive Compensation Restriction Suite.
 * Covers:
 * - TC-ADM-005: Trainer cannot view or access employee salary and payroll records in the UI
 */
test.describe('Staff Payroll & Sensitive Compensation Restriction Suite', () => {
  test(
    'TC-ADM-005: Trainer cannot view or access employee salary and payroll records in the UI',
    { tag: ['@TC-ADM-005', '@trainer', '@payroll-restriction'] },
    async ({ trainerPage: page }) => {
      await test.step('1. Navigate to /staff/payroll and /staff as Trainer', async () => {
        await page.goto('/staff/payroll');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);
      });

      await test.step('2. Verify Trainer is blocked and zero payroll/salary records are visible in UI', async () => {
        const currentUrl = page.url();

        if (!currentUrl.includes('/staff/payroll')) {
          await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
        } else {
          const payrollTable = page.locator('table, [role="grid"], .MuiDataGrid-root')
            .filter({ hasText: /salary|payroll|ctc|compensation|hourly rate|wage/i });

          const hasPayrollGrid = await payrollTable.first().isVisible({ timeout: 3000 }).catch(() => false);
          if (hasPayrollGrid) {
            const payrollRows = payrollTable.locator('.MuiDataGrid-row, tbody tr');
            const rowCount = await payrollRows.count();
            expect(rowCount, 'Payroll table should have zero employee salary rows for Trainer').toBe(0);
          }

          const salaryText = page.locator('text=/salary|payroll|compensation|gross pay|net pay/i');
          const isSalaryMentioned = await salaryText.first().isVisible({ timeout: 2000 }).catch(() => false);

          if (isSalaryMentioned) {
            const salaryAmounts = page.locator('.MuiTypography-root, td, span')
              .filter({ hasText: /₹\s*[\d,]+\s*(per month|\/mo|salary)/i });
            await expect(salaryAmounts).toBeHidden({ timeout: 2000 });
          }
        }

        const staffNavLink = page.getByRole('link', { name: /^staff$/i })
          .or(page.locator('a[href="/staff"], a[href*="payroll"]'));
        await expect(staffNavLink).toBeHidden({ timeout: 3000 });
      });
    }
  );
});
