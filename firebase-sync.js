/* ==========================================================================
   FIREBASE AUTH & CLOUD SYNC — Project: lifehub-707d3
   Supports Google Popup + Automatic Redirect Fallback, Email Auth & Demo Mode
   ========================================================================== */
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

// Replace apiKey & appId with your values from Firebase Console -> lifehub-707d3 -> Project Settings
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'PASTE_YOUR_WEB_API_KEY',
  authDomain: 'lifehub-707d3.firebaseapp.com',
  projectId: 'lifehub-707d3',
  storageBucket: 'lifehub-707d3.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: 'PASTE_YOUR_APP_ID'
};

const CONFIG_STORAGE_KEY = 'myhub_firebase_web_config_v1';
const DEMO_FLAG_KEY = 'myhub_demo_mode';

function resolveFirebaseConfig() {
  try {
    const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.apiKey && !String(parsed.apiKey).startsWith('PASTE_')) {
        return { ...DEFAULT_FIREBASE_CONFIG, ...parsed };
      }
    }
  } catch (_) {}
  return DEFAULT_FIREBASE_CONFIG;
}

export function isFirebaseConfigured() {
  const cfg = resolveFirebaseConfig();
  return Boolean(cfg.apiKey && !String(cfg.apiKey).startsWith('PASTE_') && cfg.apiKey.length > 15);
}

export function saveCustomFirebaseConfig(rawInput) {
  let obj = null;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    try {
      obj = JSON.parse(trimmed);
    } catch (_) {
      // Extract key/value pairs if user pasted JS object snippet from Firebase Console
      const extract = (key) => {
        const m = trimmed.match(new RegExp(`${key}\\s*:\\s*["'\`]([^"'\`]+)["'\`]`));
        return m ? m[1] : '';
      };
      obj = {
        apiKey: extract('apiKey'),
        authDomain: extract('authDomain') || 'lifehub-707d3.firebaseapp.com',
        projectId: extract('projectId') || 'lifehub-707d3',
        storageBucket: extract('storageBucket') || 'lifehub-707d3.firebasestorage.app',
        messagingSenderId: extract('messagingSenderId'),
        appId: extract('appId')
      };
    }
  } else if (rawInput && typeof rawInput === 'object') {
    obj = rawInput;
  }

  if (!obj || !obj.apiKey) {
    throw new Error('Could not find a valid apiKey in the pasted Firebase config.');
  }

  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(obj));
  window.location.reload();
}

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured()) {
  try {
    const cfg = resolveFirebaseConfig();
    app = getApps().length ? getApps()[0] : initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.error('Firebase initialization error:', err);
  }
}

export function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.';
  }
  if (code === 'auth/api-key-not-valid' || code === 'auth/invalid-api-key') {
    return 'Invalid Firebase Web API Key. Click "Configure Firebase Key" below to paste your lifehub-707d3 web config.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google Sign-In window was closed before completing sign-in.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google. Check your internet connection and retry.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Check your credentials or click Create account.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists with this email. Click Sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

// Check if returning from signInWithRedirect
export async function checkRedirectSignIn() {
  if (!auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      localStorage.removeItem(DEMO_FLAG_KEY);
      await pullCloudToLocal(result.user.uid);
      return result.user;
    }
  } catch (err) {
    console.warn('Redirect sign-in notice:', err);
    throw err;
  }
  return null;
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) {
    const err = new Error('Firebase Web API Key is not configured yet.');
    err.code = 'auth/invalid-api-key';
    throw err;
  }

  localStorage.removeItem(DEMO_FLAG_KEY);

  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result?.user) {
      await pullCloudToLocal(result.user.uid);
      return result.user;
    }
  } catch (err) {
    // Automatically fall back to full-page Google Sign-In redirect if popup is blocked
    if (
      err?.code === 'auth/popup-blocked' ||
      err?.code === 'auth/cancelled-popup-request' ||
      String(err?.message || '').toLowerCase().includes('popup')
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
  return null;
}

export async function signInWithEmail(email, password) {
  if (!auth) {
    const err = new Error('Firebase Web API Key is not configured yet.');
    err.code = 'auth/invalid-api-key';
    throw err;
  }
  localStorage.removeItem(DEMO_FLAG_KEY);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  if (cred?.user) await pullCloudToLocal(cred.user.uid);
  return cred.user;
}

export async function createAccountWithEmail(email, password) {
  if (!auth) {
    const err = new Error('Firebase Web API Key is not configured yet.');
    err.code = 'auth/invalid-api-key';
    throw err;
  }
  localStorage.removeItem(DEMO_FLAG_KEY);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (cred?.user) await pushLocalToCloud(cred.user.uid);
  return cred.user;
}

export function launchDemoMode() {
  localStorage.setItem(DEMO_FLAG_KEY, '1');
}

export function isDemoMode() {
  return localStorage.getItem(DEMO_FLAG_KEY) === '1';
}

export async function signOutUser() {
  localStorage.removeItem(DEMO_FLAG_KEY);
  if (auth) {
    try {
      await signOut(auth);
    } catch (_) {}
  }
}

export function onAuthUpdate(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => callback(user));
}

// Cloud Firestore Sync Helpers
const SECTION_TO_STORAGE = {
  tasks: 'myhub_tasks_v1',
  money: 'myhub_money_v1',
  investEarnings: 'myhub_invest_earnings_v1',
  assets: 'myhub_assets_v1',
  collections: 'myhub_collections_v1',
  portfolio: 'myhub_portfolio_v1'
};

export async function saveSection(sectionName, data) {
  const storageKey = SECTION_TO_STORAGE[sectionName];
  if (storageKey) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (_) {}
  }

  if (!auth?.currentUser || !db) return;
  try {
    const ref = doc(db, 'users', auth.currentUser.uid, 'hub', sectionName);
    await setDoc(ref, { data, updatedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn(`Cloud sync skipped for ${sectionName}:`, err?.message);
  }
}

export async function syncState(partialObj) {
  if (!partialObj || typeof partialObj !== 'object') return;
  for (const [key, val] of Object.entries(partialObj)) {
    await saveSection(key, val);
  }
}

export async function pullCloudToLocal(uid) {
  if (!db || !uid) return;
  for (const [section, storageKey] of Object.entries(SECTION_TO_STORAGE)) {
    try {
      const ref = doc(db, 'users', uid, 'hub', section);
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.data) {
        localStorage.setItem(storageKey, JSON.stringify(snap.data().data));
      }
    } catch (_) {}
  }
}

export async function pushLocalToCloud(uid) {
  if (!db || !uid) return;
  for (const [section, storageKey] of Object.entries(SECTION_TO_STORAGE)) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const ref = doc(db, 'users', uid, 'hub', section);
      await setDoc(ref, { data: JSON.parse(raw), updatedAt: serverTimestamp() }, { merge: true });
    } catch (_) {}
  }
}
