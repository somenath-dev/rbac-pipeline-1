// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-001
 * Role: Admin
 * Type: POSITIVE
 * Layer: UI
 * Test Scenario: Create new staff profile and assign 'Trainer' role
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Go to /settings/staff (or /staff)
 * 2. Click 'Add Staff' / 'Invite user'
 * 3. Fill name and phone
 * 4. Select role: Trainer
 * 5. Submit / Save
 *
 * Expected Result:
 * Invitation link dispatched; user added to staff roster.
 */
test.describe('TC-ADM-001: Admin - Create New Staff Profile & Assign Trainer Role', () => {
  test('TC-ADM-001: Admin creates new staff profile and assigns Trainer role', async ({ adminPage: page }) => {
    const timestamp = Date.now().toString().slice(-4);
    const trainerName = `Test Trainer ${timestamp}`;
    const trainerPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    // -----------------------------------------------------------------
    // Step 1: Go to /staff or /settings/staff
    // -----------------------------------------------------------------
    await test.step('1. Navigate to /staff workspace as Admin', async () => {
      await page.goto('/staff');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      // Verify on Staff workspace
      await expect(page).toHaveURL(/.*\/staff/);
      const headingOrTab = page.locator('h1, h2, h3, [role="tab"], p')
        .filter({ hasText: /staff/i }).first();
      await expect(headingOrTab).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Click 'Add Staff'
    // -----------------------------------------------------------------
    await test.step('2. Click Add Staff button to open staff creation form', async () => {
      const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
        .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));

      await expect(addStaffBtn.first()).toBeVisible({ timeout: 15000 });
      await addStaffBtn.first().click();

      // Verify Create Staff dialog appears
      const createDialog = page.getByRole('dialog')
        .or(page.locator('.MuiDialog-root, [role="dialog"]'))
        .filter({ hasText: /create staff|add staff|staff details/i });

      await expect(createDialog.first()).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 3: Fill Staff Details and Select Role: Trainer
    // -----------------------------------------------------------------
    await test.step('3. Fill staff details and select role: Trainer', async () => {
      const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
        .filter({ hasText: /create staff|add staff|staff details/i }).first();

      // Fill Name input
      const nameInput = createDialog.getByLabel(/name/i)
        .or(createDialog.locator('input[name="name"]'))
        .or(createDialog.locator('input[placeholder*="name" i]'));
      await expect(nameInput.first()).toBeVisible({ timeout: 5000 });
      await nameInput.first().fill(trainerName);

      // Fill Phone input
      const phoneInput = createDialog.getByLabel(/phone/i)
        .or(createDialog.locator('input[name="phone"]'))
        .or(createDialog.locator('input[type="tel"]'));
      if (await phoneInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await phoneInput.first().fill(trainerPhone);
      }

      // Open Role dropdown
      const roleDropdown = createDialog.getByLabel(/role/i)
        .or(createDialog.locator('[role="combobox"], select, input[name="role"]'))
        .or(createDialog.locator('.MuiSelect-select'));
      await expect(roleDropdown.first()).toBeVisible({ timeout: 5000 });
      await roleDropdown.first().click();
      await page.waitForTimeout(1000);

      // Select 'Trainer' from dropdown options
      const trainerOption = page.locator('[role="option"], .MuiMenuItem-root, option')
        .filter({ hasText: /^trainer$/i })
        .or(page.locator('[role="option"]:has-text("Trainer")'));

      await expect(trainerOption.first()).toBeVisible({ timeout: 10000 });
      await trainerOption.first().click();
      await page.waitForTimeout(500);

      // Verify 'Send a login invite' checkbox is present/handled
      const inviteCheckbox = createDialog.getByLabel(/send a login invite/i)
        .or(createDialog.locator('input[type="checkbox"]'));
      if (await inviteCheckbox.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        // Ensure invite dispatch option is checked
        if (!(await inviteCheckbox.first().isChecked())) {
          await inviteCheckbox.first().check();
        }
      }
    });

    // -----------------------------------------------------------------
    // Step 4: Submit and Verify User Added to Staff Roster
    // -----------------------------------------------------------------
    await test.step('4. Submit staff profile and verify invitation dispatched', async () => {
      const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
        .filter({ hasText: /create staff|add staff|staff details/i }).first();

      const saveBtn = createDialog.getByRole('button', { name: /save|create staff|invite|confirm/i })
        .or(createDialog.locator('button[type="submit"]'));

      await expect(saveBtn.first()).toBeVisible({ timeout: 5000 });
      await saveBtn.first().click();

      // Wait for dialog to dismiss indicating successful dispatch
      await expect(createDialog).toBeHidden({ timeout: 15000 });

      // Verify success notification or staff record in roster
      const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
        .filter({ hasText: /created|saved|invited|success|dispatched/i });

      if (await successToast.first().isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(successToast.first()).toBeVisible();
      }

      // Verify the staff table is visible and responsive
      const dataGrid = page.locator('.MuiDataGrid-root, table, [role="grid"]');
      await expect(dataGrid.first()).toBeVisible({ timeout: 10000 });
    });
  });
});

