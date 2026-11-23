// @ts-check
const { test, expect } = require('@playwright/test');
const { BasePage } = require('../../../pages/BasePage.js');
const { PERMISSIONS } = require('../../data/permissions-matrix.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');

test.describe('RBAC - Navigation & Route Guards', () => {
  for (const perm of PERMISSIONS) {
    test.describe(`[${perm.label}] Route Guards`, () => {
      test(
        `${perm.role}-allowed-routes: Verify access to authorized system modules`,
        { tag: [...perm.tags, '@rbac-navigation', '@TC-RBAC-NAV-01'] },
        async ({ browser, baseURL }) => {
          const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
          const context = await browser.newContext({ storageState: authData.storageState });
          await applyAuthState(context, authData);
          const page = await context.newPage();

          try {
            const basePage = new BasePage(page);
            for (const route of perm.allowedRoutes) {
              await test.step(`Navigate to allowed route: ${route}`, async () => {
                await basePage.navigate(route);
                await expect(page).not.toHaveURL(/.*(signin|unauthorized|403).*/);
              });
            }
          } finally {
            await context.close();
          }
        }
      );

      test(
        `${perm.role}-forbidden-routes: Direct URL navigation to forbidden routes is redirected/blocked`,
        { tag: [...perm.tags, '@rbac-navigation', '@TC-RBAC-NAV-02'] },
        async ({ browser, baseURL }) => {
          const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
          const context = await browser.newContext({ storageState: authData.storageState });
          await applyAuthState(context, authData);
          const page = await context.newPage();

          try {
            for (const deniedRoute of perm.forbiddenRoutes) {
              await test.step(`Verify access to restricted route ${deniedRoute} is blocked`, async () => {
                await page.goto(deniedRoute);
                await expect(page).not.toHaveURL(new RegExp(`${deniedRoute}$`));
                await expect(page).toHaveURL(/.*(dashboard|signin|unauthorized|403|portal).*/);
              });
            }
          } finally {
            await context.close();
          }
        }
      );
    });
  }
});
