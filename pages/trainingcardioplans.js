// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Training Cardio Plans page (/training/cardio/plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class TrainingCardioPlansPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/training/cardio/plans';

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
    this.searchInput = page.getByPlaceholder('Search cardio chart...')
      .or(page.getByRole('textbox', { name: /search cardio chart/i }));
    this.cardioChartSearchScopeTab = page.getByRole('tab', { name: 'Cardio Chart', exact: true })
      .or(page.locator('button[aria-label="Cardio Chart search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 5. Category Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allCategoryFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.otherFilter = page.getByRole('radio', { name: /^other/i });
    this.hiitFilter = page.getByRole('radio', { name: /^hiit/i }).first();
    this.coolDownFilter = page.getByRole('radio', { name: /^cool-down/i });
    this.steadyStateFilter = page.getByRole('radio', { name: /^steady-state/i });
    this.warmUpFilter = page.getByRole('radio', { name: /^warm-up/i });
    this.zumbaFilter = page.getByRole('radio', { name: /^zumba/i });
    this.runningFilter = page.getByRole('radio', { name: /^running/i });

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
    this.colHeaderExercises = page.getByRole('columnheader', { name: /exercises/i });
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
   * Get table row locator filtered by cardio chart name or category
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
   * Navigate to the Training Cardio Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search cardio charts by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter cardio charts by category chip
   * @param {'all' | 'other' | 'hiit' | 'cool_down' | 'steady_state' | 'warm_up' | 'zumba' | 'running'} category
   */
  async filterByCategory(category) {
    switch (category.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':
        await this.allCategoryFilter.click();
        break;
      case 'other':
        await this.otherFilter.click();
        break;
      case 'hiit':
        await this.hiitFilter.click();
        break;
      case 'cool_down':
        await this.coolDownFilter.click();
        break;
      case 'steady_state':
        await this.steadyStateFilter.click();
        break;
      case 'warm_up':
        await this.warmUpFilter.click();
        break;
      case 'zumba':
        await this.zumbaFilter.click();
        break;
      case 'running':
        await this.runningFilter.click();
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
   * View cardio chart for a specific row
   * @param {string} identifier
   */
  async viewChart(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Edit cardio chart for a specific row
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
   * Duplicate cardio chart via the 'more' menu
   * @param {string} identifier
   */
  async duplicateChart(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemDuplicate.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDuplicate.click();
  }

  /**
   * Delete cardio chart via the 'more' menu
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

module.exports = { TrainingCardioPlansPage, CardioPlansPage: TrainingCardioPlansPage };
