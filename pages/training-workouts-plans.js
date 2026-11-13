// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Training Workouts Plans page (/training/workouts/plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class TrainingWorkoutsPlansPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/training/workouts/plans';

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
    this.createWorkoutPlanButton = page.getByRole('button', { name: 'Create Workout Plan' })
      .or(page.locator('button[aria-label="Create Workout Plan"]'));

    // ==========================================
    // 4. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search workout plan...')
      .or(page.getByRole('textbox', { name: /search workout plan/i }));
    this.workoutPlanSearchScopeTab = page.getByRole('tab', { name: 'Workout Plan', exact: true })
      .or(page.locator('button[aria-label="Workout Plan search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 5. Goal Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allGoalFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.generalFitnessFilter = page.getByRole('radio', { name: /^general fitness/i });
    this.muscleGainFilter = page.getByRole('radio', { name: /^muscle gain/i });
    this.rehabilitationFilter = page.getByRole('radio', { name: /^rehabilitation/i });
    this.enduranceFilter = page.getByRole('radio', { name: /^endurance/i });
    this.powerliftingFilter = page.getByRole('radio', { name: /^powerlifting/i });
    this.strengthFilter = page.getByRole('radio', { name: /^strength/i });
    this.fatLossFilter = page.getByRole('radio', { name: /^fat loss/i });

    // ==========================================
    // 6. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderGoal = page.getByRole('columnheader', { name: /goal/i });
    this.colHeaderSplit = page.getByRole('columnheader', { name: /split/i });
    this.colHeaderDuration = page.getByRole('columnheader', { name: /duration/i });
    this.colHeaderExercises = page.getByRole('columnheader', { name: /exercises/i });
    this.colHeaderSets = page.getByRole('columnheader', { name: /sets/i });
    this.colHeaderActive = page.getByRole('columnheader', { name: /active/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.viewButtons = page.getByRole('menuitem', { name: 'View' })
      .or(page.locator('button[aria-label="View"]'));
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.duplicateButtons = page.getByRole('menuitem', { name: 'Duplicate' })
      .or(page.locator('button[aria-label="Duplicate"]'));
    this.moreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    // ==========================================
    // 7. Action Menu Popover (from 'more' button)
    // ==========================================
    this.actionMenu = page.locator('[role="menu"], .MuiPopover-root');
    this.menuItemDeletePlan = page.getByRole('menuitem', { name: 'Delete plan' });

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
   * Get table row locator filtered by workout plan name or goal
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
   * Get the 'Duplicate' action button for a specific row
   * @param {string} identifier
   */
  getDuplicateButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Duplicate' })
      .or(this.getRow(identifier).locator('button[aria-label="Duplicate"]'));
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
   * Navigate to the Training Workouts Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search workout plans by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter workout plans by goal chip
   * @param {'all' | 'general_fitness' | 'muscle_gain' | 'rehabilitation' | 'endurance' | 'powerlifting' | 'strength' | 'fat_loss'} goal
   */
  async filterByGoal(goal) {
    switch (goal.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':
        await this.allGoalFilter.click();
        break;
      case 'general_fitness':
        await this.generalFitnessFilter.click();
        break;
      case 'muscle_gain':
        await this.muscleGainFilter.click();
        break;
      case 'rehabilitation':
        await this.rehabilitationFilter.click();
        break;
      case 'endurance':
        await this.enduranceFilter.click();
        break;
      case 'powerlifting':
        await this.powerliftingFilter.click();
        break;
      case 'strength':
        await this.strengthFilter.click();
        break;
      case 'fat_loss':
        await this.fatLossFilter.click();
        break;
      default:
        throw new Error(`Unknown goal filter: "${goal}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click 'Create Workout Plan' button
   */
  async createWorkoutPlan() {
    await this.createWorkoutPlanButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.createWorkoutPlanButton.click();
  }

  /**
   * View workout plan for a specific row
   * @param {string} identifier
   */
  async viewPlan(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Edit workout plan for a specific row
   * @param {string} identifier
   */
  async editPlan(identifier) {
    const btn = this.getEditButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Duplicate workout plan for a specific row
   * @param {string} identifier
   */
  async duplicatePlan(identifier) {
    const btn = this.getDuplicateButtonForRow(identifier);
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
   * Delete workout plan via the 'more' menu
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deletePlan(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeletePlan.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeletePlan.click();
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

module.exports = { TrainingWorkoutsPlansPage, WorkoutPlansPage: TrainingWorkoutsPlansPage };

