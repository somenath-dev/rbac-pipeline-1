// @ts-check
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config({ path: fs.existsSync('.env') ? '.env' : '.env.example', quiet: true });

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: '.',
  testIgnore: ['**/_archive/**', '**/archive/**', '**/node_modules/**'],
  testMatch: ['**/*.spec.js', '**/auth.setup.js'],
  /* Run sequentially to prevent Admin's activeBranchId in Firestore from colliding across branches */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Single worker prevents cross-branch session/branch mutations on shared Admin account */
  workers: 1,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['html'],
    ['list'],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: process.env.BASE_URL || 'https://scorefit-dev.web.app',

    /* Collect trace for rich inspection and UI mode */
    trace: process.env.CI ? 'on-first-retry' : 'on',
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
      name: 'all-branches',
      use: {
        ...devices['Desktop Chrome'],
      },
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
      },
      grep: /@admin/,
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'manager',
      use: {
        ...devices['Desktop Chrome'],
      },
      grep: /@manager/,
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'receptionist',
      use: {
        ...devices['Desktop Chrome'],
      },
      grep: /@receptionist/,
      testMatch: ['**/*.spec.js'],
    },

    {
      name: 'trainer',
      use: {
        ...devices['Desktop Chrome'],
      },
      grep: /@trainer/,
      testMatch: ['**/*.spec.js'],
    },
  ],
});
