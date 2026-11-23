// @ts-check
const { test: setup } = require('@playwright/test');
const { getOrSaveAuthState } = require('./support/auth-helper');

const ROLES = ['admin', 'manager', 'receptionist', 'trainer'];

setup.describe('Authentication Setup', () => {
  for (const role of ROLES) {
    setup(`authenticate as ${role}`, async ({ browser, baseURL }) => {
      await getOrSaveAuthState(browser, role, baseURL);
    });
  }
});
