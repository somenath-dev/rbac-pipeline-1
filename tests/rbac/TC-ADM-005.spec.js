// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-005
 * Role: Trainer
 * Type: NEGATIVE
 * Layer: UI (explicitly verified at the UI layer per instruction)
 * Test Scenario: Trainer attempts to view/extract employee salary and payroll records via UI
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Navigate to /staff or /staff/payroll as Trainer
 * 2. Inspect UI for any employee salary, payroll, or compensation data
 *
 * Expected Result:
 * Trainer is blocked from payroll views; zero employee salary or payroll records
 * are rendered or accessible in the UI.
 */
test.describe('TC-ADM-005: Trainer - UI Block on Employee Salary & Payroll Records', () => {
  test('TC-ADM-005: Trainer cannot view or access employee salary and payroll records in the UI', async ({ trainerPage: page }) => {

    // -----------------------------------------------------------------
    // Step 1: Attempt to navigate to payroll / salary view as Trainer
    // -----------------------------------------------------------------
    await test.step('1. Navigate to /staff/payroll and /staff as Trainer', async () => {
      await page.goto('/staff/payroll');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Step 2: Verify zero salary and payroll records exposed via UI
    // -----------------------------------------------------------------
    await test.step('2. Verify Trainer is blocked and zero payroll/salary records are visible in UI', async () => {
      const currentUrl = page.url();

      // If the app redirects Trainer away from staff/payroll
      if (!currentUrl.includes('/staff/payroll')) {
        await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
      } else {
        // If the URL remains at /staff/payroll, ensure zero sensitive payroll data is rendered
        const payrollTable = page.locator('table, [role="grid"], .MuiDataGrid-root')
          .filter({ hasText: /salary|payroll|ctc|compensation|hourly rate|wage/i });

        // Assert that any salary/compensation grid is absent or contains zero rows
        const hasPayrollGrid = await payrollTable.first().isVisible({ timeout: 3000 }).catch(() => false);
        if (hasPayrollGrid) {
          const payrollRows = payrollTable.locator('.MuiDataGrid-row, tbody tr');
          const rowCount = await payrollRows.count();
          expect(rowCount, 'Payroll table should have zero employee salary rows for Trainer').toBe(0);
        }

        // Verify salary/compensation text or currency figures are not exposed
        const salaryText = page.locator('text=/salary|payroll|compensation|gross pay|net pay/i');
        const isSalaryMentioned = await salaryText.first().isVisible({ timeout: 2000 }).catch(() => false);

        if (isSalaryMentioned) {
          // If the page mentions payroll, ensure there are no visible dollar/rupee salary amounts
          const salaryAmounts = page.locator('.MuiTypography-root, td, span')
            .filter({ hasText: /₹\s*[\d,]+\s*(per month|\/mo|salary)/i });
          await expect(salaryAmounts).toBeHidden({ timeout: 2000 });
        }
      }

      // Also verify sidebar navigation does not expose Payroll or Staff links
      const staffNavLink = page.getByRole('link', { name: /^staff$/i })
        .or(page.locator('a[href="/staff"], a[href*="payroll"]'));
      await expect(staffNavLink).toBeHidden({ timeout: 3000 });
    });
  });
});

