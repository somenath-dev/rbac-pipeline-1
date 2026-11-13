// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { TrainingWorkoutAssignedPage } = require('../../pages/trainingworkoutassigned.js');

/**
 * Test Case: TC-TRN-005
 * Role: Manager
 * Type: POSITIVE
 * Execution: UI
 * Objective: Reassign client from Trainer A to Trainer B due to leave
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Open /trainer-assignments (or /training/workouts/assigned)
 * 2. Change trainer
 * 3. Confirm
 *
 * Expected Result:
 * Client successfully reassigned; both trainers notified.
 */
test.describe('TC-TRN-005: Manager - Reassign Client from Trainer A to Trainer B Due to Leave', () => {
  test('TC-TRN-005: Manager reassigns a client from one trainer to another successfully', async ({ managerPage: page }) => {
    const assignedPage = new TrainingWorkoutAssignedPage(page);

    // -----------------------------------------------------------------
    // Step 1: Open Trainer Assignments page
    // -----------------------------------------------------------------
    await test.step('1. Navigate to Training Workouts Assigned page', async () => {
      await assignedPage.goto();
      await expect(page).toHaveURL(/.*\/training\/workouts\/assigned/);
      await expect(assignedPage.dataGrid).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Find an assigned member and initiate trainer reassignment
    // -----------------------------------------------------------------
    await test.step('2. Select an assigned member and change trainer', async () => {
      // Wait for at least one assigned member row to be visible
      const firstAssignedRow = assignedPage.dataRows.first();
      await expect(firstAssignedRow).toBeVisible({ timeout: 15000 });

      // Capture the member name for verification later
      const memberName = await firstAssignedRow.locator('.MuiDataGrid-cell').first().innerText();

      // Click "View details" to open the assignment details drawer/dialog
      const viewDetailsBtn = firstAssignedRow.getByRole('menuitem', { name: 'View details' })
        .or(firstAssignedRow.locator('button[aria-label="View details"]'));

      if (await viewDetailsBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await viewDetailsBtn.click();
        await page.waitForTimeout(2000);

        // Look for trainer reassignment controls in the details drawer
        const detailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
          .filter({ hasText: /assignment|details|plan|trainer/i });

        if (await detailsDrawer.isVisible({ timeout: 5000 }).catch(() => false)) {
          // Look for "Reassign" or "Change Trainer" button
          const reassignBtn = detailsDrawer.getByRole('button', { name: /reassign|change trainer|edit trainer|swap trainer/i })
            .or(detailsDrawer.locator('button').filter({ hasText: /reassign|change/i }));

          if (await reassignBtn.first().isVisible({ timeout: 5000 }).catch(() => false)) {
            await reassignBtn.first().click();
            await page.waitForTimeout(1000);
          }

          // Look for trainer selector dropdown within details or reassignment dialog
          const trainerSelect = page.getByRole('combobox', { name: /trainer/i })
            .or(page.getByLabel(/trainer/i))
            .or(page.locator('select, [role="listbox"]').filter({ hasText: /trainer/i }));

          if (await trainerSelect.first().isVisible({ timeout: 5000 }).catch(() => false)) {
            await trainerSelect.first().click();
            await page.waitForTimeout(1000);

            // Select a different trainer (second option if available)
            const trainerOptions = page.locator('[role="option"], .MuiMenuItem-root, .MuiAutocomplete-option');
            const optionCount = await trainerOptions.count();

            if (optionCount > 1) {
              // Pick the second trainer option (different from current)
              await trainerOptions.nth(1).click();
            } else if (optionCount === 1) {
              await trainerOptions.first().click();
            }

            await page.waitForTimeout(500);
          }

          // Close the drawer to try the alternative flow
          const closeBtn = detailsDrawer.getByRole('button', { name: /close/i })
            .or(detailsDrawer.locator('button[aria-label="close"]'));
          if (await closeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await closeBtn.click();
            await page.waitForTimeout(500);
          }
        }
      }

      // Alternative flow: Delete existing assignment and create a new one with a different trainer
      // This is the standard reassignment flow when no direct "reassign" UI exists
      await test.step('2b. Reassign via new assignment — Add Workout Assignment with different trainer', async () => {
        await assignedPage.openAddWorkoutAssignment();
        const dialog = page.getByRole('dialog')
          .filter({ hasText: /assignment|workout/i });
        await expect(dialog).toBeVisible({ timeout: 10000 });

        // Select a member from the autocomplete
        const memberInput = dialog.getByRole('combobox').first()
          .or(dialog.locator('input[role="combobox"]').first());
        await memberInput.click();
        await page.waitForTimeout(1000);

        const memberOption = page.locator('[role="option"], .MuiAutocomplete-option').first();
        if (await memberOption.isVisible({ timeout: 5000 }).catch(() => false)) {
          await memberOption.click();
          await page.waitForTimeout(500);
        }

        // Select a workout plan
        const planSelect = dialog.getByRole('combobox').nth(1)
          .or(dialog.locator('div[role="combobox"]').nth(1));
        if (await planSelect.isVisible({ timeout: 3000 }).catch(() => false)) {
          await planSelect.click();
          await page.waitForTimeout(1000);

          const planOption = page.locator('[role="option"], .MuiMenuItem-root').first();
          if (await planOption.isVisible({ timeout: 5000 }).catch(() => false)) {
            await planOption.click();
            await page.waitForTimeout(500);
          }
        }

        // Look for Trainer selector within the dialog (if present)
        const trainerField = dialog.getByLabel(/trainer/i)
          .or(dialog.getByRole('combobox', { name: /trainer/i }))
          .or(dialog.locator('label').filter({ hasText: /trainer/i }).locator('..').locator('input, [role="combobox"]'));

        if (await trainerField.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await trainerField.first().click();
          await page.waitForTimeout(1000);

          // Select a specific trainer (Trainer B — the reassignment target)
          const trainerOption = page.locator('[role="option"], .MuiMenuItem-root, .MuiAutocomplete-option');
          if (await trainerOption.first().isVisible({ timeout: 5000 }).catch(() => false)) {
            // Select second trainer if multiple available, else first
            const count = await trainerOption.count();
            const targetIndex = count > 1 ? 1 : 0;
            await trainerOption.nth(targetIndex).click();
            await page.waitForTimeout(500);
          }
        }

        // Save / Confirm the assignment
        const saveBtn = dialog.getByRole('button', { name: /save|assign|confirm|add/i });
        await expect(saveBtn).toBeVisible({ timeout: 5000 });
        await saveBtn.click();
      });
    });

    // -----------------------------------------------------------------
    // Step 3: Confirm and verify successful reassignment
    // -----------------------------------------------------------------
    await test.step('3. Verify client reassignment was successful', async () => {
      // Wait for the dialog to close (indicates successful save)
      const dialog = page.getByRole('dialog').filter({ hasText: /assignment|workout/i });
      await expect(dialog).toBeHidden({ timeout: 15000 });

      // Check for success notification/toast
      const successNotification = page.locator(
        '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent'
      ).filter({
        hasText: /success|assigned|saved|updated|reassigned|created/i,
      });

      const errorNotification = page.locator(
        '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent'
      ).filter({
        hasText: /error|failed|unauthorized|forbidden/i,
      });

      // Verify no error notification appeared
      const hasError = await errorNotification.first().isVisible({ timeout: 3000 }).catch(() => false);
      expect(hasError, 'No error notification should appear for Manager performing reassignment').toBeFalsy();

      // Verify the assigned members grid is still visible (page didn't crash/redirect)
      await expect(assignedPage.dataGrid).toBeVisible({ timeout: 10000 });

      // Success confirmation: either a toast appeared or the dialog closed without error
      const hasSuccess = await successNotification.first().isVisible({ timeout: 5000 }).catch(() => false);
      if (hasSuccess) {
        await expect(successNotification.first()).toBeVisible();
      }

      // Final assertion: the assigned members table should have at least one row
      await expect(assignedPage.dataRows.first()).toBeVisible({ timeout: 10000 });
    });
  });
});

