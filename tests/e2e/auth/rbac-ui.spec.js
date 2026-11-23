// @ts-check
const { test, expect } = require('@playwright/test');
const { BasePage } = require('../../../pages/BasePage.js');
const { PERMISSIONS } = require('../../data/permissions-matrix.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');

test.describe('RBAC - UI Element Visibility & Button Access', () => {
  for (const perm of PERMISSIONS) {
    test.describe(`[${perm.label}] UI Controls`, () => {
      if (perm.role === 'admin') {
        test(
          'admin-ui-access: Admin role has full access to management buttons',
          { tag: [...perm.tags, '@rbac-ui', '@TC-RBAC-UI-01'] },
          async ({ browser, baseURL }) => {
            const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
            const context = await browser.newContext({ storageState: authData.storageState });
            await applyAuthState(context, authData);
            const page = await context.newPage();

            try {
              const basePage = new BasePage(page);

              await test.step('Check Members management buttons for Admin', async () => {
                await basePage.navigate('/members');
                const addMemberBtn = page.getByRole('button', { name: /add member/i });
                await expect(addMemberBtn).toBeVisible({ timeout: 10000 });
              });

              await test.step('Check Billing activation access for Admin', async () => {
                await basePage.navigate('/billing-invoice');
                const activatePlanBtn = page.getByRole('button', { name: /activate plan/i }).first();
                await expect(activatePlanBtn).toBeVisible({ timeout: 10000 });
              });

              await test.step('Check Stock intake access for Admin', async () => {
                await basePage.navigate('/products');
                const addStockBtn = page.getByRole('button', { name: /add stock/i });
                await expect(addStockBtn).toBeVisible({ timeout: 10000 });
              });

              await test.step('Check Calendar action controls for Admin', async () => {
                await basePage.navigate('/calendar');
                const addEventBtn = page.getByRole('button', { name: /add event/i });
                await expect(addEventBtn).toBeVisible({ timeout: 10000 });
              });
            } finally {
              await context.close();
            }
          }
        );
      } else {
        test(
          `${perm.role}-negative-ui-controls: Verify restricted UI buttons are hidden`,
          { tag: [...perm.tags, '@rbac-ui', '@TC-RBAC-UI-02'] },
          async ({ browser, baseURL }) => {
            const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
            const context = await browser.newContext({ storageState: authData.storageState });
            await applyAuthState(context, authData);
            const page = await context.newPage();

            try {
              const basePage = new BasePage(page);

              // 1. Sell button hidden on members list
              if (perm.sellButtonHidden) {
                await test.step('Members list must not expose POS Sell action', async () => {
                  await basePage.navigate('/members');
                  const sellIcon = page.locator('button[aria-label="Sell"], svg[data-icon="shopping-cart"]');
                  await expect(sellIcon.first()).toBeHidden({ timeout: 5000 });
                });
              }

              // 2. Manual punch hidden on attendance
              if (perm.manualPunchHidden) {
                await test.step('Attendance page must not expose Manual Punch', async () => {
                  await basePage.navigate('/attendance');
                  const manualPunchBtn = page.getByRole('button', { name: /manual punch/i });
                  await expect(manualPunchBtn).toBeHidden({ timeout: 5000 });
                });
              }

              // 3. Destructive plan deletion hidden on training
              if (perm.deletePlanHidden) {
                await test.step('Training module must not expose destructive plan deletion', async () => {
                  await basePage.navigate('/training');
                  const deletePlanItem = page.getByRole('menuitem', { name: /delete plan/i })
                    .or(page.locator('button:has-text("Delete plan")'));
                  await expect(deletePlanItem.first()).toBeHidden({ timeout: 5000 });
                });
              }

              // 4. Facilities asset deletion hidden for receptionists
              if (perm.role === 'receptionist') {
                await test.step('Facilities module must not expose asset deletion', async () => {
                  await basePage.navigate('/facilities');
                  const deleteAssetBtn = page.getByRole('button', { name: /delete asset|delete locker/i });
                  await expect(deleteAssetBtn.first()).toBeHidden({ timeout: 5000 });
                });
              }
            } finally {
              await context.close();
            }
          }
        );
      }
    });
  }
});
