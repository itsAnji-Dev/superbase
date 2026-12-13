import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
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
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCeytQpmpWd6ZusBRWeLFDoToCJBnIptHQ",
  authDomain: "lifehub-707d3.firebaseapp.com",
  projectId: "lifehub-707d3",
  storageBucket: "lifehub-707d3.firebasestorage.app",
  messagingSenderId: "903096356180",
  appId: "1:903096356180:web:9d68137537ff2dd52eccc1",
  measurementId: "G-Q9J6R7YCE8"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const PAGES = [
  ['home',   'Overview',    './index.html'],
  ['tasks',  'Tasks',       './tasks.html'],
  ['money',  'Money',       './money.html'],
  ['invest', 'Investments', './invest.html'],
  ['coll',   'Collections', './collections.html'],
  ['me',     'Portfolio',   './portfolio.html']
];

export const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export const uid = () => Math.random().toString(36).slice(2, 9);

export const blankState = () => ({
  tasks: [],
  tx: [],
  hold: [],
  items: [],
  profile: { name: '', bio: '' },
  hide: false
});

export let currentUser = null;
export let S = blankState();
export let syncStatus = 'Connecting...';

const storageKey = () => 'hub:' + (currentUser ? currentUser.uid : 'guest');

export const inr = n => S.hide
  ? '••••'
  : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export const balance = () => S.tx.reduce((a, t) => a + (t.type === 'in' ? t.amt : -t.amt), 0);
export const invested = () => S.hold.reduce((a, h) => a + h.qty * h.now, 0);
export const cost = () => S.hold.reduce((a, h) => a + h.qty * h.buy, 0);

function setSyncBadge(text) {
  syncStatus = text;
  const el = document.getElementById('sync-badge');
  if (el) el.textContent = text;
}

export async function saveState() {
  if (!currentUser) return;
  localStorage.setItem(storageKey(), JSON.stringify(S));
  if (currentUser.uid === 'demo') return;
  setSyncBadge('Saving...');
  try {
    await setDoc(doc(db, 'users', currentUser.uid), {
      tasks: S.tasks,
      tx: S.tx,
      hold: S.hold,
      items: S.items,
      profile: S.profile,
      hide: S.hide
    }, { merge: true });
    setSyncBadge('Cloud synced');
  } catch (err) {
    console.error(err);
    setSyncBadge('Sync error: ' + (err.code || 'check rules'));
  }
}

export function renderHeader(activeKey) {
  const nav = document.getElementById('nav');
  if (!nav) return;
  nav.innerHTML = `
    <div class="hud-capsule">
      ${PAGES.map(([k, label, href]) =>
        `<a href="${href}" class="hud-pill-btn ${k === activeKey ? 'active' : ''}">${label}</a>`
      ).join('')}
    </div>
    <div class="header-right">
      <div class="hud-capsule" style="padding:6px 13px;font-size:12px">
        <span class="sync-dot"></span>&nbsp;<span id="sync-badge">${esc(syncStatus)}</span>
      </div>
      <div class="hud-capsule">
        <button type="button" class="hud-pill-btn" id="btn-toggle-hide">${S.hide ? 'Show ₹' : 'Hide ₹'}</button>
        <button type="button" class="hud-pill-btn" id="btn-logout">Exit ↗</button>
      </div>
    </div>`;

  document.getElementById('btn-toggle-hide')?.addEventListener('click', async () => {
    S.hide = !S.hide;
    await saveState();
    window.dispatchEvent(new CustomEvent('hub:state-updated'));
  });

  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    await logoutUser();
  });
}

export async function logoutUser() {
  localStorage.removeItem('hub:demo');
  sessionStorage.removeItem('hub:revealed');
  if (currentUser && currentUser.uid !== 'demo') {
    await signOut(auth);
  }
  currentUser = null;
  window.location.href = './index.html';
}

export function startDemoSession() {
  localStorage.setItem('hub:demo', '1');
  sessionStorage.removeItem('hub:revealed');
  window.location.reload();
}

export async function signInGoogle(onMsg) {
  onMsg('Opening Google sign-in...');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/cancelled-popup-request') {
      onMsg('Redirecting to Google sign-in...');
      try {
        await signInWithRedirect(auth, provider);
      } catch (re) {
        onMsg('Google Sign-In failed (' + (re.code || 'error') + '): ' + re.message);
      }
    } else {
      onMsg('Google Sign-In failed (' + (e.code || 'error') + '): ' + e.message);
    }
  }
}

export async function signInEmail(email, pass, onMsg) {
  if (!email || !pass) return onMsg('Enter your email and password.');
  onMsg('Signing in...');
  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    onMsg('Sign-in failed (' + (e.code || 'error') + '): ' + e.message);
  }
}

export async function signUpEmail(email, pass, onMsg) {
  if (!email || !pass) return onMsg('Enter an email and password (at least 6 characters).');
  onMsg('Creating account...');
  try {
    await createUserWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    onMsg('Sign-up failed (' + (e.code || 'error') + '): ' + e.message);
  }
}

getRedirectResult(auth).catch(() => {});

/**
 * Bootstraps auth & live Firestore sync on any page.
 * @param {object} opts
 * @param {string} opts.activePage - 'home' | 'tasks' | 'money' | 'invest' | 'coll' | 'me'
 * @param {boolean} opts.requireAuth - Redirects to ./index.html if unauthenticated
 * @param {function} opts.onReady - Called when user & initial state are ready
 * @param {function} opts.onUpdate - Called whenever state updates (cloud or local)
 * @param {function} opts.onSignedOut - Called on index.html when signed out
 */
export function initHubSync({ activePage, requireAuth = false, onReady, onUpdate, onSignedOut }) {
  renderHeader(activePage);

  window.addEventListener('hub:state-updated', () => {
    renderHeader(activePage);
    if (onUpdate) onUpdate(S, currentUser);
  });

  if (localStorage.getItem('hub:demo') === '1') {
    currentUser = { uid: 'demo', email: 'demo', displayName: 'MY HUB' };
    S = Object.assign(blankState(), JSON.parse(localStorage.getItem(storageKey()) || '{}'));
    syncStatus = 'Demo (Local)';
    renderHeader(activePage);
    if (onReady) onReady(S, currentUser);
    return;
  }

  let unsubSnap = null;
  let initialized = false;

  onAuthStateChanged(auth, (u) => {
    if (!u) {
      if (unsubSnap) { unsubSnap(); unsubSnap = null; }
      currentUser = null;
      if (requireAuth) {
        window.location.href = './index.html';
      } else if (onSignedOut) {
        onSignedOut();
      }
      return;
    }

    currentUser = u;
    S = Object.assign(blankState(), JSON.parse(localStorage.getItem(storageKey()) || '{}'));
    syncStatus = 'Connecting...';
    renderHeader(activePage);

    if (!initialized) {
      initialized = true;
      if (onReady) onReady(S, currentUser);
    }

    if (unsubSnap) unsubSnap();
    unsubSnap = onSnapshot(doc(db, 'users', u.uid), (snap) => {
      if (snap.exists()) {
        S = Object.assign(blankState(), snap.data());
        localStorage.setItem(storageKey(), JSON.stringify(S));
        setSyncBadge('Cloud synced');
        renderHeader(activePage);
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && onUpdate) {
          onUpdate(S, currentUser);
        }
      } else {
        saveState();
      }
    }, (err) => {
      console.error(err);
      setSyncBadge('Offline / ' + (err.code || 'rule error'));
    });
  });
}
