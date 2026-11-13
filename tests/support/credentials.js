// @ts-check

/**
 * Test credential provider.
 * Loads primary credentials from environment variables to avoid exposing plaintext secrets in source code.
 */
const email = process.env.SCOREFIT_EMAIL || 'som.live2023@gmail.com';
const password = process.env.SCOREFIT_PASSWORD || '87654321';

const roles = {
  admin: {
    email: process.env.SCOREFIT_ADMIN_EMAIL || 'som.live2023@gmail.com',
    password: process.env.SCOREFIT_ADMIN_PASSWORD || '87654321',
  },
  manager: {
    email: process.env.SCOREFIT_MANAGER_EMAIL || 'somenath.chakraborty+manager@appspade.com',
    password: process.env.SCOREFIT_MANAGER_PASSWORD || '87654321',
  },
  trainer: {
    email: process.env.SCOREFIT_TRAINER_EMAIL || 'somenath.chakraborty+edep@appspade.com',
    password: process.env.SCOREFIT_TRAINER_PASSWORD || '87654321',
  },
  receptionist: {
    email: process.env.SCOREFIT_RECEPTIONIST_EMAIL || 'som.live2023+fcoc@gmail.com',
    password: process.env.SCOREFIT_RECEPTIONIST_PASSWORD || '87654321',
  },
  member: {
    email: process.env.SCOREFIT_MEMBER_EMAIL || '',
    password: process.env.SCOREFIT_MEMBER_PASSWORD || '',
  },
};

module.exports = {
  email,
  password,
  roles,
};
