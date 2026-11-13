// @ts-check

/**
 * RBAC Permission and Access Matrix across user roles in ScoreFit.
 * Built according to skills/planner.md specifications.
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
 * Data-Driven Matrix Schema:
 * - role: Role identifier
 * - storageStatePath: Path to saved Playwright auth storage state
 * - allowedUrls: Direct routes the role has authorization to access
 * - forbiddenUrls: Direct routes that must block/redirect (403/dashboard/login)
 * - visibleSelectors: CSS/Role selectors that must be visible (Layer 1)
 * - hiddenSelectors: CSS/Role selectors that must be hidden or absent (Layer 1)
 * - apiEndpoints: Restricted backend endpoints for 401/403 assertion (Layer 3)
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
      '/roles', // guarded for platform superadmin
      '/users', // guarded for platform superadmin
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
      'button:has-text("Delete plan")', // SCORFIT-373
      'button:has-text("Delete active assignment")', // SCORFIT-374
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
      'table tbody tr', // Member list view-only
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
      'button[aria-label="Sell"]', // SCORFIT-369
      'button:has-text("Sell")', // SCORFIT-369
      'button:has-text("Manual Punch")', // SCORFIT-375
      'button:has-text("Delete plan")', // SCORFIT-376
      'button:has-text("Delete active assignment")', // SCORFIT-377
      'button:has-text("Add event")', // SCORFIT-367
      'button:has-text("Delete event")', // SCORFIT-367 / SCORFIT-370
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
      'button:has-text("Lead Setup")', // SCORFIT-371 target
    ],
    hiddenSelectors: [
      'a[href*="/staff"]',
      'a[href*="/reports"]',
      'a[href*="billing-invoice"]',
      'button:has-text("Delete event")', // SCORFIT-370
      'button:has-text("Delete asset")', // SCORFIT-372
      'button:has-text("Delete locker")', // SCORFIT-372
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

// Retain object map for backwards-compatibility with existing tests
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
  RBAC_DATA_MATRIX,
  RBAC_MATRIX,
};
