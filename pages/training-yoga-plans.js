// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Training Yoga Plans page (/training/yoga/plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class TrainingYogaPlansPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/training/yoga/plans';

    // ==========================================
    // 1. Discipline Switcher (Training workspace)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.trainingWorkspace = page.getByTestId('training-workspace');
    this.workoutsDisciplineTab = page.getByTestId('training-discipline-workouts')
      .or(page.getByRole('radio', { name: /workout strength plans and sessions/i }));
    this.yogaDisciplineTab = page.getByTestId('training-discipline-yoga')
      .or(page.getByRole('radio', { name: /yoga flows and mindful sessions/i }));
    this.cardioDisciplineTab = page.getByTestId('training-discipline-cardio')
      .or(page.getByRole('radio', { name: /cardio running, cycling, conditioning/i }));

    // ==========================================
    // 2. Training Sub-View Tabs
    // Priority: getByTestId > getByRole
    // ==========================================
    this.plansViewTab = page.getByTestId('training-view-plans')
      .or(page.getByRole('radio', { name: /^plans$/i }));
    this.assignedMembersViewTab = page.getByTestId('training-view-assigned')
      .or(page.getByRole('radio', { name: /assigned members/i }));

    // ==========================================
    // 3. Primary Header Action Controls
    // Priority: getByRole > getByLabel
    // ==========================================
    this.newChartButton = page.getByRole('button', { name: 'New Chart' })
      .or(page.locator('button[aria-label="New Chart"]'));

    // ==========================================
    // 4. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search yoga chart...')
      .or(page.getByRole('textbox', { name: /search yoga chart/i }));
    this.yogaChartSearchScopeTab = page.getByRole('tab', { name: 'Yoga Chart', exact: true })
      .or(page.locator('button[aria-label="Yoga Chart search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 5. Category Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allCategoryFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.flowFilter = page.getByRole('radio', { name: /^flow/i });
    this.balanceFilter = page.getByRole('radio', { name: /^balance/i });
    this.powerFilter = page.getByRole('radio', { name: /^power/i });
    this.stretchFilter = page.getByRole('radio', { name: /^stretch/i });
    this.restorativeFilter = page.getByRole('radio', { name: /^restorative/i });
    this.morningFlowFilter = page.getByRole('radio', { name: /^morning flow/i });
    this.hipOpenerFilter = page.getByRole('radio', { name: /^hip opener/i });

    // ==========================================
    // 6. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderChart = page.getByRole('columnheader', { name: /chart/i });
    this.colHeaderCategory = page.getByRole('columnheader', { name: /category/i });
    this.colHeaderDuration = page.getByRole('columnheader', { name: /duration/i });
    this.colHeaderPoses = page.getByRole('columnheader', { name: /poses/i });
    this.colHeaderActive = page.getByRole('columnheader', { name: /active/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.viewButtons = page.getByRole('menuitem', { name: 'View' })
      .or(page.locator('button[aria-label="View"]'));
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.moreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    // ==========================================
    // 7. Action Menu Popover (from 'more' button)
    // ==========================================
    this.actionMenu = page.locator('[role="menu"], .MuiPopover-root');
    this.menuItemDuplicate = page.getByRole('menuitem', { name: 'Duplicate' });
    this.menuItemDeleteChart = page.getByRole('menuitem', { name: 'Delete chart' });

    // ==========================================
    // 8. Delete Confirmation Dialog
    // ==========================================
    this.deleteDialog = page.getByRole('dialog')
      .filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

    // ==========================================
    // 9. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i })
      .or(page.locator('button[aria-label="Go to previous page"]'));
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i })
      .or(page.locator('button[aria-label="Go to next page"]'));
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').last();
  }

  // ==========================================
  // Dynamic Row & Element Getters
  // ==========================================

  /**
   * Get table row locator filtered by yoga chart name or category
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View' action button for a specific row
   * @param {string} identifier
   */
  getViewButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View' })
      .or(this.getRow(identifier).locator('button[aria-label="View"]'));
  }

  /**
   * Get the 'Edit' action button for a specific row
   * @param {string} identifier
   */
  getEditButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit"]'));
  }

  /**
   * Get the 'more' action button for a specific row
   * @param {string} identifier
   */
  getMoreButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'more' })
      .or(this.getRow(identifier).locator('button[aria-label="more"]'));
  }

  /**
   * Get column sort button by column header name
   * @param {string} colName
   */
  getSortButtonForColumn(colName) {
    return this.page.getByRole('columnheader', { name: new RegExp(colName, 'i') })
      .locator('button[aria-label="Sort"]');
  }

  /**
   * Get column menu button by column header name
   * @param {string} colName
   */
  getColumnMenuButton(colName) {
    return this.page.locator(`button[aria-label="${colName} column menu"]`);
  }

  // ==========================================
  // Action Methods
  // ==========================================

  /**
   * Navigate to the Training Yoga Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search yoga charts by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter yoga charts by category chip
   * @param {'all' | 'flow' | 'balance' | 'power' | 'stretch' | 'restorative' | 'morning_flow' | 'hip_opener'} category
   */
  async filterByCategory(category) {
    switch (category.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':
        await this.allCategoryFilter.click();
        break;
      case 'flow':
        await this.flowFilter.click();
        break;
      case 'balance':
        await this.balanceFilter.click();
        break;
      case 'power':
        await this.powerFilter.click();
        break;
      case 'stretch':
        await this.stretchFilter.click();
        break;
      case 'restorative':
        await this.restorativeFilter.click();
        break;
      case 'morning_flow':
        await this.morningFlowFilter.click();
        break;
      case 'hip_opener':
        await this.hipOpenerFilter.click();
        break;
      default:
        throw new Error(`Unknown category filter: "${category}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click 'New Chart' button
   */
  async createNewChart() {
    await this.newChartButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.newChartButton.click();
  }

  /**
   * View yoga chart for a specific row
   * @param {string} identifier
   */
  async viewChart(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Edit yoga chart for a specific row
   * @param {string} identifier
   */
  async editChart(identifier) {
    const btn = this.getEditButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Open the 'more' overflow menu for a specific row
   * @param {string} identifier
   */
  async openMoreMenu(identifier) {
    const btn = this.getMoreButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.actionMenu.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Duplicate yoga chart via the 'more' menu
   * @param {string} identifier
   */
  async duplicateChart(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemDuplicate.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDuplicate.click();
  }

  /**
   * Delete yoga chart via the 'more' menu
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteChart(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteChart.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteChart.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) {
        await this.deleteConfirmButton.click();
      } else {
        await this.deleteCancelButton.click();
      }
    }
  }

  /**
   * Switch Training discipline
   * @param {'workouts' | 'yoga' | 'cardio'} discipline
   */
  async switchDiscipline(discipline) {
    switch (discipline.toLowerCase()) {
      case 'workouts':
        await this.workoutsDisciplineTab.click();
        break;
      case 'yoga':
        await this.yogaDisciplineTab.click();
        break;
      case 'cardio':
        await this.cardioDisciplineTab.click();
        break;
      default:
        throw new Error(`Unknown discipline: "${discipline}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Switch Training view tab
   * @param {'plans' | 'assigned'} view
   */
  async switchView(view) {
    switch (view.toLowerCase()) {
      case 'plans':
        await this.plansViewTab.click();
        break;
      case 'assigned':
        await this.assignedMembersViewTab.click();
        break;
      default:
        throw new Error(`Unknown view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { TrainingYogaPlansPage, YogaPlansPage: TrainingYogaPlansPage };

