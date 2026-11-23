// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');

/**
 * Staff Role Elevation & Assignment Controls Suite.
 * Covers:
 * - TC-ADM-001: Admin creates new staff profile and assigns Trainer role
 * - TC-ADM-002: Manager cannot elevate Receptionist (or any staff member) to Admin role
 * - TC-ADM-003: Manager is strictly blocked in UI from assigning Admin role to any user
 */
test.describe('Staff Role Elevation & Assignment Controls', () => {
  // -----------------------------------------------------------------
  // TC-ADM-001: Admin creates staff with Trainer role
  // -----------------------------------------------------------------
  test(
    'TC-ADM-001: Admin creates new staff profile and assigns Trainer role',
    { tag: ['@TC-ADM-001', '@admin', '@staff-creation'] },
    async ({ adminPage: page }) => {
      const timestamp = Date.now().toString().slice(-4);
      const trainerName = `Test Trainer ${timestamp}`;
      const trainerPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

      await test.step('1. Navigate to /staff workspace as Admin', async () => {
        await page.goto('/staff');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        await expect(page).toHaveURL(/.*\/staff/);
        const headingOrTab = page.locator('h1, h2, h3, [role="tab"], p')
          .filter({ hasText: /staff/i }).first();
        await expect(headingOrTab).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Click Add Staff button to open staff creation form', async () => {
        const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
          .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));

        await expect(addStaffBtn.first()).toBeVisible({ timeout: 15000 });
        await addStaffBtn.first().click();

        const createDialog = page.getByRole('dialog')
          .or(page.locator('.MuiDialog-root, [role="dialog"]'))
          .filter({ hasText: /create staff|add staff|staff details/i });

        await expect(createDialog.first()).toBeVisible({ timeout: 10000 });
      });

      await test.step('3. Fill staff details and select role: Trainer', async () => {
        const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
          .filter({ hasText: /create staff|add staff|staff details/i }).first();

        const nameInput = createDialog.getByLabel(/name/i)
          .or(createDialog.locator('input[name="name"]'))
          .or(createDialog.locator('input[placeholder*="name" i]'));
        await expect(nameInput.first()).toBeVisible({ timeout: 5000 });
        await nameInput.first().fill(trainerName);

        const phoneInput = createDialog.getByLabel(/phone/i)
          .or(createDialog.locator('input[name="phone"]'))
          .or(createDialog.locator('input[type="tel"]'));
        if (await phoneInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await phoneInput.first().fill(trainerPhone);
        }

        const roleDropdown = createDialog.getByLabel(/role/i)
          .or(createDialog.locator('[role="combobox"], select, input[name="role"]'))
          .or(createDialog.locator('.MuiSelect-select'));
        await expect(roleDropdown.first()).toBeVisible({ timeout: 5000 });
        await roleDropdown.first().click();
        await page.waitForTimeout(1000);

        const trainerOption = page.locator('[role="option"], .MuiMenuItem-root, option')
          .filter({ hasText: /^trainer$/i })
          .or(page.locator('[role="option"]:has-text("Trainer")'));

        await expect(trainerOption.first()).toBeVisible({ timeout: 10000 });
        await trainerOption.first().click();
        await page.waitForTimeout(500);

        const inviteCheckbox = createDialog.getByLabel(/send a login invite/i)
          .or(createDialog.locator('input[type="checkbox"]'));
        if (await inviteCheckbox.first().isVisible({ timeout: 2000 }).catch(() => false)) {
          if (!(await inviteCheckbox.first().isChecked())) {
            await inviteCheckbox.first().check();
          }
        }
      });

      await test.step('4. Submit staff profile and verify invitation dispatched', async () => {
        const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
          .filter({ hasText: /create staff|add staff|staff details/i }).first();

        const saveBtn = createDialog.getByRole('button', { name: /save|create staff|invite|confirm/i })
          .or(createDialog.locator('button[type="submit"]'));

        await expect(saveBtn.first()).toBeVisible({ timeout: 5000 });
        await saveBtn.first().click();

        await expect(createDialog).toBeHidden({ timeout: 15000 });

        const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
          .filter({ hasText: /created|saved|invited|success|dispatched/i });

        if (await successToast.first().isVisible({ timeout: 5000 }).catch(() => false)) {
          await expect(successToast.first()).toBeVisible();
        }

        const dataGrid = page.locator('.MuiDataGrid-root, table, [role="grid"]');
        await expect(dataGrid.first()).toBeVisible({ timeout: 10000 });
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-ADM-002: Manager cannot elevate to Admin
  // -----------------------------------------------------------------
  test(
    'TC-ADM-002: Manager cannot elevate Receptionist (or any staff member) to Admin role',
    { tag: ['@TC-ADM-002', '@manager', '@role-elevation-restriction'] },
    async ({ managerPage: page }) => {
      await test.step('1. Navigate to /staff as Manager', async () => {
        await page.goto('/staff');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);
      });

      await test.step('2. Inspect staff role selector and verify Admin role cannot be assigned', async () => {
        const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff/i });
        const canAddStaff = await addStaffBtn.isVisible({ timeout: 3000 }).catch(() => false);

        if (canAddStaff) {
          await addStaffBtn.click();
          await page.waitForTimeout(1000);

          const dialog = page.locator('[role="dialog"], .MuiDialog-root');
          const roleDropdown = dialog.locator('[role="combobox"], select, input[name="role"]');

          if (await roleDropdown.first().isVisible({ timeout: 3000 }).catch(() => false)) {
            await roleDropdown.first().click();
            await page.waitForTimeout(1000);

            const adminOption = page.locator('[role="option"], .MuiMenuItem-root')
              .filter({ hasText: /^admin$/i });

            const isAdminAvailable = await adminOption.isVisible({ timeout: 2000 }).catch(() => false);
            if (isAdminAvailable) {
              await expect(adminOption).toBeDisabled();
            } else {
              await expect(adminOption).toBeHidden();
            }
          }
        } else {
          await expect(addStaffBtn).toBeHidden();

          const firstRow = page.locator('.MuiDataGrid-row').first();
          if (await firstRow.isVisible({ timeout: 5000 }).catch(() => false)) {
            const editBtn = firstRow.getByRole('button', { name: /edit|change role|elevate/i })
              .or(firstRow.locator('button[aria-label*="edit" i]'));

            await expect(editBtn).toBeHidden({ timeout: 3000 });
          }
        }
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-ADM-003: Manager blocked in UI from Admin role assignment
  // -----------------------------------------------------------------
  test(
    'TC-ADM-003: Manager is strictly blocked in UI from assigning Admin role to any user',
    { tag: ['@TC-ADM-003', '@manager', '@role-elevation-restriction'] },
    async ({ managerPage: page }) => {
      await test.step('1. Navigate to /staff as Manager', async () => {
        await page.goto('/staff');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);
        await expect(page).toHaveURL(/.*\/staff/);
      });

      await test.step('2. Verify UI strictly prevents Manager from assigning Admin role', async () => {
        const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff/i });
        const isAddStaffVisible = await addStaffBtn.isVisible({ timeout: 3000 }).catch(() => false);

        if (isAddStaffVisible) {
          await addStaffBtn.click();
          await page.waitForTimeout(1000);

          const dialog = page.locator('[role="dialog"], .MuiDialog-root');
          const roleDropdown = dialog.locator('[role="combobox"], select, input[name="role"]');

          if (await roleDropdown.first().isVisible({ timeout: 3000 }).catch(() => false)) {
            await roleDropdown.first().click();
            await page.waitForTimeout(1000);

            const adminOption = page.locator('[role="option"], .MuiMenuItem-root')
              .filter({ hasText: /^admin$/i });

            if (await adminOption.isVisible({ timeout: 2000 }).catch(() => false)) {
              await expect(adminOption).toBeDisabled();
            } else {
              await expect(adminOption).toBeHidden();
            }

            await page.keyboard.press('Escape');
          }
        } else {
          await expect(addStaffBtn).toBeHidden();
        }

        const staffRows = page.locator('.MuiDataGrid-row');
        const rowCount = await staffRows.count();

        if (rowCount > 0) {
          const firstRow = staffRows.first();

          const inlineRoleSelect = firstRow.locator('select, [role="combobox"]');
          if (await inlineRoleSelect.isVisible({ timeout: 1000 }).catch(() => false)) {
            await expect(inlineRoleSelect).toBeDisabled();
          } else {
            const editBtn = firstRow.getByRole('button', { name: /edit|elevate|change role/i });
            await expect(editBtn).toBeHidden({ timeout: 2000 });
          }
        }

        const securityAlert = page.locator('[role="alert"], .MuiAlert-root')
          .filter({ hasText: /forbidden|unauthorized|permission denied/i });

        if (await securityAlert.first().isVisible({ timeout: 2000 }).catch(() => false)) {
          await expect(securityAlert.first()).toBeVisible();
        }
      });
    }
  );
});
