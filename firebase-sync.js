/* ==========================================================================
   FIREBASE AUTH & CLOUD SYNC — Project: lifehub-707d3
   Matches Firestore Rule: match /users/{userId}
   ========================================================================== */
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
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

const firebaseConfig = {
  apiKey: 'AIzaSyCeytQpmpWd6ZusBRWeLFDoToCJBnIptHQ',
  authDomain: 'lifehub-707d3.firebaseapp.com',
  projectId: 'lifehub-707d3',
  storageBucket: 'lifehub-707d3.firebasestorage.app',
  messagingSenderId: '903096356180',
  appId: '1:903096356180:web:9d68137537ff2dd52eccc1',
  measurementId: 'G-Q9J6R7YCE8'
};

const DEMO_FLAG_KEY = 'myhub_demo_mode';

const SECTION_TO_STORAGE = {
  tasks: 'myhub_tasks_v1',
  money: 'myhub_money_v1',
  investEarnings: 'myhub_invest_earnings_v1',
  assets: 'myhub_assets_v1',
  collections: 'myhub_collections_v1',
  portfolio: 'myhub_portfolio_v1'
};

// Never automatically upload unverified legacy browser data to a new account.
const OWNER_KEY = 'myhub_cache_owner_v2';
function isolateCache(owner) {
  if (localStorage.getItem(OWNER_KEY) === owner) return;
  for (const key of Object.values(SECTION_TO_STORAGE)) localStorage.removeItem(key);
  localStorage.setItem(OWNER_KEY, owner);
}
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence).catch(() => {});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled yet. Enable Google under Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google Sign-In window was closed before finishing.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google. Check your connection and try again.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Try again or click Create account.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'This email is already registered. Click Sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  return err?.message || 'Sign-in failed. Please try again.';
}

export async function checkRedirectSignIn() {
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
  localStorage.removeItem(DEMO_FLAG_KEY);
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result?.user) {
      await pullCloudToLocal(result.user.uid);
      return result.user;
    }
  } catch (err) {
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
  localStorage.removeItem(DEMO_FLAG_KEY);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  if (cred?.user) {
    await pullCloudToLocal(cred.user.uid);
  }
  return cred.user;
}

export async function createAccountWithEmail(email, password) {
  localStorage.removeItem(DEMO_FLAG_KEY);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (cred?.user) {
    await pullCloudToLocal(cred.user.uid);
  }
  return cred.user;
}

export function launchDemoMode() {
  if (auth.currentUser) throw new Error('Sign out before entering demo mode.');
  isolateCache('demo');
  localStorage.setItem(DEMO_FLAG_KEY, '1');
}

export function isDemoMode() {
  return localStorage.getItem(DEMO_FLAG_KEY) === '1';
}

export async function signOutUser() {
  localStorage.removeItem(DEMO_FLAG_KEY);
  try {
    await signOut(auth);
  } catch (err) { throw err; }
  isolateCache('signed-out');
}

export function onAuthUpdate(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      await pullCloudToLocal(user.uid);
    }
    if (!user && !isDemoMode()) isolateCache('signed-out');
    callback(user);
  });
}

// Writes directly to /users/{uid} to match: match /users/{userId}
export async function saveSection(sectionName, data) {
  if (!Object.hasOwn(SECTION_TO_STORAGE, sectionName)) throw new Error('Unknown section');
  const owner = auth.currentUser?.uid || (isDemoMode() ? 'demo' : null);
  if (!owner || localStorage.getItem(OWNER_KEY) !== owner) throw new Error('Account cache not ready');
  const storageKey = SECTION_TO_STORAGE[sectionName];
  if (storageKey) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (_) {}
  }

  const uid = auth.currentUser?.uid;
  if (!uid) return;

  const userDocRef = doc(db, 'users', uid);

  try {
    await setDoc(
      userDocRef,
      {
        [sectionName]: data,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    // If large embedded asset photos exceed Firestore's 1MB doc limit, sync metadata safely
    if (sectionName === 'assets' && Array.isArray(data?.assets)) {
      try {
        const lightweightAssets = {
          assets: data.assets.map((a) => ({
            ...a,
            photos: Array.isArray(a.photos)
              ? a.photos.filter((p) => typeof p === 'string' && p.startsWith('http'))
              : []
          }))
        };
        await setDoc(
          userDocRef,
          {
            assets: lightweightAssets,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      } catch (_) {}
    } else {
      console.warn(`Firestore sync skipped for ${sectionName}:`, err?.message);
    }
  }
}

export async function syncState(partialObj) {
  if (!partialObj || typeof partialObj !== 'object') return;
  for (const [key, val] of Object.entries(partialObj)) {
    await saveSection(key, val);
  }
}

export async function pullCloudToLocal(uid) {
  if (!uid || auth.currentUser?.uid !== uid) return;
  isolateCache(uid);
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    if (auth.currentUser?.uid !== uid || localStorage.getItem(OWNER_KEY) !== uid) return;
    if (!snap.exists()) return;
    const cloudData = snap.data() || {};
    for (const [section, storageKey] of Object.entries(SECTION_TO_STORAGE)) {
      if (cloudData[section] !== undefined) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(cloudData[section]));
        } catch (_) {}
      }
    }
  } catch (err) {
    console.warn('Firestore pull notice:', err?.message);
  }
}

export async function pushLocalToCloud(uid) {
  if (!uid || auth.currentUser?.uid !== uid || localStorage.getItem(OWNER_KEY) !== uid) return;
  const payload = { updatedAt: serverTimestamp() };
  let hasData = false;

  for (const [section, storageKey] of Object.entries(SECTION_TO_STORAGE)) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      payload[section] = JSON.parse(raw);
      hasData = true;
    } catch (_) {}
  }

  if (!hasData) return;

  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(userDocRef, payload, { merge: true });
  } catch (err) {
    console.warn('Firestore push notice:', err?.message);
  }
}
