// @ts-check
const baseTest = require('@playwright/test').test;
const { expect } = require('@playwright/test');
const { getOrSaveAuthState, applyAuthState } = require('./auth-helper');

/**
 * Custom Playwright test runner pre-configured with role-based auth fixtures.
 *
 * Usage in any test file:
 * ```javascript
 * const { test, expect } = require('../../support/auth-fixtures');
 *
 * // Automatically pre-authenticated as Receptionist without UI login:
 * test('Receptionist test', async ({ receptionistPage }) => {
 *   await receptionistPage.goto('/members');
 * });
 *
 * // Or as Trainer / Manager / Admin:
 * test('Trainer test', async ({ trainerPage }) => { ... });
 * test('Manager test', async ({ managerPage }) => { ... });
 * test('Admin test', async ({ adminPage }) => { ... });
 *
 * // Standard `page` fixture is also pre-authenticated with default role (admin):
 * test('Admin test default', async ({ page }) => { ... });
 * ```
 */
/**
 * @typedef {Object} CustomAuthFixtures
 * @property {import('@playwright/test').Page} adminPage
 * @property {import('@playwright/test').Page} managerPage
 * @property {import('@playwright/test').Page} receptionistPage
 * @property {import('@playwright/test').Page} trainerPage
 */

/** @type {import('@playwright/test').TestType<import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions & CustomAuthFixtures, import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions>} */
const test = baseTest.extend({
  // Default `page` pre-authenticated as admin (or role specified in process.env.ACTIVE_ROLE)
  page: async ({ browser, baseURL }, use) => {
    const role = process.env.ACTIVE_ROLE || 'admin';
    const authData = await getOrSaveAuthState(browser, role, baseURL);
    const context = await browser.newContext({ storageState: authData.storageState });
    await applyAuthState(context, authData);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  // Role fixture: Admin
  adminPage: async ({ browser, baseURL }, use) => {
    const authData = await getOrSaveAuthState(browser, 'admin', baseURL);
    const context = await browser.newContext({ storageState: authData.storageState });
    await applyAuthState(context, authData);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  // Role fixture: Receptionist
  receptionistPage: async ({ browser, baseURL }, use) => {
    const authData = await getOrSaveAuthState(browser, 'receptionist', baseURL);
    const context = await browser.newContext({ storageState: authData.storageState });
    await applyAuthState(context, authData);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  // Role fixture: Trainer
  trainerPage: async ({ browser, baseURL }, use) => {
    const authData = await getOrSaveAuthState(browser, 'trainer', baseURL);
    const context = await browser.newContext({ storageState: authData.storageState });
    await applyAuthState(context, authData);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  // Role fixture: Manager
  managerPage: async ({ browser, baseURL }, use) => {
    const authData = await getOrSaveAuthState(browser, 'manager', baseURL);
    const context = await browser.newContext({ storageState: authData.storageState });
    await applyAuthState(context, authData);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

module.exports = {
  test,
  expect,
};

