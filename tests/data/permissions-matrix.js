// @ts-check

/**
 * Unified RBAC Permissions & Data Matrix for ScoreFit.
 * Merges feature-level permission flags, route guards, UI selectors, and API endpoints.
 */

const ROLES = {
  SUPER_ADMIN: 'superadmin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  TRAINER: 'trainer',
  RECEPTIONIST: 'receptionist',
  MEMBER: 'member',
};

/**
 * Multi-Branch Configuration.
 * ScoreFit branches with dedicated staff and shared administrator.
 */
const BRANCHES = [
  {
    id: 'main',
    name: 'Main Branch',
    description: 'Default / Primary gym branch',
  },
  {
    id: 'max-plan',
    name: 'max branch',
    description: 'Max branch with dedicated staff',
  },
  {
    id: 'basic-plan',
    name: 'basic branch',
    description: 'Basic branch with dedicated staff',
  },
];

/**
 * Roles per branch:
 * - Admin is common across all branches
 * - Manager, Receptionist, Trainer are branch-specific
 */
const BRANCH_ROLES = [
  {
    role: 'admin',
    label: 'Admin',
    isCommon: true,
    canAddMember: true,
    canEditMember: true,
    canDeleteMember: true,
    canAssignTraining: true,
    description: 'Common across all branches with full management capability',
  },
  {
    role: 'manager',
    label: 'Manager',
    isCommon: false,
    canAddMember: true,
    canEditMember: true,
    canDeleteMember: false,
    canAssignTraining: true,
    description: 'Branch-specific manager with operational permissions',
  },
  {
    role: 'receptionist',
    label: 'Receptionist',
    isCommon: false,
    canAddMember: true,
    canEditMember: true,
    canDeleteMember: false,
    canAssignTraining: false,
    description: 'Branch-specific receptionist with member registration permissions and training restriction',
  },
  {
    role: 'trainer',
    label: 'Trainer',
    isCommon: false,
    canAddMember: false,
    canEditMember: false,
    canDeleteMember: false,
    canAssignTraining: true,
    description: 'Branch-specific trainer with training assignment permission and member CRUD restrictions',
  },
];

/**
 * Feature-level RBAC Permissions Matrix.
 * Consumed by parameterised E2E test suites in tests/e2e/.
 */
const PERMISSIONS = [
  {
    role: 'admin',
    label: 'Admin',
    storageState: 'playwright/.auth/admin.json',
    tags: ['@admin'],

    // ── Members ──────────────────────────────────────────
    canAddMember: true,
    canEditMember: true,
    canDeleteMember: true,
    canViewMembers: true,

    // ── Products ─────────────────────────────────────────
    canAddProduct: true,
    canEditProduct: true,
    canDeleteProduct: true,
    canViewProducts: true,

    // ── Staff ────────────────────────────────────────────
    canCreateStaff: true,
    canEditStaff: true,
    canDeleteStaff: true,
    canViewStaff: true,

    // ── Sales / Billing / Reports / Modules ───────────────
    canAccessSales: true,
    canAccessBilling: true,
    canAccessReports: true,
    canAccessLeads: true,
    canAccessTraining: true,
    canAccessFacilities: true,

    // ── UI Controls (true = element is hidden) ────────────
    sellButtonHidden: false,
    manualPunchHidden: false,
    deletePlanHidden: false,
    deleteAssignmentHidden: false,

    // ── Route Access ─────────────────────────────────────
    allowedRoutes: [
      '/dashboard', '/members', '/attendance', '/sales', '/leads',
      '/training', '/calendar', '/staff', '/session-plans',
      '/products', '/reports', '/billing-invoice',
    ],
    forbiddenRoutes: ['/roles', '/users'],
  },

  {
    role: 'manager',
    label: 'Manager',
    storageState: 'playwright/.auth/manager.json',
    tags: ['@manager'],

    canAddMember: true,
    canEditMember: true,
    canDeleteMember: false,
    canViewMembers: true,

    canAddProduct: true,
    canEditProduct: true,
    canDeleteProduct: false,
    canViewProducts: true,

    canCreateStaff: false,
    canEditStaff: false,
    canDeleteStaff: false,
    canViewStaff: false,

    canAccessSales: true,
    canAccessBilling: false,
    canAccessReports: true,
    canAccessLeads: true,
    canAccessTraining: true,
    canAccessFacilities: false,

    sellButtonHidden: false,
    manualPunchHidden: false,
    deletePlanHidden: true,
    deleteAssignmentHidden: true,

    allowedRoutes: [
      '/dashboard', '/members', '/attendance', '/sales', '/leads',
      '/training', '/calendar', '/products', '/reports',
    ],
    forbiddenRoutes: ['/roles', '/users', '/billing-invoice', '/staff'],
  },

  {
    role: 'receptionist',
    label: 'Receptionist',
    storageState: 'playwright/.auth/receptionist.json',
    tags: ['@receptionist'],

    canAddMember: true,
    canEditMember: true,
    canDeleteMember: false,
    canViewMembers: true,

    canAddProduct: false,
    canEditProduct: false,
    canDeleteProduct: false,
    canViewProducts: false,

    canCreateStaff: false,
    canEditStaff: false,
    canDeleteStaff: false,
    canViewStaff: false,

    canAccessSales: false,
    canAccessBilling: false,
    canAccessReports: false,
    canAccessLeads: true,
    canAccessTraining: false,
    canAccessFacilities: true,

    sellButtonHidden: false,
    manualPunchHidden: false,
    deletePlanHidden: false,
    deleteAssignmentHidden: false,

    allowedRoutes: [
      '/dashboard', '/members', '/attendance', '/leads', '/calendar', '/facilities',
    ],
    forbiddenRoutes: [
      '/staff', '/products', '/inventory', '/reports', '/billing-invoice',
      '/roles', '/users', '/settings',
    ],
  },

  {
    role: 'trainer',
    label: 'Trainer',
    storageState: 'playwright/.auth/trainer.json',
    tags: ['@trainer'],

    canAddMember: false,
    canEditMember: false,
    canDeleteMember: false,
    canViewMembers: true,

    canAddProduct: false,
    canEditProduct: false,
    canDeleteProduct: false,
    canViewProducts: false,

    canCreateStaff: false,
    canEditStaff: false,
    canDeleteStaff: false,
    canViewStaff: false,

    canAccessSales: false,
    canAccessBilling: false,
    canAccessReports: false,
    canAccessLeads: false,
    canAccessTraining: true,
    canAccessFacilities: false,

    sellButtonHidden: true,
    manualPunchHidden: true,
    deletePlanHidden: true,
    deleteAssignmentHidden: true,

    allowedRoutes: [
      '/dashboard', '/members', '/attendance', '/training', '/calendar',
    ],
    forbiddenRoutes: [
      '/sales', '/leads', '/staff', '/products', '/inventory',
      '/reports', '/billing-invoice', '/roles', '/users', '/settings',
    ],
  },
];

/**
 * Data-Driven Matrix Schema for Route Guards, Selectors & API tests.
 */
const RBAC_DATA_MATRIX = [
  {
    role: ROLES.ADMIN,
    storageStatePath: 'playwright/.auth/admin.json',
    allowedUrls: [
      '/dashboard',
      '/members',
      '/attendance',
      '/sales',
      '/leads',
      '/training',
      '/calendar',
      '/staff',
      '/session-plans',
      '/products',
      '/reports',
      '/billing-invoice',
    ],
    forbiddenUrls: [
      '/roles',
      '/users',
    ],
    visibleSelectors: [
      'button:has-text("Add member")',
      'button:has-text("Export")',
      'button:has-text("Add stock")',
      'button:has-text("Add event")',
      'button:has-text("Invite staff")',
      'button:has-text("Activate plan")',
    ],
    hiddenSelectors: [
      '[data-testid="platform-superadmin-tools"]',
      'a[href="/roles"]',
      'a[href="/users"]',
    ],
    apiEndpoints: [
      { url: '/api/v1/superadmin/tenants', method: 'GET', expectedStatus: 403 },
      { url: '/api/v1/superadmin/roles', method: 'GET', expectedStatus: 403 },
    ],
  },

  {
    role: ROLES.MANAGER,
    storageStatePath: 'playwright/.auth/manager.json',
    allowedUrls: [
      '/dashboard',
      '/members',
      '/attendance',
      '/sales',
      '/leads',
      '/training',
      '/calendar',
      '/products',
      '/reports',
    ],
    forbiddenUrls: [
      '/roles',
      '/users',
      '/billing-invoice',
      '/staff',
    ],
    visibleSelectors: [
      'button:has-text("Add member")',
      'button:has-text("Manual Punch")',
      'button:has-text("New Sale")',
      'button:has-text("Add lead")',
      'button:has-text("Add stock")',
    ],
    hiddenSelectors: [
      'a[href*="billing-invoice"]',
      'a[href*="/staff"]',
      'button:has-text("Delete plan")',
      'button:has-text("Delete active assignment")',
      'button:has-text("Delete member")',
    ],
    apiEndpoints: [
      { url: '/api/v1/billing/subscriptions', method: 'POST', expectedStatus: 403 },
      { url: '/api/v1/staff/roles', method: 'POST', expectedStatus: 403 },
    ],
  },

  {
    role: ROLES.TRAINER,
    storageStatePath: 'playwright/.auth/trainer.json',
    allowedUrls: [
      '/dashboard',
      '/members',
      '/attendance',
      '/training',
      '/calendar',
    ],
    forbiddenUrls: [
      '/sales',
      '/leads',
      '/staff',
      '/products',
      '/inventory',
      '/reports',
      '/billing-invoice',
      '/roles',
      '/users',
      '/settings',
    ],
    visibleSelectors: [
      'table tbody tr',
      'a[href*="/training"]',
      'a[href*="/calendar"]',
    ],
    hiddenSelectors: [
      'a[href*="/sales"]',
      'a[href*="/leads"]',
      'a[href*="/products"]',
      'a[href*="/staff"]',
      'a[href*="/reports"]',
      'a[href*="billing-invoice"]',
      'button[aria-label="Sell"]',
      'button:has-text("Sell")',
      'button:has-text("Manual Punch")',
      'button:has-text("Delete plan")',
      'button:has-text("Delete active assignment")',
      'button:has-text("Add event")',
      'button:has-text("Delete event")',
    ],
    apiEndpoints: [
      { url: '/api/v1/sales/orders', method: 'POST', expectedStatus: 403 },
      { url: '/api/v1/attendance/manual-punch', method: 'POST', expectedStatus: 403 },
      { url: '/api/v1/leads', method: 'GET', expectedStatus: 403 },
    ],
  },

  {
    role: ROLES.RECEPTIONIST,
    storageStatePath: 'playwright/.auth/receptionist.json',
    allowedUrls: [
      '/dashboard',
      '/members',
      '/attendance',
      '/leads',
      '/calendar',
      '/facilities',
    ],
    forbiddenUrls: [
      '/staff',
      '/products',
      '/inventory',
      '/reports',
      '/billing-invoice',
      '/roles',
      '/users',
      '/settings',
    ],
    visibleSelectors: [
      'button:has-text("Add member")',
      'button:has-text("Manual Punch")',
      'button:has-text("Add lead")',
      'button:has-text("Assign locker")',
      'button:has-text("Lead Setup")',
    ],
    hiddenSelectors: [
      'a[href*="/staff"]',
      'a[href*="/reports"]',
      'a[href*="billing-invoice"]',
      'button:has-text("Delete event")',
      'button:has-text("Delete asset")',
      'button:has-text("Delete locker")',
      'button:has-text("Delete member")',
      'button:has-text("Suspend member")',
    ],
    apiEndpoints: [
      { url: '/api/v1/facilities/lockers/1', method: 'DELETE', expectedStatus: 403 },
      { url: '/api/v1/reports/revenue', method: 'GET', expectedStatus: 403 },
      { url: '/api/v1/staff', method: 'GET', expectedStatus: 403 },
    ],
  },

  {
    role: ROLES.MEMBER,
    storageStatePath: 'playwright/.auth/member.json',
    allowedUrls: [
      '/portal/profile',
      '/portal/workouts',
      '/portal/attendance',
      '/portal/invoices',
    ],
    forbiddenUrls: [
      '/dashboard',
      '/members',
      '/attendance',
      '/sales',
      '/leads',
      '/products',
      '/inventory',
      '/training',
      '/calendar',
      '/staff',
      '/reports',
      '/settings',
      '/billing-invoice',
    ],
    visibleSelectors: [
      '[data-testid="member-profile"]',
      'a[href*="/portal/workouts"]',
      'a[href*="/portal/attendance"]',
      'a[href*="/portal/invoices"]',
    ],
    hiddenSelectors: [
      'nav.sidebar-admin',
      'a[href="/dashboard"]',
      'a[href="/members"]',
      'a[href="/sales"]',
      'a[href="/staff"]',
      'button:has-text("Add member")',
      'button:has-text("Manual Punch")',
    ],
    apiEndpoints: [
      { url: '/api/v1/members', method: 'GET', expectedStatus: 403 },
      { url: '/api/v1/attendance', method: 'POST', expectedStatus: 403 },
    ],
  },
];

const RBAC_MATRIX = RBAC_DATA_MATRIX.reduce((acc, curr) => {
  acc[curr.role] = {
    allowedRoutes: curr.allowedUrls,
    deniedRoutes: curr.forbiddenUrls,
    storageStatePath: curr.storageStatePath,
    visibleSelectors: curr.visibleSelectors,
    hiddenSelectors: curr.hiddenSelectors,
    apiEndpoints: curr.apiEndpoints,
  };
  return acc;
}, {});

module.exports = {
  ROLES,
  BRANCHES,
  BRANCH_ROLES,
  PERMISSIONS,
  RBAC_DATA_MATRIX,
  RBAC_MATRIX,
};
