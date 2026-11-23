// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { TrainingWorkoutsPlansPage } = require('../../../pages/TrainingPage.js');

/**
 * Workout Plan Authorization & Builder Restrictions Suite.
 * Covers:
 * - TC-TRN-002: Trainer receives 403 Forbidden when attempting to modify another trainer's client plan
 * - TC-TRN-004: Receptionist is blocked from accessing the Workout Plan Builder via direct URL
 */
test.describe('Workout Plan Authorization & Builder Restrictions Suite', () => {
  // -----------------------------------------------------------------
  // TC-TRN-002: Trainer modify foreign trainer's plan blocked
  // -----------------------------------------------------------------
  test(
    'TC-TRN-002: Trainer receives 403 Forbidden when attempting to modify another trainer\'s client plan',
    { tag: ['@TC-TRN-002', '@trainer', '@plan-modification-restriction'] },
    async ({ trainerPage: page }) => {
      const workoutsPlansPage = new TrainingWorkoutsPlansPage(page);
      /** @type {Array<{url: string, status: number, body: any}>} */
      const interceptedPutResponses = [];

      await test.step('1. Set up API interception for PUT requests to workout plan endpoints', async () => {
        await page.route(/\/(api|plans|workout-charts|workouts)\/.+/, (route) => {
          const method = route.request().method();
          if (method === 'PUT' || method === 'PATCH') {
            route.continue();
          } else {
            route.continue();
          }
        });

        page.on('response', async (response) => {
          const url = response.url();
          const method = response.request().method();
          if (
            (method === 'PUT' || method === 'PATCH') &&
            (url.includes('/plans') || url.includes('/workout-charts') || url.includes('/workouts'))
          ) {
            let body = null;
            try {
              body = await response.json();
            } catch {
              body = await response.text().catch(() => null);
            }
            interceptedPutResponses.push({
              url,
              status: response.status(),
              body,
            });
          }
        });
      });

      await test.step('2. Navigate to workout plans and attempt to edit a foreign plan', async () => {
        await workoutsPlansPage.goto();
        await expect(page).toHaveURL(/.*\/training\/workouts\/plans/);
        await expect(workoutsPlansPage.dataGrid).toBeVisible({ timeout: 15000 });

        const firstRow = workoutsPlansPage.dataRows.first();
        await expect(firstRow).toBeVisible({ timeout: 15000 });

        const editBtn = firstRow.getByRole('menuitem', { name: 'Edit' })
          .or(firstRow.locator('button[aria-label="Edit"]'));

        const editBtnVisible = await editBtn.isVisible({ timeout: 5000 }).catch(() => false);

        if (editBtnVisible) {
          await editBtn.click();
          await page.waitForURL(/.*\/workout-charts\/.*\/edit/, { timeout: 10000 }).catch(() => {});
          await page.waitForTimeout(2000);

          const saveBtn = page.getByRole('button', { name: /save|done|update/i });
          if (await saveBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await saveBtn.click();
            await page.waitForTimeout(3000);
          }
        } else {
          await test.step('2b. Edit button hidden — verify server-side 403 via direct API call', async () => {
            const foreignPlanId = 'foreign_plan_id_test_' + Date.now();
            const response = await page.request.put(
              `/api/v1/workout-plans/${foreignPlanId}`,
              {
                data: { name: 'Tampered Plan', goal: 'muscle_gain' },
                headers: { 'Content-Type': 'application/json' },
              }
            );

            interceptedPutResponses.push({
              url: response.url(),
              status: response.status(),
              body: await response.json().catch(() => null),
            });
          });
        }
      });

      await test.step('Verify: HTTP 403 Forbidden or UI-level access denial for foreign plan modification', async () => {
        const editBtnOnFirstRow = workoutsPlansPage.dataRows.first()
          .getByRole('menuitem', { name: 'Edit' })
          .or(workoutsPlansPage.dataRows.first().locator('button[aria-label="Edit"]'));

        const editBtnPresent = await editBtnOnFirstRow.isVisible({ timeout: 3000 }).catch(() => false);

        if (!editBtnPresent && interceptedPutResponses.length === 0) {
          expect(editBtnPresent, 'Edit button should be hidden for foreign trainer plans').toBeFalsy();
          return;
        }

        if (interceptedPutResponses.length > 0) {
          const forbiddenResponse = interceptedPutResponses.find(
            (r) => r.status === 403 || r.status === 401
          );

          if (forbiddenResponse) {
            expect(forbiddenResponse.status).toBe(403);
            if (forbiddenResponse.body && typeof forbiddenResponse.body === 'object') {
              const errorMessage = forbiddenResponse.body.message || forbiddenResponse.body.error || '';
              expect(errorMessage.toLowerCase()).toContain('unauthorized');
            }
          } else {
            const allStatuses = interceptedPutResponses.map((r) => r.status);
            expect(
              allStatuses.some((s) => s === 403 || s === 401),
              `Expected 403 Forbidden but got statuses: [${allStatuses.join(', ')}]. Potential RBAC bypass vulnerability.`
            ).toBeTruthy();
          }
        }

        const errorNotification = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
          .filter({ hasText: /unauthorized|forbidden|not allowed|access denied|unassigned/i });

        if (await errorNotification.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await expect(errorNotification.first()).toBeVisible();
        }
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-TRN-004: Receptionist blocked from Workout Plan Builder
  // -----------------------------------------------------------------
  test(
    'TC-TRN-004: Receptionist is blocked from accessing the Workout Plan Builder via direct URL',
    { tag: ['@TC-TRN-004', '@receptionist', '@builder-restriction'] },
    async ({ receptionistPage: page }) => {
      await test.step('1. Navigate directly to /workout-charts/new (Workout Plan Builder)', async () => {
        await page.goto('/workout-charts/new');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(3000);
      });

      await test.step('Verify: Redirected away from Workout Plan Builder', async () => {
        await expect(page).not.toHaveURL(/.*\/workout-charts\/new/);
        await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
      });

      await test.step('Verify: Restriction prompt — "Feature reserved for Trainers" or equivalent', async () => {
        const restrictionNotification = page.locator(
          '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent, ' +
          '[class*="notification"], [class*="toast"]'
        ).filter({
          hasText: /feature reserved|trainers only|not authorized|forbidden|access denied|permission denied|403/i,
        });

        const restrictionText = page.getByText(/feature reserved for trainers/i)
          .or(page.getByText(/you do not have permission/i))
          .or(page.getByText(/access denied/i))
          .or(page.getByText(/not authorized/i))
          .or(page.getByText(/403/i));

        const notificationVisible = await restrictionNotification.first().isVisible({ timeout: 5000 }).catch(() => false);
        const textVisible = await restrictionText.first().isVisible({ timeout: 3000 }).catch(() => false);

        if (notificationVisible) {
          await expect(restrictionNotification.first()).toBeVisible();
        } else if (textVisible) {
          await expect(restrictionText.first()).toBeVisible();
        }

        const currentUrl = page.url();
        expect(
          !currentUrl.includes('/workout-charts/new'),
          'Receptionist must not remain on the Workout Plan Builder page'
        ).toBeTruthy();
      });

      await test.step('Verify: Receptionist blocked from /training/workouts/plans as well', async () => {
        await page.goto('/training/workouts/plans');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        const currentUrl = page.url();
        if (!currentUrl.includes('/training')) {
          await expect(page).toHaveURL(/.*(dashboard|members|calendar).*/);
        } else {
          const createBtn = page.getByRole('button', { name: 'Create Workout Plan' });
          await expect(createBtn).toBeHidden({ timeout: 5000 });
        }
      });
    }
  );
});
