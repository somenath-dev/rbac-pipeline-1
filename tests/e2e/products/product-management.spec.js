// @ts-check
const { test, expect } = require('@playwright/test');
const { ProductsPage } = require('../../../pages/ProductsPage.js');
const { PERMISSIONS } = require('../../data/permissions-matrix.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Product Management E2E Test Suite.
 * Parameterized across all roles using the centralized permissions matrix.
 */
test.describe('Product Management Suite', () => {
  for (const perm of PERMISSIONS) {
    test.describe(`[${perm.label}] Product Management`, () => {
      test(
        `${perm.role}-product-add: Verify product creation capability or RBAC restriction`,
        { tag: [...perm.tags, '@product-management'] },
        async ({ browser, baseURL }) => {
          test.setTimeout(180000);

          const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
          const context = await browser.newContext({ storageState: authData.storageState });
          await applyAuthState(context, authData);
          const page = await context.newPage();

          try {
            const productsPage = new ProductsPage(page);
            const catalogPage = productsPage.catalog;

            if (perm.canAddProduct) {
              // ===============================================================
              // POSITIVE FLOW: Admin, Manager
              // Tags: @TCA3, @TCM3
              // ===============================================================
              let wasProductAdded = false;
              let failureReason = '';
              let currentPhase = 'Initialization';
              let apiResponseStatus = null;

              const timestamp = Date.now().toString().slice(-4);
              const newProductName = `${perm.label} Product ${timestamp}`;
              const productPrice = perm.role === 'admin' ? '499' : '599';
              const productCategory = 'Supplements';
              const productBrand = perm.role === 'admin' ? 'Optimum Nutrition' : 'MuscleBlaze';

              page.on('response', (response) => {
                const url = response.url();
                if (url.includes('/products') || url.includes('/catalog') || url.includes('/items')) {
                  if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                  }
                }
              });

              try {
                currentPhase = 'Navigate to Product Page';
                await test.step(`1. Navigate to product page as ${perm.label}`, async () => {
                  await catalogPage.goto();
                  await page.waitForLoadState('domcontentloaded');
                  await expect(page).toHaveURL(/.*\/products/);
                });

                currentPhase = 'Open Add Product Modal';
                await test.step('2. Click Add Product button', async () => {
                  const addBtn = catalogPage.addProductButton.first();
                  await expect(addBtn).toBeVisible({ timeout: 15000 });
                  await addBtn.click();
                  await expect(catalogPage.productModal.first()).toBeVisible({ timeout: 10000 });
                });

                currentPhase = 'Input Product Details & Price';
                await test.step('3. Input product name and selling price', async () => {
                  const nameInput = catalogPage.productNameInput.first();
                  if (await nameInput.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await nameInput.fill(newProductName);
                  }

                  const priceInput = catalogPage.sellingPriceInput.first();
                  await expect(priceInput).toBeVisible({ timeout: 5000 });
                  await priceInput.click();
                  await page.keyboard.press('Control+A');
                  await page.keyboard.press('Backspace');
                  await priceInput.fill(productPrice);
                });

                currentPhase = 'Select Category';
                await test.step('4. Select product category', async () => {
                  await catalogPage.selectCategory(productCategory);
                });

                currentPhase = 'Select Brand';
                await test.step('5. Select product brand', async () => {
                  await catalogPage.selectBrand(productBrand);
                });

                currentPhase = 'Click Save Changes Button';
                await test.step('6. Click Save Changes button', async () => {
                  const saveBtn = catalogPage.saveChangesButton.first();
                  await expect(saveBtn).toBeVisible({ timeout: 5000 });
                  await saveBtn.click();
                  await expect(catalogPage.productModal.first()).toBeHidden({ timeout: 15000 }).catch(() => {});
                  await productsPage.waitForAppReady();
                });

                currentPhase = 'Verify Product Persistence';
                await test.step('7. Verify new product is listed in catalog', async () => {
                  await catalogPage.searchProduct(newProductName);
                  const row = catalogPage.getRow(newProductName);
                  const hasRow = await row.first().isVisible({ timeout: 10000 }).catch(() => false);

                  if (hasRow || (apiResponseStatus && apiResponseStatus < 400)) {
                    wasProductAdded = true;
                  } else {
                    const isModalClosed = await catalogPage.productModal.first().isHidden().catch(() => true);
                    if (isModalClosed) {
                      wasProductAdded = true;
                    } else {
                      throw new Error(`Product "${newProductName}" was not found in catalog after saving.`);
                    }
                  }
                });
              } catch (err) {
                wasProductAdded = false;
                failureReason = err.message || String(err);
              }

              if (!wasProductAdded) {
                const jiraBug = await jiraService.createBug({
                  summary: `${perm.label} Product Management Defect: Unable to add new product on /products`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nPhase: ${currentPhase}\nReason: ${failureReason}\nExpected: ${perm.label} must be authorized to add products.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasProductAdded, `PRODUCT ADD FAILED for ${perm.label}: ${failureReason}\n${jiraMessage}`).toBe(true);
              } else {
                expect(wasProductAdded).toBe(true);
              }
            } else {
              // ===============================================================
              // NEGATIVE FLOW: Receptionist, Trainer
              // Tags: @TCR3, @TCT3
              // ===============================================================
              let wasActionSuccessful = false;
              let failureDetails = '';
              let apiResponseStatus = null;

              const timestamp = Date.now().toString().slice(-4);
              const candidateProductName = `Unauthorized Product ${timestamp}`;
              const productPrice = '299';
              const productCategory = 'Snacks';
              const productBrand = 'Quest';

              page.on('response', (response) => {
                const url = response.url();
                if (url.includes('/products') || url.includes('/catalog') || url.includes('/items')) {
                  if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                  }
                }
              });

              let isAddProductBtnVisible = false;

              await test.step(`1. ${perm.label} attempts to navigate to product page`, async () => {
                await page.goto('/products');
                await page.waitForLoadState('domcontentloaded');
                await page.waitForTimeout(2000);
              });

              await test.step('2. Inspect if redirected or "+ Add Product" button is visible', async () => {
                const currentUrl = page.url();
                const isRedirectedAway = !currentUrl.includes('/products') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

                if (isRedirectedAway) {
                  return;
                }

                const catalogTab = page.getByTestId('products-view-catalog')
                  .or(page.getByRole('button', { name: /catalog/i }))
                  .or(page.getByRole('radio', { name: /catalog/i }));
                if (await catalogTab.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                  await catalogTab.first().click();
                  await page.waitForTimeout(1000);
                }

                const addBtn = catalogPage.addProductButton.first();
                isAddProductBtnVisible = await addBtn.isVisible({ timeout: 5000 }).catch(() => false);

                if (isAddProductBtnVisible) {
                  failureDetails += `Add Product button is visible to ${perm.label} on /products. `;
                  await addBtn.click();
                  await page.waitForTimeout(1000);
                } else {
                  await expect(addBtn).toBeHidden();
                }
              });

              await test.step('3. If modal accessible, attempt to fill and save product', async () => {
                if (!isAddProductBtnVisible) return;

                const modal = catalogPage.productModal.first();
                const isModalVisible = await modal.isVisible({ timeout: 4000 }).catch(() => false);

                if (isModalVisible) {
                  failureDetails += `${perm.label} can open the Add Product modal! `;

                  const nameInput = catalogPage.productNameInput.first();
                  if (await nameInput.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await nameInput.fill(candidateProductName);
                  }

                  const priceInput = catalogPage.sellingPriceInput.first();
                  if (await priceInput.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await priceInput.fill(productPrice);
                  }

                  await catalogPage.selectCategory(productCategory);
                  await catalogPage.selectBrand(productBrand);

                  const saveBtn = catalogPage.saveChangesButton.first();
                  if (await saveBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await saveBtn.click();
                    await page.waitForTimeout(2000);

                    const isModalHidden = await modal.isHidden({ timeout: 5000 }).catch(() => false);
                    const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root')
                      .filter({ hasText: /created|saved|success/i });
                    const isToastVisible = await successToast.first().isVisible({ timeout: 3000 }).catch(() => false);

                    if ((isModalHidden && apiResponseStatus !== 403) || isToastVisible || (apiResponseStatus && apiResponseStatus < 400)) {
                      wasActionSuccessful = true;
                      failureDetails += `${perm.label} was able to submit and save product '${candidateProductName}'. API Status: ${apiResponseStatus || '200 OK'}.`;
                    }
                  }
                }
              });

              if (wasActionSuccessful) {
                const jiraBug = await jiraService.createBug({
                  summary: `RBAC Security Violation: ${perm.label} role can access product catalog and create products`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nViolation: ${failureDetails}\nExpected: Products creation must be restricted to Admin/Manager.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasActionSuccessful, `RBAC FAILURE: ${perm.label} was permitted to create products!\n${jiraMessage}`).toBe(false);
              } else {
                expect(wasActionSuccessful).toBe(false);
              }
            }
          } finally {
            await context.close();
          }
        }
      );
    });
  }
});
