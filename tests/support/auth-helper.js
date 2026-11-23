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
 * Gets cached Firebase auth data for a given role, or performs login once and caches it to disk.
 * @param {import('@playwright/test').Browser} browser
 * @param {'admin' | 'manager' | 'trainer' | 'receptionist'} role
 * @param {string} [baseURL]
 */
async function getOrSaveAuthState(browser, role, baseURL = 'https://scorefit-dev.web.app') {
  if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }

  const roleFile = path.join(AUTH_DIR, `${role}.json`);

  // Check if cache file exists
  if (fs.existsSync(roleFile)) {
    try {
      const stats = fs.statSync(roleFile);
      const raw = JSON.parse(fs.readFileSync(roleFile, 'utf8'));
      const items = raw.items || raw.indexedDB || [];
      const storageState = raw.storageState || (raw.origins ? raw : { cookies: [], origins: [] });

      if (items.length > 0 || (storageState.origins && storageState.origins.length > 0)) {
        return {
          role,
          email: raw.email || (credentials.roles[role] && credentials.roles[role].email),
          items,
          storageState,
          savedAt: raw.savedAt || stats.mtime.toISOString(),
        };
      }
    } catch {
      // If corrupted, re-authenticate below
    }
  }

  // Perform single login to capture state
  const roleCreds = credentials.roles[role] || {
    email: credentials.email,
    password: credentials.password,
  };

  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${baseURL}/signin`);
  await page.locator('input[type="email"], input[name="email"]').first().fill(roleCreds.email);
  await page.locator('input[type="password"]').first().fill(roleCreds.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.href.includes('signin'), { timeout: 25000 });
  await page.waitForTimeout(2000);

  const items = await extractFirebaseAuth(page);
  const storageState = await context.storageState();
  await context.close();

  // Ensure indexedDB items are preserved in storageState format
  if ((!storageState.indexedDB || storageState.indexedDB.length === 0) && items.length > 0) {
    storageState.indexedDB = items;
  }

  const authData = {
    role,
    email: roleCreds.email,
    items,
    storageState,
    savedAt: new Date().toISOString(),
  };

  fs.writeFileSync(roleFile, JSON.stringify(storageState, null, 2), 'utf8');
  return authData;
}

/**
 * Applies saved auth state to a new browser context so it opens pre-authenticated.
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
}

module.exports = {
  getOrSaveAuthState,
  applyAuthState,
  injectIndexedDB,
};
