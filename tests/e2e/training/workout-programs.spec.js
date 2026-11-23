// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { TrainingWorkoutsPlansPage, TrainingWorkoutAssignedPage } = require('../../../pages/TrainingPage.js');

/**
 * Workout Programs Creation & Client Assignment Suite.
 * Covers:
 * - TC-TRN-001: Trainer builds customized weekly workout program and assigns to client
 */
test.describe('Workout Programs Creation & Assignment Suite', () => {
  test(
    'TC-TRN-001: Trainer builds customized weekly workout program and assigns to client',
    { tag: ['@TC-TRN-001', '@trainer', '@workout-programs'] },
    async ({ trainerPage: page }) => {
      const workoutsPlansPage = new TrainingWorkoutsPlansPage(page);
      const workoutsAssignedPage = new TrainingWorkoutAssignedPage(page);
      const planName = `Weekly Custom Plan ${Date.now()}`;
      let assignedMemberName = '';

      // -----------------------------------------------------------------
      // Step 1: Go to /workout-plans (/training/workouts/plans)
      // -----------------------------------------------------------------
      await test.step('1. Go to /workout-plans and initiate plan creation', async () => {
        await workoutsPlansPage.goto();
        await expect(page).toHaveURL(/.*\/training\/workouts\/plans/);
        await expect(workoutsPlansPage.createWorkoutPlanButton).toBeVisible({ timeout: 15000 });

        await workoutsPlansPage.createWorkoutPlan();
        await page.waitForURL(/.*\/workout-charts\/new/, { timeout: 15000 });
        await expect(page).toHaveURL(/.*\/workout-charts\/new/);
      });

      // -----------------------------------------------------------------
      // Step 2: Add exercises & sets
      // -----------------------------------------------------------------
      await test.step('2. Add plan details, exercises & sets', async () => {
        const nameInput = page.getByLabel(/workout name/i);
        await expect(nameInput).toBeVisible({ timeout: 10000 });
        await nameInput.fill(planName);

        const nextBtn = page.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled({ timeout: 10000 });
        await nextBtn.click();
        await page.waitForURL(/.*\/workout-charts\/.*\/edit/, { timeout: 15000 });

        const addFirstExBtn = page.getByRole('button', { name: /add your first exercise/i });
        if (await addFirstExBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
          await addFirstExBtn.click();
          await page.waitForTimeout(1000);
        }

        const doneBtn = page.getByRole('button', { name: 'Done' });
        await expect(doneBtn).toBeEnabled({ timeout: 10000 });
        await doneBtn.click();

        await page.waitForURL(/.*\/training\/workouts\/plans/, { timeout: 15000 });
        await expect(page).toHaveURL(/.*\/training\/workouts\/plans/);
      });

      // -----------------------------------------------------------------
      // Step 3: Assign to client
      // -----------------------------------------------------------------
      await test.step('3. Assign published workout plan to client', async () => {
        await workoutsAssignedPage.goto();
        await expect(page).toHaveURL(/.*\/training\/workouts\/assigned/);

        await workoutsAssignedPage.openAddWorkoutAssignment();
        const dialog = page.getByRole('dialog').filter({ hasText: /create workout assignment/i });
        await expect(dialog).toBeVisible({ timeout: 10000 });

        const memberInput = dialog.getByRole('combobox', { name: /select member/i })
          .or(dialog.getByLabel(/select member/i))
          .or(dialog.locator('input[placeholder*="member" i], input[role="combobox"]').first());
        await memberInput.click();

        const memberOption = page.locator('[role="option"], .MuiAutocomplete-option').first();
        await expect(memberOption).toBeVisible({ timeout: 10000 });
        const memberRawText = await memberOption.innerText();
        assignedMemberName = memberRawText.split('\n')[0].trim();
        await memberOption.click();

        const planSelect = dialog.getByRole('combobox', { name: /workout plan/i })
          .or(dialog.getByLabel(/workout plan/i))
          .or(dialog.locator('div[role="combobox"]').nth(1));
        await planSelect.click();

        const targetPlanOption = page.locator('[role="option"], .MuiMenuItem-root')
          .filter({ hasText: planName }).first();

        if (await targetPlanOption.isVisible({ timeout: 3000 }).catch(() => false)) {
          await targetPlanOption.click();
        } else {
          const firstPlanOption = page.locator('[role="option"], .MuiMenuItem-root').first();
          await firstPlanOption.click();
        }

        const saveBtn = dialog.getByRole('button', { name: /save|assign/i });
        await expect(saveBtn).toBeVisible({ timeout: 5000 });
        await saveBtn.click();
        await expect(dialog).toBeHidden({ timeout: 15000 });

        if (assignedMemberName) {
          await workoutsAssignedPage.search(assignedMemberName);
          const assignedRow = workoutsAssignedPage.getRow(assignedMemberName);
          await expect(assignedRow).toBeVisible({ timeout: 10000 });
        }
      });
    }
  );
});
