// @ts-check

/**
 * Test login credentials for each branch and role.
 * All values come from environment variables (see .env.example). Never hardcode logins here.
 *
 * - Admin is shared by all branches.
 * - Manager, Receptionist and Trainer have a separate login per branch.
 */

/** @param {string} prefix */
const login = (prefix) => ({
  email: process.env[`${prefix}_EMAIL`] || '',
  password: process.env[`${prefix}_PASSWORD`] || '',
});

const admin = login('SCOREFIT_ADMIN');

/**
 * @param {string} id
 * @param {string} name
 * @param {string} envKey
 */
const createBranch = (id, name, envKey) => ({
  id,
  name,
  admin,
  manager: login(`SCOREFIT_${envKey}_MANAGER`),
  receptionist: login(`SCOREFIT_${envKey}_RECEPTIONIST`),
  trainer: login(`SCOREFIT_${envKey}_TRAINER`),
});

const branches = {
  'main': createBranch('main', 'Main Branch', 'MAIN'),
  'max-plan': createBranch('max-plan', 'max branch', 'MAX'),
  'basic-plan': createBranch('basic-plan', 'basic branch', 'BASIC'),
};

/**
 * Gets the login for a branch and role.
 * @param {string} [branchId]
 * @param {string} [role]
 */
function getCredentials(branchId = 'main', role = 'admin') {
  const branch = branches[branchId] || branches['main'];
  return branch[role];
}

module.exports = { admin, branches, getCredentials };
