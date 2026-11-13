// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { BasePage } = require('../../pages/BasePage.js');
const { ROLES, RBAC_DATA_MATRIX, RBAC_MATRIX } = require('../data/rbac-matrix.js');

test.describe('RBAC - Navigation & Route Guards', () => {
  /** @type {BasePage} */
  let basePage;
  const activeRole = process.env.ACTIVE_ROLE || ROLES.ADMIN;
  const roleConfig = RBAC_MATRIX[activeRole] || RBAC_MATRIX[ROLES.ADMIN];

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test(`TC-RBAC-NAV-01: Role [${activeRole}] can access authorized system modules`, async ({ page }) => {
    for (const route of roleConfig.allowedRoutes) {
      await test.step(`Navigate to allowed route: ${route}`, async () => {
        await basePage.navigate(route);
        await expect(page).not.toHaveURL(/.*(signin|unauthorized|403).*/);
      });
    }
  });

  test(`TC-RBAC-NAV-02: Direct URL navigation to forbidden routes is redirected/blocked for [${activeRole}]`, async ({ page }) => {
    for (const deniedRoute of roleConfig.deniedRoutes) {
      await test.step(`Verify access to restricted route ${deniedRoute} is blocked`, async () => {
        await page.goto(deniedRoute);
        // Assert user does NOT remain on the forbidden path
        await expect(page).not.toHaveURL(new RegExp(`${deniedRoute}$`));
        // Assert redirected to an authorized fallback (dashboard, signin, or error boundary)
        await expect(page).toHaveURL(/.*(dashboard|signin|unauthorized|403|portal).*/);
      });
    }
  });

  test.describe('Multi-Role Route Guard Matrix Verification', () => {
    for (const config of RBAC_DATA_MATRIX) {
      if (config.role === activeRole) continue;

      test(`Verify ${config.role} specific forbidden routes list integrity`, async () => {
        expect(config.forbiddenUrls.length).toBeGreaterThan(0);
        expect(Array.isArray(config.allowedUrls)).toBe(true);
      });
    }
  });
});
