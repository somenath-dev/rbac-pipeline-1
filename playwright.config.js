// @ts-check
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: '.',
  testIgnore: ['**/_archive/**', '**/archive/**', '**/node_modules/**'],
  testMatch: ['**/*.spec.js', '**/auth.setup.js'],
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['html'],
    ['./reporters/jira-reporter.js'],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: process.env.BASE_URL || 'https://scorefit-dev.web.app',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'retain-on-failure',
  },

  /* Configure projects for setup and role-scoped execution */
  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.js/,
    },

    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/admin.json',
      },
      dependencies: ['setup'],
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'manager',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/manager.json',
      },
      dependencies: ['setup'],
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'receptionist',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/receptionist.json',
      },
      dependencies: ['setup'],
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'trainer',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/trainer.json',
      },
      dependencies: ['setup'],
      testMatch: ['**/*.spec.js'],
    },
  ],
});
