// @ts-check
const { test: setup } = require('@playwright/test');
const { getOrSaveAuthState } = require('./support/auth-helper');
const { BRANCHES } = require('./data/permissions-matrix');

setup.describe('Authentication Setup', () => {
  setup('authenticate as admin (common all branches)', async ({ browser, baseURL }) => {
    await getOrSaveAuthState(browser, 'admin', 'main', baseURL);
  });

  // Main branch staff setup
  for (const role of ['manager', 'receptionist', 'trainer']) {
    setup(`authenticate as main ${role}`, async ({ browser, baseURL }) => {
      await getOrSaveAuthState(browser, role, 'main', baseURL);
    });
  }

  // Branch-specific staff setup for Max Plan and Basic Plan
  for (const branch of BRANCHES) {
    if (branch.id === 'main') continue;
    for (const role of ['manager', 'receptionist', 'trainer']) {
      setup(`authenticate as ${branch.name} ${role}`, async ({ browser, baseURL }) => {
        await getOrSaveAuthState(browser, role, branch.id, baseURL);
      });
    }
  }
});
