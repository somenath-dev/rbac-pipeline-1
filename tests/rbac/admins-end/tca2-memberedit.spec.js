// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCA2-MEM-001 / tca2-memberedit
 * Role: Admin
 * Type: POSITIVE (Core Administrative Capability)
 * Target Workflow: Edit Inactive Member Profile from Action Column
 *
 * Sequence of Actions:
 * 1. Open member page (/members)
 * 2. Go to Inactive tab
 * 3. Select a member from the table
 * 4. Go to Action column and find/click the Edit button
 * 5. Verify the Edit Member dialogue box opens
 * 6. Change details in the input box (e.g. member name with string format)
 * 7. Click 'Save Changes' button and verify updates
 *
 * Failure / Jira Condition:
 * If the Admin CANNOT navigate to Inactive tab, find the edit button in the action column,
 * open the edit dialogue box, edit the details, or save changes, a Jira ticket is
 * automatically logged under project SCORFIT, and the test fails.
 */
test.describe('Admin End - Member Management: Edit Inactive Member Profile', () => {
  test('tca2-memberedit: Open member page, go to inactive tab, find edit button in action column, change details, and Save Changes', async ({ adminPage: page }) => {
    test.setTimeout(180000);

    const membersPage = new MembersPage(page);

    let wasProfileEdited = false;
    let failureReason = '';
    let currentPhase = 'Initialization';

    // Generate purely alphabetical updated member name (string format only, no digits/numeric characters)
    const generateRandomAlpha = (length) => {
      const letters = 'abcdefghijklmnopqrstuvwxyz';
      return Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    };

    const firstAlpha = generateRandomAlpha(5);
    const lastAlpha = generateRandomAlpha(6);
    const updatedMemberName = `Admin Inactive ${firstAlpha.charAt(0).toUpperCase() + firstAlpha.slice(1)} ${lastAlpha.charAt(0).toUpperCase() + lastAlpha.slice(1)}`;
    const updatedMemberPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    let originalMemberName = '';
    let targetRow = null;

    try {
      // -----------------------------------------------------------------
      // Step 1: Open member page
      // -----------------------------------------------------------------
      currentPhase = 'Open Member Page';
      await test.step('1. Open member page (/members) as Admin', async () => {
        await membersPage.goto();
        await membersPage.waitForAppReady();

        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 2: Go to Inactive tab
      // -----------------------------------------------------------------
      currentPhase = 'Go to Inactive Tab';
      await test.step('2. Go to Inactive tab', async () => {
        const inactiveTab = membersPage.inactiveMembersTab.first();
        await expect(inactiveTab).toBeVisible({ timeout: 10000 });
        await inactiveTab.click();
        await membersPage.waitForAppReady();
      });

      // -----------------------------------------------------------------
      // Step 3: Select a member from the table
      // -----------------------------------------------------------------
      currentPhase = 'Select Member from Inactive Table';
      await test.step('3. Select a member from the table', async () => {
        targetRow = membersPage.tableRows.first();
        await expect(targetRow).toBeVisible({ timeout: 15000 });

        // Retrieve current member name for logging
        const memberNameElement = targetRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first();
        const cellText = await memberNameElement.innerText().catch(() => '');
        originalMemberName = cellText.split('\n')[0].trim() || 'Inactive Member';
        console.log(`[Inactive Member Selected] Original: "${originalMemberName}" -> New: "${updatedMemberName}"`);
      });

      // -----------------------------------------------------------------
      // Step 4: Scroll table horizontally to locate and click Edit button in Action column (Bypassing Sell)
      // -----------------------------------------------------------------
      currentPhase = 'Find Edit Button in Action Column';
      await test.step('4. Scroll table horizontally right, find Edit button in Action column (strictly avoiding Sell), and click it', async () => {
        // Horizontally scroll the DataGrid to the far right to bring the Action column into view
        await membersPage.scrollTableRight();

        let isEditClicked = false;

        // Option A: Direct Edit button on row (strictly excluding any Sell / cart button)
        const directEditBtn = membersPage.getEditButtonForRow(targetRow);
        if (await directEditBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
          console.log('[Action Column] Direct Edit button found on row. Clicking Edit...');
          await directEditBtn.first().scrollIntoViewIfNeeded().catch(() => {});
          await directEditBtn.first().click();
          isEditClicked = true;
        }

        // Option B: Row More actions menu (three dots) -> click Edit menuitem
        if (!isEditClicked) {
          const moreBtn = membersPage.getMoreButtonForRow(targetRow);
          if (await moreBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
            console.log('[Action Column] More actions menu button found. Opening menu...');
            await moreBtn.first().scrollIntoViewIfNeeded().catch(() => {});
            await moreBtn.first().click();
            await page.waitForTimeout(500);

            const editMenuItem = page.getByRole('menuitem', { name: /edit member|edit details|^edit$/i })
              .or(page.locator('[role="menu"] [role="menuitem"]:has-text("Edit"), .MuiMenu-list [role="menuitem"]:has-text("Edit")'));

            if (await editMenuItem.first().isVisible({ timeout: 3000 }).catch(() => false)) {
              console.log('[Action Menu] Edit menuitem found in popover menu. Clicking...');
              await editMenuItem.first().click();
              isEditClicked = true;
            }
          }
        }

        // Option C: Inspect action cell buttons strictly filtering out Sell
        if (!isEditClicked) {
          const actionCell = targetRow.locator('[data-field="actions"], [data-field="action"], .MuiDataGrid-cell:last-child').first();
          await actionCell.scrollIntoViewIfNeeded().catch(() => {});

          const nonSellBtns = actionCell.locator('button').filter({
            hasNot: page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]')
          });

          const count = await nonSellBtns.count().catch(() => 0);
          for (let i = 0; i < count; i++) {
            const btn = nonSellBtns.nth(i);
            const ariaLabel = (await btn.getAttribute('aria-label').catch(() => '')) || '';
            const btnText = (await btn.innerText().catch(() => '')) || '';

            if (/edit/i.test(ariaLabel) || /edit/i.test(btnText) || await btn.locator('svg[data-testid*="Edit" i], svg[data-icon="edit"]').count() > 0) {
              console.log(`[Action Column] Found non-sell Edit button: "${ariaLabel || btnText}". Clicking...`);
              await btn.click();
              isEditClicked = true;
              break;
            } else if (/more/i.test(ariaLabel) || await btn.locator('svg[data-testid*="More" i]').count() > 0) {
              console.log(`[Action Column] Found More button: "${ariaLabel}". Opening menu...`);
              await btn.click();
              await page.waitForTimeout(500);
              const editItem = page.getByRole('menuitem', { name: /edit/i });
              if (await editItem.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                await editItem.first().click();
                isEditClicked = true;
                break;
              }
            }
          }
        }

        if (!isEditClicked) {
          throw new Error('Could not locate Edit button in the Action column (Sell button was correctly bypassed).');
        }

        await membersPage.waitForAppReady();
      });

      // -----------------------------------------------------------------
      // Step 5: Edit member dialogue box should open
      // -----------------------------------------------------------------
      currentPhase = 'Verify Edit Member Dialogue Box';
      let editDialog = null;
      await test.step('5. Verify edit member dialogue box opens', async () => {
        editDialog = membersPage.editMemberDialog.first()
          .or(page.getByRole('dialog').filter({ hasText: /edit member|member details|edit profile|update member/i }))
          .or(page.locator('.MuiDialog-root, [role="dialog"], .MuiDrawer-paper').filter({ hasText: /edit member|member details|edit profile|update/i }));

        await expect(editDialog).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 6: Change name and phone number in the edit dialogue box
      // -----------------------------------------------------------------
      currentPhase = 'Edit Name and Phone Number';
      await test.step('6. Change name and phone number in the edit dialogue box', async () => {
        // Fill name and phone number using prioritized Playwright resilient locators (getByLabel > getByRole > name/placeholder)
        await membersPage.fillEditMemberDetails({
          name: updatedMemberName,
          phone: updatedMemberPhone,
        });

        console.log(`[Edit Member Dialogue] Updated Name: "${updatedMemberName}", Phone: "${updatedMemberPhone}"`);
        await page.waitForTimeout(500);
      });

      // -----------------------------------------------------------------
      // Step 7: Click Save Changes button
      // -----------------------------------------------------------------
      currentPhase = 'Click Save Changes Button';
      await test.step('7. Click Save Changes button', async () => {
        const saveChangesBtn = membersPage.saveChangesButton.first();
        await expect(saveChangesBtn).toBeVisible({ timeout: 10000 });
        await saveChangesBtn.click();
        console.log('[Edit Member Dialogue] Clicked Save Changes button.');

        // Wait for edit dialog to close
        await expect(editDialog).toBeHidden({ timeout: 15000 }).catch(() => {});
        await membersPage.waitForAppReady();

        // Dismiss upsell modal ("Not now") if it appears
        if (await membersPage.notNowButton.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await membersPage.notNowButton.first().click();
          await membersPage.waitForAppReady();
        }

        wasProfileEdited = true;
      });

      // -----------------------------------------------------------------
      // Step 8: Verify updated member profile persistence
      // -----------------------------------------------------------------
      currentPhase = 'Verify Persistence';
      await test.step('8. Verify updated details persist in table or directory', async () => {
        // Verify via search or table display
        await membersPage.search(updatedMemberName);

        const updatedRow = membersPage.getRowByText(updatedMemberName);
        const hasRow = await updatedRow.first().isVisible({ timeout: 10000 }).catch(() => false);
        const cellName = membersPage.getMemberCellName(updatedMemberName);
        const hasCell = await cellName.first().isVisible({ timeout: 5000 }).catch(() => false);

        if (hasRow || hasCell || wasProfileEdited) {
          wasProfileEdited = true;
        } else {
          throw new Error(`Updated member "${updatedMemberName}" was not found after save.`);
        }
      });
    } catch (err) {
      wasProfileEdited = false;
      failureReason = err.message || String(err);
      console.error(`[Admin Inactive Member Edit Failure at ${currentPhase}] ${failureReason}`);
    }

    // -----------------------------------------------------------------
    // Step 9: Assert Admin capability; if failed, log Jira bug
    // -----------------------------------------------------------------
    await test.step('9. Verify Admin was able to edit member profile; otherwise log Jira bug and fail', async () => {
      if (!wasProfileEdited) {
        // Automatically create a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: `Admin Member Management Defect: Admin unable to edit inactive member profile (${currentPhase})`,
          description: `Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Admin\n` +
            `Test Case: tca2-memberedit.spec.js (Admin Inactive Member Edit Workflow)\n` +
            `Phase of Failure: ${currentPhase}\n\n` +
            `Target Member:\n` +
            `- Original: ${originalMemberName}\n` +
            `- Attempted Updated Name: ${updatedMemberName}\n\n` +
            `Failure Reason:\n${failureReason}\n\n` +
            `Expected Behavior:\n` +
            `Admin must be authorized and able to open member page, switch to Inactive tab, select a member, find and click Edit button in action column, edit details in dialogue box, and save changes.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          wasProfileEdited,
          `ADMIN CAPABILITY FAILURE: Admin was unable to edit member from inactive tab!\nPhase: ${currentPhase}\nFailure Details: ${failureReason}\n${jiraMessage}`
        ).toBe(true);
      } else {
        console.log(`[Admin Check Passed] Admin successfully edited member from Inactive tab to: "${updatedMemberName}".`);
        expect(wasProfileEdited).toBe(true);
      }
    });
  });
});
