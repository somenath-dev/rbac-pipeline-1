// @ts-check

/**
 * Multi-Branch & Multi-Role Test Credential Provider.
 * Supports:
 * - Admin (common across all branches)
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 3 Staff Roles per branch: Manager, Receptionist, Trainer
 */

const defaultPassword = process.env.SCOREFIT_PASSWORD || '87654321';
const adminEmail = process.env.SCOREFIT_ADMIN_EMAIL || process.env.SCOREFIT_EMAIL || 'som.live2023@gmail.com';
const adminPassword = process.env.SCOREFIT_ADMIN_PASSWORD || defaultPassword;

const branches = {
  'main': {
    id: 'main',
    name: 'Main Branch',
    admin: {
      email: adminEmail,
      password: adminPassword,
    },
    manager: {
      email: process.env.SCOREFIT_MAIN_MANAGER_EMAIL || process.env.SCOREFIT_MANAGER_EMAIL || 'somenath.chakraborty+manager@appspade.com',
      password: process.env.SCOREFIT_MAIN_MANAGER_PASSWORD || process.env.SCOREFIT_MANAGER_PASSWORD || defaultPassword,
    },
    receptionist: {
      email: process.env.SCOREFIT_MAIN_RECEPTIONIST_EMAIL || process.env.SCOREFIT_RECEPTIONIST_EMAIL || 'som.live2023+fcoc@gmail.com',
      password: process.env.SCOREFIT_MAIN_RECEPTIONIST_PASSWORD || process.env.SCOREFIT_RECEPTIONIST_PASSWORD || defaultPassword,
    },
    trainer: {
      email: process.env.SCOREFIT_MAIN_TRAINER_EMAIL || process.env.SCOREFIT_TRAINER_EMAIL || 'somenath.chakraborty+edep@appspade.com',
      password: process.env.SCOREFIT_MAIN_TRAINER_PASSWORD || process.env.SCOREFIT_TRAINER_PASSWORD || defaultPassword,
    },
  },

  'max-plan': {
    id: 'max-plan',
    name: 'max branch',
    admin: {
      email: adminEmail,
      password: adminPassword,
    },
    manager: {
      email: process.env.SCOREFIT_MAX_MANAGER_EMAIL || 'somenath.chakraborty+mm@appspade.com',
      password: process.env.SCOREFIT_MAX_MANAGER_PASSWORD || 'Som@87654321',
    },
    receptionist: {
      email: process.env.SCOREFIT_MAX_RECEPTIONIST_EMAIL || 'somenath.chakraborty+r@appspade.com',
      password: process.env.SCOREFIT_MAX_RECEPTIONIST_PASSWORD || 'Som@87654321',
    },
    trainer: {
      email: process.env.SCOREFIT_MAX_TRAINER_EMAIL || 'somenath.chakraborty+mt@appspade.com',
      password: process.env.SCOREFIT_MAX_TRAINER_PASSWORD || 'Som@87654321',
    },
  },

  'basic-plan': {
    id: 'basic-plan',
    name: 'basic branch',
    admin: {
      email: adminEmail,
      password: adminPassword,
    },
    manager: {
      email: process.env.SCOREFIT_BASIC_MANAGER_EMAIL || 'somenath.chakraborty+bm@appspade.com',
      password: process.env.SCOREFIT_BASIC_MANAGER_PASSWORD || 'Som@87654321',
    },
    receptionist: {
      email: process.env.SCOREFIT_BASIC_RECEPTIONIST_EMAIL || 'somenath.chakraborty+bt@appspade.com',
      password: process.env.SCOREFIT_BASIC_RECEPTIONIST_PASSWORD || 'Som@87654321',
    },
    trainer: {
      email: process.env.SCOREFIT_BASIC_TRAINER_EMAIL || 'somenath.chakraborty+btt@appspade.com',
      password: process.env.SCOREFIT_BASIC_TRAINER_PASSWORD || 'Som@87654321',
    },
  },
};

// Backwards-compatible roles export for existing tests
const roles = {
  admin: {
    email: adminEmail,
    password: adminPassword,
  },
  manager: branches['main'].manager,
  trainer: branches['main'].trainer,
  receptionist: branches['main'].receptionist,
  member: {
    email: process.env.SCOREFIT_MEMBER_EMAIL || '',
    password: process.env.SCOREFIT_MEMBER_PASSWORD || '',
  },
};

/**
 * Helper to get credentials for any branch and role.
 * @param {'main' | 'max-plan' | 'basic-plan'} branchId
 * @param {'admin' | 'manager' | 'receptionist' | 'trainer'} role
 */
function getCredentials(branchId = 'main', role = 'admin') {
  if (role === 'admin') {
    return { email: adminEmail, password: adminPassword };
  }
  const branch = branches[branchId] || branches['main'];
  return branch[role] || roles[role];
}

module.exports = {
  email: adminEmail,
  password: defaultPassword,
  admin: { email: adminEmail, password: adminPassword },
  branches,
  roles,
  getCredentials,
};
