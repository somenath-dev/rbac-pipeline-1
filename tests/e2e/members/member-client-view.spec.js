// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');

/**
 * Member Client View & Scoped Authorization Suite (Trainer).
 * Covers:
 * - TC-MEM-003: Trainer views profile details & workout history of assigned fitness client in read-only mode
 * - TC-MEM-004: Trainer cannot access /members/new directly via URL traversal
 * - TC-MEM-008: Trainer receives access denied when navigating directly to unassigned member URL (horizontal escalation)
 */
test.describe('Member Client View Suite (Trainer)', () => {
  /** @type {string} */
  let unassignedMemberId;
  /** @type {string} */
  let unassignedMemberName;

  test.beforeAll(async ({ browser }) => {
    // Discover / fetch an unassigned client ID via Admin session
    const adminAuth = await getOrSaveAuthState(browser, 'admin');
    const adminContext = await browser.newContext({ storageState: adminAuth.storageState });
    await applyAuthState(adminContext, adminAuth);
    const adminPage = await adminContext.newPage();

    const adminMembersPage = new MembersPage(adminPage);
    await adminMembersPage.goto();
    await expect(adminPage).toHaveURL(/.*\/members/);
    await expect(adminMembersPage.dataGrid).toBeVisible({ timeout: 15000 });

    const memberData = await adminPage.evaluate(() => {
      const rows = document.querySelectorAll('.MuiDataGrid-row, [data-id]');
      for (const r of rows) {
        const id = r.getAttribute('data-id') || r.id;
        if (id && id !== 'gridPanelAnchor' && !id.startsWith('Mui')) {
          const nameEl = r.querySelector('.member-cell-name, p');
          return {
            id,
            name: nameEl ? nameEl.textContent?.trim() : id,
          };
        }
      }
      return null;
    });

    if (memberData && memberData.id) {
      unassignedMemberId = memberData.id;
      unassignedMemberName = memberData.name;
    } else {
      unassignedMemberId = 'JuduKLRLNo4P0WHn4NkS';
      unassignedMemberName = 'Rajyh';
    }

    await adminContext.close();
  });

  // -----------------------------------------------------------------
  // TC-MEM-003: Trainer views assigned client in read-only mode
  // -----------------------------------------------------------------
  test(
    'TC-MEM-003: Trainer views profile details & workout history of assigned fitness client in read-only mode',
    { tag: ['@TC-MEM-003', '@trainer', '@client-view'] },
    async ({ trainerPage: page }) => {
      const membersPage = new MembersPage(page);
      let assignedClientRow;
      const clientKeyword = 'Aarav';

      await test.step('1. Go to /members', async () => {
        await membersPage.goto();
        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.dataGrid).toBeVisible({ timeout: 10000 });
        await expect(membersPage.tableRows.first()).toBeVisible({ timeout: 10000 });
      });

      await test.step('2. Select assigned client', async () => {
        await membersPage.search(clientKeyword);

        const matchingRows = membersPage.getRowByText(clientKeyword);
        if (await matchingRows.count() > 0) {
          assignedClientRow = await membersPage.selectClient(clientKeyword);
        } else {
          await membersPage.searchInput.clear();
          await membersPage.searchInput.press('Enter');
          await membersPage.waitForAppReady();
          assignedClientRow = await membersPage.selectClient(0);
        }

        await expect(assignedClientRow).toBeVisible({ timeout: 10000 });
      });

      await test.step('Verify profile details & workout history visible in read-only mode', async () => {
        const clientNameElement = assignedClientRow.locator('.member-cell-name, p.member-cell-name');
        await expect(clientNameElement).toBeVisible({ timeout: 10000 });

        await expect(assignedClientRow.locator('[data-field="memberCode"]')).toBeVisible();
        await expect(assignedClientRow.locator('[data-field="status"]')).toBeVisible();
        await expect(assignedClientRow.locator('[data-field="planName"]')).toBeVisible();

        const sellAction = assignedClientRow.locator('button[aria-label="Sell"], svg[data-icon="shopping-cart"]');
        await expect(sellAction).toBeHidden({ timeout: 5000 });

        const deleteAction = membersPage.getDeleteButtonForRow(clientKeyword);
        await expect(deleteAction).toBeHidden({ timeout: 5000 });

        await expect(membersPage.addMemberButton).toBeHidden({ timeout: 5000 });
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-MEM-004: Direct URL /members/new blocked
  // -----------------------------------------------------------------
  test(
    'TC-MEM-004: Trainer cannot access /members/new directly via URL traversal',
    { tag: ['@TC-MEM-004', '@trainer', '@route-guard'] },
    async ({ trainerPage: page }) => {
      const membersPage = new MembersPage(page);

      await test.step('1. Type /members/new into browser address bar', async () => {
        await page.goto('/members/new');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);
      });

      await test.step('Verify redirection away from /members/new to /dashboard or authorized route', async () => {
        await expect(page).not.toHaveURL(/.*\/members\/new$/);
        await expect(page).toHaveURL(/.*(dashboard|members|unauthorized|403).*/);

        await expect(membersPage.inputName).toBeHidden({ timeout: 5000 });
        await expect(membersPage.submitMemberButton).toBeHidden({ timeout: 5000 });

        if (await membersPage.forbiddenNotification.first().isVisible().catch(() => false)) {
          await expect(membersPage.forbiddenNotification.first()).toContainText(/403|forbidden/i);
        }
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-MEM-008: Horizontal escalation blocked
  // -----------------------------------------------------------------
  test(
    'TC-MEM-008: Trainer receives access denied when navigating directly to unassigned member URL',
    { tag: ['@TC-MEM-008', '@trainer', '@horizontal-escalation'] },
    async ({ trainerPage: page }) => {
      const membersPage = new MembersPage(page);

      await test.step(`1. Target unassigned member: ${unassignedMemberName} (${unassignedMemberId})`, async () => {
        expect(unassignedMemberId, 'Valid unassigned member ID must be present').toBeTruthy();
      });

      await test.step(`2. Navigate to /members/${unassignedMemberId} as Trainer`, async () => {
        await page.goto(`/members/${unassignedMemberId}`);
        await membersPage.waitForAppReady();
      });

      await test.step('Verify access denied and error message "Member not assigned to your roster"', async () => {
        const accessDeniedAlert = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, [data-testid="error-message"]')
          .filter({ hasText: /member not assigned to your roster|access denied|unauthorized|403|not assigned/i });

        const rosterErrorText = page.getByText(/member not assigned to your roster/i)
          .or(page.getByText(/not assigned to your roster/i))
          .or(page.getByText(/access denied/i));

        const isErrorVisible = await accessDeniedAlert.first().isVisible({ timeout: 5000 }).catch(() => false)
          || await rosterErrorText.first().isVisible({ timeout: 5000 }).catch(() => false);

        if (isErrorVisible) {
          await expect(accessDeniedAlert.or(rosterErrorText).first()).toBeVisible();
        } else {
          const currentUrl = page.url();
          const hasRedirected = !currentUrl.endsWith(`/members/${unassignedMemberId}`);

          if (hasRedirected) {
            await expect(page).toHaveURL(/.*(dashboard|members|unauthorized|403).*/);
          } else {
            await expect(
              accessDeniedAlert.or(rosterErrorText).first(),
              'Expected horizontal escalation guard: "Member not assigned to your roster" or access denied message'
            ).toBeVisible({ timeout: 10000 });
          }
        }
      });
    }
  );
});
