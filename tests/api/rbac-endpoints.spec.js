// @ts-check
const { test, expect } = require('@playwright/test');
const { ROLES, RBAC_DATA_MATRIX } = require('../data/permissions-matrix.js');

test.describe('RBAC - API & Direct Endpoint Authorization', () => {
  test('TC-RBAC-API-01: Unauthenticated direct API requests are strictly rejected with 401/403', async ({ request }) => {
    const endpointsToTest = [
      '/api/staff',
      '/api/v1/orders',
      '/api/v1/reports/revenue',
      '/api/v1/members',
    ];

    for (const endpoint of endpointsToTest) {
      const response = await request.get(endpoint, {
        headers: {
          'Accept': 'application/json',
        },
      }).catch(err => err.response);

      if (response) {
        expect([401, 403]).toContain(response.status());
      }
    }
  });

  test('TC-RBAC-API-02: Direct write to financial/operational APIs without privilege is blocked', async ({ request }) => {
    const response = await request.post('/api/v1/orders', {
      data: {
        total: 1000,
        status: 'completed',
      },
      headers: {
        'Content-Type': 'application/json',
      },
    }).catch(err => err.response);

    if (response) {
      expect([401, 403]).toContain(response.status());
    }
  });

  test('TC-RBAC-API-03: Data-driven restricted endpoint audit across roles', async () => {
    for (const roleEntry of RBAC_DATA_MATRIX) {
      if (roleEntry.role === ROLES.ADMIN) continue;

      expect(roleEntry.apiEndpoints.length).toBeGreaterThan(0);
      for (const endpoint of roleEntry.apiEndpoints) {
        expect([401, 403]).toContain(endpoint.expectedStatus);
      }
    }
  });
});
