// @ts-check
const fs = require('fs');
const path = require('path');
const credentials = require('./credentials');

const AUTH_DIR = path.resolve(__dirname, '../../playwright/.auth');

/**
 * Script injected into page contexts to populate Firebase IndexedDB before any application scripts run.
 * @param {Array<any>} items
 */
function injectIndexedDB(items) {
  if (!items || items.length === 0) return;
  const req = indexedDB.open('firebaseLocalStorageDb', 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('firebaseLocalStorage')) {
      db.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' });
    }
  };
  req.onsuccess = () => {
    const db = req.result;
    const tx = db.transaction('firebaseLocalStorage', 'readwrite');
    const store = tx.objectStore('firebaseLocalStorage');
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => db.close();
  };
}

/**
 * Reads Firebase Auth records from the authenticated page.
 * @param {import('@playwright/test').Page} page
 */
async function extractFirebaseAuth(page) {
  return await page.evaluate(async () => {
    return new Promise((resolve) => {
      const req = indexedDB.open('firebaseLocalStorageDb');
      req.onerror = () => resolve([]);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('firebaseLocalStorage')) {
          db.close();
          return resolve([]);
        }
        const tx = db.transaction('firebaseLocalStorage', 'readonly');
        const store = tx.objectStore('firebaseLocalStorage');
        const getAllReq = store.getAll();
        getAllReq.onsuccess = () => {
          db.close();
          resolve(getAllReq.result || []);
        };
        getAllReq.onerror = () => {
          db.close();
          resolve([]);
        };
      };
    });
  });
}

/**
 * Resolves auth cache file path for a given role and branch.
 * @param {string} role
 * @param {string} branchId
 */
function resolveRoleFilePath(role, branchId = 'main') {
  if (role === 'admin') {
    return path.join(AUTH_DIR, 'admin.json');
  }
  const branchPrefixed = path.join(AUTH_DIR, `${branchId}-${role}.json`);
  if (branchId === 'main' && !fs.existsSync(branchPrefixed)) {
    const legacyMain = path.join(AUTH_DIR, `${role}.json`);
    if (fs.existsSync(legacyMain)) {
      return legacyMain;
    }
  }
  return branchPrefixed;
}

/**
 * Resolves credentials for a given role and branch.
 * @param {string} role
 * @param {string} branchId
 */
function resolveCredentials(role, branchId = 'main') {
  return credentials.getCredentials(branchId, role);
}

/**
 * Reads cached auth data from disk if available and non-empty.
 * @param {string} role
 * @param {string} branchId
 */
function readCachedAuthState(role, branchId = 'main') {
  const roleFile = resolveRoleFilePath(role, branchId);
  if (!fs.existsSync(roleFile)) return null;

  try {
    const stats = fs.statSync(roleFile);
    const raw = JSON.parse(fs.readFileSync(roleFile, 'utf8'));
    const items = raw.items || raw.indexedDB || [];
    const storageState = raw.storageState || (raw.origins ? raw : { cookies: [], origins: [] });

    if (items.length > 0 || (storageState.origins && storageState.origins.length > 0)) {
      return {
        role,
        branchId,
        email: raw.email || resolveCredentials(role, branchId)?.email,
        items,
        storageState,
        savedAt: raw.savedAt || stats.mtime.toISOString(),
      };
    }
  } catch {
    // Ignore corrupted cache so caller re-authenticates cleanly
  }
  return null;
}

/**
 * Performs UI sign-in on the provided page, extracts Firebase IndexedDB + storageState, and persists to disk.
 * Running directly on the test's own page keeps UI Mode graphical snapshots visible even on cold starts.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').BrowserContext} context
 * @param {string} role
 * @param {string} branchId
 * @param {string} baseURL
 */
async function loginAndSaveAuthState(page, context, role, branchId, baseURL) {
  if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }

  const roleCreds = resolveCredentials(role, branchId);
  if (!roleCreds?.email || !roleCreds?.password) {
    throw new Error(`Missing login for [${branchId}] ${role}. Copy .env.example to .env and fill in the values.`);
  }
  const roleFile = resolveRoleFilePath(role, branchId);
  const signInUrl = baseURL ? `${baseURL.replace(/\/+$/, '')}/signin` : '/signin';

  await page.goto(signInUrl);
  await page.locator('input[type="email"], input[name="email"]').first().fill(roleCreds.email);
  await page.locator('input[type="password"]').first().fill(roleCreds.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.href.includes('signin'), { timeout: 25000 });
  await page.waitForTimeout(2000);

  // Dismiss any post-login trial/promo banner ("Later" / "Got it") if present
  const laterBtn = page.getByRole('button', { name: /^(later|got it)$/i })
    .or(page.locator('button, [role="button"]').filter({ hasText: /later|got it/i }))
    .first();
  if (await laterBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await laterBtn.click().catch(() => {});
    await page.waitForTimeout(1000);
  }

  const items = await extractFirebaseAuth(page);
  const storageState = await context.storageState();

  if ((!storageState.indexedDB || storageState.indexedDB.length === 0) && items.length > 0) {
    storageState.indexedDB = items;
  }

  fs.writeFileSync(roleFile, JSON.stringify(storageState, null, 2), 'utf8');

  const branchPrefixedFile = path.join(AUTH_DIR, `${branchId}-${role}.json`);
  if (role !== 'admin' && roleFile !== branchPrefixedFile) {
    fs.writeFileSync(branchPrefixedFile, JSON.stringify(storageState, null, 2), 'utf8');
  }

  if (branchId === 'main' && role !== 'admin') {
    const baseRoleFile = path.join(AUTH_DIR, `${role}.json`);
    if (roleFile !== baseRoleFile) {
      fs.writeFileSync(baseRoleFile, JSON.stringify(storageState, null, 2), 'utf8');
    }
  }

  return {
    role,
    branchId,
    email: roleCreds.email,
    items,
    storageState,
    savedAt: new Date().toISOString(),
  };
}

/**
 * Authenticates the active test `{ page, context }` directly: uses cached auth if present,
 * otherwise signs in visibly on `page` so UI Mode always renders every interaction.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').BrowserContext} context
 * @param {'admin' | 'manager' | 'trainer' | 'receptionist'} role
 * @param {string} [branchId='main']
 * @param {string} [baseURL]
 */
async function authenticateSession(page, context, role, branchId = 'main', baseURL) {
  const cached = readCachedAuthState(role, branchId);
  if (cached) {
    await applyAuthState(context, cached);
    return cached;
  }
  return await loginAndSaveAuthState(page, context, role, branchId, baseURL);
}

/**
 * Gets cached Firebase auth data for a given role and branch, or performs login once and caches it to disk.
 * Used by standalone setup scripts (auth.setup.js).
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {'admin' | 'manager' | 'trainer' | 'receptionist'} role
 * @param {string} [branchIdOrBaseURL='main']
 * @param {string} [maybeBaseURL]
 */
async function getOrSaveAuthState(browser, role, branchIdOrBaseURL = 'main', maybeBaseURL) {
  let branchId = 'main';
  let baseURL = 'https://scorefit-dev.web.app';

  if (typeof branchIdOrBaseURL === 'string' && (branchIdOrBaseURL.startsWith('http://') || branchIdOrBaseURL.startsWith('https://'))) {
    baseURL = branchIdOrBaseURL;
    branchId = 'main';
  } else if (branchIdOrBaseURL) {
    branchId = branchIdOrBaseURL;
    if (maybeBaseURL) baseURL = maybeBaseURL;
  }

  if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }

  const cached = readCachedAuthState(role, branchId);
  if (cached) {
    return cached;
  }

  const roleCreds = resolveCredentials(role, branchId);
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    const authData = await loginAndSaveAuthState(page, context, role, branchId, baseURL);
    await context.close();
    return authData;
  } catch (err) {
    await context.close();
    throw new Error(
      `Failed to authenticate for [${branchId}] ${role} (${roleCreds.email}): ${err.message}. ` +
      `Please verify the credentials in .env`
    );
  }
}

/**
 * Applies saved auth state to a browser context so it navigates pre-authenticated.
 * @param {import('@playwright/test').BrowserContext} context
 * @param {any} authData
 */
async function applyAuthState(context, authData) {
  const items = (authData && authData.items && authData.items.length > 0)
    ? authData.items
    : (authData && authData.indexedDB) || [];

  if (items.length > 0) {
    await context.addInitScript(injectIndexedDB, items);
  }

  if (authData?.storageState?.cookies?.length > 0) {
    try {
      await context.addCookies(authData.storageState.cookies);
    } catch {}
  }

  if (authData?.storageState?.origins?.length > 0) {
    await context.addInitScript((origins) => {
      for (const origin of origins) {
        if (origin.localStorage) {
          for (const item of origin.localStorage) {
            try {
              window.localStorage.setItem(item.name, item.value);
            } catch {}
          }
        }
      }
    }, authData.storageState.origins);
  }
}

/**
 * Signs in again if the cached session has expired, i.e. the app sent the page to /signin.
 * Call it after opening a page. Returns true if a new sign-in was needed.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').BrowserContext} context
 * @param {string} role
 * @param {string} branchId
 * @param {string} [baseURL]
 */
async function renewSessionIfExpired(page, context, role, branchId, baseURL) {
  const expired = await page.waitForURL(/\/signin/, { timeout: 2500 }).then(() => true).catch(() => false);
  if (!expired) return false;
  const renewed = await loginAndSaveAuthState(page, context, role, branchId, baseURL || '');
  // Later page loads must use the new session, not the expired one applied at the start.
  await applyAuthState(context, renewed);
  return true;
}

module.exports = {
  authenticateSession,
  renewSessionIfExpired,
  getOrSaveAuthState,
  applyAuthState,
  injectIndexedDB,
};
