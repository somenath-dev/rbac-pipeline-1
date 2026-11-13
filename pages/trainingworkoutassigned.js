// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Training Workouts Assigned Members page (/training/workouts/assigned).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class TrainingWorkoutAssignedPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/training/workouts/assigned';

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
    this.addWorkoutAssignmentButton = page.getByRole('button', { name: 'Add Workout Assignment' })
      .or(page.locator('button[aria-label="Add Workout Assignment"]'));

    // ==========================================
    // 4. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search workout assignment...')
      .or(page.getByRole('textbox', { name: /search workout assignment/i }));
    this.workoutAssignmentSearchScopeTab = page.getByRole('tab', { name: 'Workout Assignment', exact: true })
      .or(page.locator('button[aria-label="Workout Assignment search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 5. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderActivePlan = page.getByRole('columnheader', { name: /active plan/i });
    this.colHeaderAssignedPlans = page.getByRole('columnheader', { name: /assigned plans/i });
    this.colHeaderGoal = page.getByRole('columnheader', { name: /goal/i });
    this.colHeaderStarts = page.getByRole('columnheader', { name: /starts/i });
    this.colHeaderAssignedAt = page.getByRole('columnheader', { name: /assigned at/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.viewDetailsButtons = page.getByRole('menuitem', { name: 'View details' })
      .or(page.locator('button[aria-label="View details"]'));
    this.moreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    // ==========================================
    // 6. Action Menu Popover (from 'more' button)
    // ==========================================
    this.actionMenu = page.locator('[role="menu"], .MuiPopover-root');
    this.menuItemDeleteActiveAssignment = page.getByRole('menuitem', { name: 'Delete active assignment' });

    // ==========================================
    // 7. Add Workout Assignment Modal Dialog
    // ==========================================
    this.addAssignmentDialog = page.getByRole('dialog')
      .filter({ hasText: /assignment|workout/i });
    this.addAssignmentMemberSelect = this.addAssignmentDialog.getByRole('combobox').first();
    this.addAssignmentCancelButton = this.addAssignmentDialog.getByRole('button', { name: /cancel/i });
    this.addAssignmentSaveButton = this.addAssignmentDialog.getByRole('button', { name: /save|assign|confirm|add/i });

    // ==========================================
    // 8. Delete Confirmation Dialog
    // ==========================================
    this.deleteDialog = page.getByRole('dialog')
      .filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

    // ==========================================
    // 9. View Details Drawer / Modal
    // ==========================================
    this.detailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
      .filter({ hasText: /assignment|details|plan/i });
    this.detailsCloseButton = this.detailsDrawer.getByRole('button', { name: /close/i })
      .or(this.detailsDrawer.locator('button[aria-label="close"]'));

    // ==========================================
    // 10. Pagination Controls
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
   * Get table row locator filtered by member name, phone, or active plan name
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View details' action button for a specific row
   * @param {string} identifier
   */
  getViewDetailsButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View details' })
      .or(this.getRow(identifier).locator('button[aria-label="View details"]'));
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
   * Navigate to the Training Workouts Assigned page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search workout assignments by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click 'Add Workout Assignment' button
   */
  async openAddWorkoutAssignment() {
    await this.addWorkoutAssignmentButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addWorkoutAssignmentButton.click();
    await this.addAssignmentDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * View assignment details for a specific row
   * @param {string} identifier
   */
  async viewDetails(identifier) {
    const btn = this.getViewDetailsButtonForRow(identifier);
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
   * Delete active assignment via the 'more' menu
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteActiveAssignment(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteActiveAssignment.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteActiveAssignment.click();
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

module.exports = { TrainingWorkoutAssignedPage, WorkoutAssignedPage: TrainingWorkoutAssignedPage };

