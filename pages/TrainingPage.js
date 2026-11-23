// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Unified Training Page Object — merges all 6 discipline-specific training POMs.
 *
 * Covers:
 *   - Cardio Plans      (/training/cardio/plans)
 *   - Cardio Assigned   (/training/cardio/assigned)
 *   - Workouts Plans    (/training/workouts/plans)
 *   - Workouts Assigned (/training/workouts/assigned)
 *   - Yoga Plans        (/training/yoga/plans)
 *   - Yoga Assigned     (/training/yoga/assigned)
 *
 * Discipline-specific locators are prefixed: cardio*, workout*, yoga*
 * Shared locators (discipline switcher, view tabs, pagination) are defined once.
 */
class TrainingPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {'cardio'|'workouts'|'yoga'} [discipline='workouts']
   * @param {'plans'|'assigned'} [view='plans']
   */
  constructor(page, discipline = 'workouts', view = 'plans') {
    super(page);
    this.discipline = discipline;
    this.view = view;
    this.url = `/training/${discipline}/${view}`;

    // ==========================================
    // 1. Discipline Switcher (Training workspace)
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
    // ==========================================
    this.plansViewTab = page.getByTestId('training-view-plans')
      .or(page.getByRole('radio', { name: /^plans$/i }));
    this.assignedMembersViewTab = page.getByTestId('training-view-assigned')
      .or(page.getByRole('radio', { name: /assigned members/i }));

    // ==========================================
    // 3. Shared DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Shared action menu
    this.actionMenu = page.locator('[role="menu"], .MuiPopover-root');

    // Shared delete dialog
    this.deleteDialog = page.getByRole('dialog').filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

    // Shared pagination
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i })
      .or(page.locator('button[aria-label="Go to previous page"]'));
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i })
      .or(page.locator('button[aria-label="Go to next page"]'));
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').last();

    // Shared search scope tab
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 4. CARDIO PLANS locators
    // ==========================================
    this.cardioSearchInput = page.getByPlaceholder('Search cardio chart...')
      .or(page.getByRole('textbox', { name: /search cardio chart/i }));
    this.cardioChartSearchScopeTab = page.getByRole('tab', { name: 'Cardio Chart', exact: true })
      .or(page.locator('button[aria-label="Cardio Chart search"]'));
    this.newChartButton = page.getByRole('button', { name: 'New Chart' })
      .or(page.locator('button[aria-label="New Chart"]'));

    // Cardio category filters
    this.allCategoryFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.otherFilter = page.getByRole('radio', { name: /^other/i });
    this.hiitFilter = page.getByRole('radio', { name: /^hiit/i }).first();
    this.coolDownFilter = page.getByRole('radio', { name: /^cool-down/i });
    this.steadyStateFilter = page.getByRole('radio', { name: /^steady-state/i });
    this.warmUpFilter = page.getByRole('radio', { name: /^warm-up/i });
    this.zumbaFilter = page.getByRole('radio', { name: /^zumba/i });
    this.runningFilter = page.getByRole('radio', { name: /^running/i });

    // Cardio row actions
    this.cardioViewButtons = page.getByRole('menuitem', { name: 'View' })
      .or(page.locator('button[aria-label="View"]'));
    this.cardioEditButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.cardioMoreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));
    this.menuItemDuplicate = page.getByRole('menuitem', { name: 'Duplicate' });
    this.menuItemDeleteChart = page.getByRole('menuitem', { name: 'Delete chart' });

    // Cardio column headers
    this.colHeaderChart = page.getByRole('columnheader', { name: /chart/i });
    this.colHeaderCategory = page.getByRole('columnheader', { name: /category/i });
    this.colHeaderDuration = page.getByRole('columnheader', { name: /duration/i });
    this.colHeaderExercises = page.getByRole('columnheader', { name: /exercises/i });
    this.colHeaderActive = page.getByRole('columnheader', { name: /active/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // ==========================================
    // 5. CARDIO ASSIGNED locators
    // ==========================================
    this.addCardioAssignmentButton = page.getByRole('button', { name: 'Add Cardio Assignment' })
      .or(page.locator('button[aria-label="Add Cardio Assignment"]'));
    this.cardioAssignmentSearchInput = page.getByPlaceholder('Search cardio assignment...')
      .or(page.getByRole('textbox', { name: /search cardio assignment/i }));
    this.cardioAssignmentSearchScopeTab = page.getByRole('tab', { name: 'Cardio Assignment', exact: true })
      .or(page.locator('button[aria-label="Cardio Assignment search"]'));

    this.cardioViewDetailsButtons = page.getByRole('menuitem', { name: 'View details' })
      .or(page.locator('button[aria-label="View details"]'));
    this.cardioAssignedMoreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));
    this.menuItemDeleteActiveAssignment = page.getByRole('menuitem', { name: 'Delete active assignment' });

    this.cardioAddAssignmentDialog = page.getByRole('dialog').filter({ hasText: /assignment|cardio/i });
    this.cardioAddAssignmentMemberSelect = this.cardioAddAssignmentDialog.getByRole('combobox').first();
    this.cardioAddAssignmentCancelButton = this.cardioAddAssignmentDialog.getByRole('button', { name: /cancel/i });
    this.cardioAddAssignmentSaveButton = this.cardioAddAssignmentDialog.getByRole('button', { name: /save|assign|confirm|add/i });

    this.cardioDetailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
      .filter({ hasText: /assignment|details|chart/i });
    this.cardioDetailsCloseButton = this.cardioDetailsDrawer.getByRole('button', { name: /close/i })
      .or(this.cardioDetailsDrawer.locator('button[aria-label="close"]'));

    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderActiveChart = page.getByRole('columnheader', { name: /active chart/i });
    this.colHeaderAssignedCharts = page.getByRole('columnheader', { name: /assigned charts/i });
    this.colHeaderLevel = page.getByRole('columnheader', { name: /level/i });
    this.colHeaderStarts = page.getByRole('columnheader', { name: /starts/i });
    this.colHeaderAssignedAt = page.getByRole('columnheader', { name: /assigned at/i });

    // ==========================================
    // 6. WORKOUTS PLANS locators
    // ==========================================
    this.workoutSearchInput = page.getByPlaceholder('Search workout plan...')
      .or(page.getByRole('textbox', { name: /search workout plan/i }));
    this.workoutPlanSearchScopeTab = page.getByRole('tab', { name: 'Workout Plan', exact: true })
      .or(page.locator('button[aria-label="Workout Plan search"]'));
    this.createWorkoutPlanButton = page.getByRole('button', { name: 'Create Workout Plan' })
      .or(page.locator('button[aria-label="Create Workout Plan"]'));

    // Workout goal filters
    this.allGoalFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.generalFitnessFilter = page.getByRole('radio', { name: /^general fitness/i });
    this.muscleGainFilter = page.getByRole('radio', { name: /^muscle gain/i });
    this.rehabilitationFilter = page.getByRole('radio', { name: /^rehabilitation/i });
    this.enduranceFilter = page.getByRole('radio', { name: /^endurance/i });
    this.powerliftingFilter = page.getByRole('radio', { name: /^powerlifting/i });
    this.strengthFilter = page.getByRole('radio', { name: /^strength/i });
    this.fatLossFilter = page.getByRole('radio', { name: /^fat loss/i });

    // Workout plan row actions
    this.workoutViewButtons = page.getByRole('menuitem', { name: 'View' })
      .or(page.locator('button[aria-label="View"]'));
    this.workoutEditButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.workoutDuplicateButtons = page.getByRole('menuitem', { name: 'Duplicate' })
      .or(page.locator('button[aria-label="Duplicate"]'));
    this.workoutMoreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));
    this.menuItemDeletePlan = page.getByRole('menuitem', { name: 'Delete plan' });

    // Workout plan column headers
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderGoal = page.getByRole('columnheader', { name: /goal/i });
    this.colHeaderSplit = page.getByRole('columnheader', { name: /split/i });
    this.colHeaderSets = page.getByRole('columnheader', { name: /sets/i });

    // ==========================================
    // 7. WORKOUTS ASSIGNED locators
    // ==========================================
    this.addWorkoutAssignmentButton = page.getByRole('button', { name: 'Add Workout Assignment' })
      .or(page.locator('button[aria-label="Add Workout Assignment"]'));
    this.workoutAssignmentSearchInput = page.getByPlaceholder('Search workout assignment...')
      .or(page.getByRole('textbox', { name: /search workout assignment/i }));
    this.workoutAssignmentSearchScopeTab = page.getByRole('tab', { name: 'Workout Assignment', exact: true })
      .or(page.locator('button[aria-label="Workout Assignment search"]'));

    this.workoutViewDetailsButtons = page.getByRole('menuitem', { name: 'View details' })
      .or(page.locator('button[aria-label="View details"]'));
    this.workoutAssignedMoreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    this.workoutAddAssignmentDialog = page.getByRole('dialog').filter({ hasText: /assignment|workout/i });
    this.workoutAddAssignmentMemberSelect = this.workoutAddAssignmentDialog.getByRole('combobox').first();
    this.workoutAddAssignmentCancelButton = this.workoutAddAssignmentDialog.getByRole('button', { name: /cancel/i });
    this.workoutAddAssignmentSaveButton = this.workoutAddAssignmentDialog.getByRole('button', { name: /save|assign|confirm|add/i });

    this.workoutDetailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
      .filter({ hasText: /assignment|details|plan/i });
    this.workoutDetailsCloseButton = this.workoutDetailsDrawer.getByRole('button', { name: /close/i })
      .or(this.workoutDetailsDrawer.locator('button[aria-label="close"]'));

    this.colHeaderActivePlan = page.getByRole('columnheader', { name: /active plan/i });
    this.colHeaderAssignedPlans = page.getByRole('columnheader', { name: /assigned plans/i });

    // ==========================================
    // 8. YOGA PLANS locators
    // ==========================================
    this.yogaSearchInput = page.getByPlaceholder('Search yoga chart...')
      .or(page.getByRole('textbox', { name: /search yoga chart/i }));
    this.yogaChartSearchScopeTab = page.getByRole('tab', { name: 'Yoga Chart', exact: true })
      .or(page.locator('button[aria-label="Yoga Chart search"]'));
    // yoga plans also uses this.newChartButton (defined above in cardio, same button name)

    // Yoga category filters
    this.flowFilter = page.getByRole('radio', { name: /^flow/i });
    this.balanceFilter = page.getByRole('radio', { name: /^balance/i });
    this.powerFilter = page.getByRole('radio', { name: /^power/i });
    this.stretchFilter = page.getByRole('radio', { name: /^stretch/i });
    this.restorativeFilter = page.getByRole('radio', { name: /^restorative/i });
    this.morningFlowFilter = page.getByRole('radio', { name: /^morning flow/i });
    this.hipOpenerFilter = page.getByRole('radio', { name: /^hip opener/i });

    // Yoga row actions (same locators as cardio plans — shared above)
    this.colHeaderPoses = page.getByRole('columnheader', { name: /poses/i });

    // ==========================================
    // 9. YOGA ASSIGNED locators
    // ==========================================
    this.addYogaAssignmentButton = page.getByRole('button', { name: 'Add Yoga Assignment' })
      .or(page.locator('button[aria-label="Add Yoga Assignment"]'));
    this.yogaAssignmentSearchInput = page.getByPlaceholder('Search yoga assignment...')
      .or(page.getByRole('textbox', { name: /search yoga assignment/i }));
    this.yogaAssignmentSearchScopeTab = page.getByRole('tab', { name: 'Yoga Assignment', exact: true })
      .or(page.locator('button[aria-label="Yoga Assignment search"]'));

    this.yogaViewDetailsButtons = page.getByRole('menuitem', { name: 'View details' })
      .or(page.locator('button[aria-label="View details"]'));
    this.yogaAssignedMoreButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    this.yogaAddAssignmentDialog = page.getByRole('dialog').filter({ hasText: /assignment|yoga/i });
    this.yogaAddAssignmentMemberSelect = this.yogaAddAssignmentDialog.getByRole('combobox').first();
    this.yogaAddAssignmentCancelButton = this.yogaAddAssignmentDialog.getByRole('button', { name: /cancel/i });
    this.yogaAddAssignmentSaveButton = this.yogaAddAssignmentDialog.getByRole('button', { name: /save|assign|confirm|add/i });

    this.yogaDetailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
      .filter({ hasText: /assignment|details|chart/i });
    this.yogaDetailsCloseButton = this.yogaDetailsDrawer.getByRole('button', { name: /close/i })
      .or(this.yogaDetailsDrawer.locator('button[aria-label="close"]'));
  }

  // ==========================================
  // Shared Dynamic Getters
  // ==========================================

  /** @param {string} identifier */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /** @param {string} identifier */
  getViewButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View' })
      .or(this.getRow(identifier).locator('button[aria-label="View"]'));
  }

  /** @param {string} identifier */
  getEditButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit"]'));
  }

  /** @param {string} identifier */
  getDuplicateButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Duplicate' })
      .or(this.getRow(identifier).locator('button[aria-label="Duplicate"]'));
  }

  /** @param {string} identifier */
  getMoreButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'more' })
      .or(this.getRow(identifier).locator('button[aria-label="more"]'));
  }

  /** @param {string} identifier */
  getViewDetailsButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View details' })
      .or(this.getRow(identifier).locator('button[aria-label="View details"]'));
  }

  /** @param {string} colName */
  getSortButtonForColumn(colName) {
    return this.page.getByRole('columnheader', { name: new RegExp(colName, 'i') })
      .locator('button[aria-label="Sort"]');
  }

  /** @param {string} colName */
  getColumnMenuButton(colName) {
    return this.page.locator(`button[aria-label="${colName} column menu"]`);
  }

  // ==========================================
  // Navigation Methods
  // ==========================================

  async goto() {
    await this.navigate(this.url);
    // Wait for whichever search input is relevant
    const searchInputs = [
      this.cardioSearchInput,
      this.workoutSearchInput,
      this.yogaSearchInput,
      this.cardioAssignmentSearchInput,
      this.workoutAssignmentSearchInput,
      this.yogaAssignmentSearchInput,
    ];
    await Promise.race(
      searchInputs.map(si => si.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}))
    );
  }

  /**
   * @param {'workouts'|'yoga'|'cardio'} discipline
   */
  async switchDiscipline(discipline) {
    switch (discipline.toLowerCase()) {
      case 'workouts': await this.workoutsDisciplineTab.click(); break;
      case 'yoga':     await this.yogaDisciplineTab.click();     break;
      case 'cardio':   await this.cardioDisciplineTab.click();   break;
      default: throw new Error(`Unknown discipline: "${discipline}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * @param {'plans'|'assigned'} view
   */
  async switchView(view) {
    switch (view.toLowerCase()) {
      case 'plans':    await this.plansViewTab.click();          break;
      case 'assigned': await this.assignedMembersViewTab.click(); break;
      default: throw new Error(`Unknown view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  // ==========================================
  // Cardio Plans Methods  (from TrainingCardioPlansPage)
  // ==========================================

  async search(query) {
    // Auto-detect which search input is active
    for (const si of [
      this.cardioSearchInput, this.workoutSearchInput, this.yogaSearchInput,
      this.cardioAssignmentSearchInput, this.workoutAssignmentSearchInput, this.yogaAssignmentSearchInput,
    ]) {
      if (await si.isVisible().catch(() => false)) {
        await si.clear();
        await si.fill(query);
        await this.page.waitForTimeout(1000);
        return;
      }
    }
  }

  /**
   * @param {'all'|'other'|'hiit'|'cool_down'|'steady_state'|'warm_up'|'zumba'|'running'} category
   */
  async filterCardioByCategory(category) {
    switch (category.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':          await this.allCategoryFilter.click();  break;
      case 'other':        await this.otherFilter.click();        break;
      case 'hiit':         await this.hiitFilter.click();         break;
      case 'cool_down':    await this.coolDownFilter.click();     break;
      case 'steady_state': await this.steadyStateFilter.click();  break;
      case 'warm_up':      await this.warmUpFilter.click();       break;
      case 'zumba':        await this.zumbaFilter.click();        break;
      case 'running':      await this.runningFilter.click();      break;
      default: throw new Error(`Unknown cardio category: "${category}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async createNewChart() {
    await this.newChartButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.newChartButton.click();
  }

  async viewChart(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async editChart(identifier) {
    const btn = this.getEditButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async openMoreMenu(identifier) {
    const btn = this.getMoreButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.actionMenu.waitFor({ state: 'visible', timeout: 5000 });
  }

  async duplicateChart(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemDuplicate.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDuplicate.click();
  }

  async deleteChart(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteChart.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteChart.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Cardio Assigned Methods  (from TrainingCardioAssignedPage)
  // ==========================================

  async openAddCardioAssignment() {
    await this.addCardioAssignmentButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addCardioAssignmentButton.click();
    await this.cardioAddAssignmentDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async viewCardioDetails(identifier) {
    const btn = this.getViewDetailsButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async deleteCardioActiveAssignment(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteActiveAssignment.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteActiveAssignment.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Workout Plans Methods  (from TrainingWorkoutsPlansPage)
  // ==========================================

  /**
   * @param {'all'|'general_fitness'|'muscle_gain'|'rehabilitation'|'endurance'|'powerlifting'|'strength'|'fat_loss'} goal
   */
  async filterWorkoutByGoal(goal) {
    switch (goal.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':              await this.allGoalFilter.click();         break;
      case 'general_fitness':  await this.generalFitnessFilter.click();  break;
      case 'muscle_gain':      await this.muscleGainFilter.click();      break;
      case 'rehabilitation':   await this.rehabilitationFilter.click();  break;
      case 'endurance':        await this.enduranceFilter.click();       break;
      case 'powerlifting':     await this.powerliftingFilter.click();    break;
      case 'strength':         await this.strengthFilter.click();        break;
      case 'fat_loss':         await this.fatLossFilter.click();         break;
      default: throw new Error(`Unknown goal filter: "${goal}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async createWorkoutPlan() {
    await this.createWorkoutPlanButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.createWorkoutPlanButton.click();
  }

  async viewPlan(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async editPlan(identifier) {
    const btn = this.getEditButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async duplicatePlan(identifier) {
    const btn = this.getDuplicateButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async deletePlan(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeletePlan.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeletePlan.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Workout Assigned Methods  (from TrainingWorkoutAssignedPage)
  // ==========================================

  async openAddWorkoutAssignment() {
    await this.addWorkoutAssignmentButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addWorkoutAssignmentButton.click();
    await this.workoutAddAssignmentDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async viewWorkoutDetails(identifier) {
    const btn = this.getViewDetailsButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async deleteWorkoutActiveAssignment(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteActiveAssignment.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteActiveAssignment.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Yoga Plans Methods  (from TrainingYogaPlansPage)
  // ==========================================

  /**
   * @param {'all'|'flow'|'balance'|'power'|'stretch'|'restorative'|'morning_flow'|'hip_opener'} category
   */
  async filterYogaByCategory(category) {
    switch (category.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'all':          await this.allCategoryFilter.click();  break;
      case 'flow':         await this.flowFilter.click();         break;
      case 'balance':      await this.balanceFilter.click();      break;
      case 'power':        await this.powerFilter.click();        break;
      case 'stretch':      await this.stretchFilter.click();      break;
      case 'restorative':  await this.restorativeFilter.click();  break;
      case 'morning_flow': await this.morningFlowFilter.click();  break;
      case 'hip_opener':   await this.hipOpenerFilter.click();    break;
      default: throw new Error(`Unknown yoga category: "${category}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async duplicateYogaChart(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemDuplicate.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDuplicate.click();
  }

  async deleteYogaChart(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteChart.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteChart.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Yoga Assigned Methods  (from TrainingYogaAssignedPage)
  // ==========================================

  async openAddYogaAssignment() {
    await this.addYogaAssignmentButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addYogaAssignmentButton.click();
    await this.yogaAddAssignmentDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async viewYogaDetails(identifier) {
    const btn = this.getViewDetailsButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async deleteYogaActiveAssignment(identifier, confirm = true) {
    await this.openMoreMenu(identifier);
    await this.menuItemDeleteActiveAssignment.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemDeleteActiveAssignment.click();
    if (await this.deleteDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.deleteConfirmButton.click();
      else await this.deleteCancelButton.click();
    }
  }

  // ==========================================
  // Pagination
  // ==========================================

  async goToNextPage() {
    await this.nextPageButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.nextPageButton.click();
    await this.page.waitForTimeout(1000);
  }

  async goToPreviousPage() {
    await this.prevPageButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.prevPageButton.click();
    await this.page.waitForTimeout(1000);
  }
}

// ==========================================
// Zero-break backward-compatible exports
// ==========================================
module.exports = {
  TrainingPage,
  // Original class names → all aliased to TrainingPage
  TrainingCardioPlansPage:    TrainingPage,
  TrainingCardioAssignedPage: TrainingPage,
  TrainingWorkoutsPlansPage:  TrainingPage,
  TrainingWorkoutAssignedPage:TrainingPage,
  TrainingYogaPlansPage:      TrainingPage,
  TrainingYogaAssignedPage:   TrainingPage,
  // Short aliases used in some specs
  CardioPlansPage:     TrainingPage,
  CardioAssignedPage:  TrainingPage,
  WorkoutPlansPage:    TrainingPage,
  WorkoutAssignedPage: TrainingPage,
  YogaPlansPage:       TrainingPage,
  YogaAssignedPage:    TrainingPage,
};
