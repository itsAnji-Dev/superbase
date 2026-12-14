import {
  initializeApp,
  getApps,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDocsFromServer,
  collection,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js'

const firebaseConfig = {
  apiKey: 'AIzaSyCeytQpmpWd6ZusBRWeLFDoToCJBnIptHQ',
  authDomain: 'lifehub-707d3.firebaseapp.com',
  projectId: 'lifehub-707d3',
  storageBucket: 'lifehub-707d3.firebasestorage.app',
  messagingSenderId: '903096356180',
  appId: '1:903096356180:web:9d68137537ff2dd52eccc1',
  measurementId: 'G-Q9J6R7YCE8',
}

import { same } from './model.js'
const app = getApps()[0] || initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })
export async function login(mode, email, password) {
  if (mode === 'google') {
    try {
      await signInWithPopup(auth, provider)
    } catch (e) {
      if (e.code !== 'auth/popup-blocked') throw e
      await signInWithRedirect(auth, provider)
    }
  } else
    await (
      mode === 'create'
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword
    )(auth, email, password)
}
export const logout = () => signOut(auth)
export const current = () => auth.currentUser?.uid
export async function identify() {
  await getRedirectResult(auth).catch(() => null)
  await auth.authStateReady()
  const uid = current()
  onAuthStateChanged(auth, (user) => {
    if (user?.uid !== uid) {
      document.body.replaceChildren()
      location.replace('./index.html')
    }
  })
  return uid
}
import { rowStore } from './rows.js'
const store = rowStore(
  { doc, collection, getDocsFromServer, getDocFromServer, runTransaction },
  db,
  current,
)
const root = (uid) => doc(db, 'users', uid)
const journal = (uid) => collection(root(uid), 'records')
export async function load(uid, sectionsOnly) {
  const data = await store.read(uid, root(uid), sectionsOnly)
  delete data.records
  if (!sectionsOnly) {
    try {
      const list = await getDocsFromServer(journal(uid))
      data.records = list.docs.map((d) => ({ ...d.data(), id: d.id }))
    } catch {
      data.records = null
    }
  }
  return data
}
export async function change(uid, key, before, after, id) {
  if (!id && (await store.write(uid, key, before, after))) return
  const ref = id ? doc(journal(uid), id) : root(uid)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const remote = id ? snap.data() : snap.data()?.[key]
    if (current() !== uid || !same(remote, before)) throw Error('Conflict')
    if (id) {
      if (after) tx.set(ref, after)
      else tx.delete(ref)
    } else
      tx.set(
        ref,
        { [key]: after, updatedAt: serverTimestamp() },
        { mergeFields: [key, 'updatedAt'] },
      )
  })
}

// Recover only missing documents. Never replace existing content.
export async function recover(uid, sections, rows) {
  const user = root(uid)
  await runTransaction(db, async (tx) => {
    const refs = rows.map((r) => doc(journal(uid), r.id))
    const [snap, ...existing] = await Promise.all(
      [user, ...refs].map((ref) => tx.get(ref)),
    )
    if (
      current() !== uid ||
      existing.some((s) => s.exists()) ||
      Object.keys(snap.data() || {}).some((key) => key !== 'updatedAt')
    )
      throw Error('Restore conflict')
    tx.set(user, { ...sections, updatedAt: serverTimestamp() }, { merge: true })
    rows.forEach(({ id, ...row }, i) => tx.set(refs[i], row))
  })
}
