import {
  initializeApp,
  getApps,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'
import {
  getFirestore,
  doc,
  getDoc as getDocFromServer,
  getDocs as getDocsFromServer,
  collection,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore-lite.js'

const firebaseConfig = {
  apiKey: 'AIzaSyCeytQpmpWd6ZusBRWeLFDoToCJBnIptHQ',
  authDomain: 'lifehub-707d3.firebaseapp.com',
  projectId: 'lifehub-707d3',
  storageBucket: 'lifehub-707d3.firebasestorage.app',
  messagingSenderId: '903096356180',
  appId: '1:903096356180:web:9d68137537ff2dd52eccc1',
  measurementId: 'G-Q9J6R7YCE8',
}

import { same, taskSection } from './model.js'
const app = getApps()[0] || initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })
export async function login(mode, email, password) {
  if (mode === 'google') {
    await signInWithPopup(auth, provider)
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
  {
    doc,
    collection,
    getDocsFromServer,
    getDocFromServer,
    runTransaction,
    serverTimestamp,
  },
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
    if (
      current() !== uid ||
      !same(!id && key === 'tasks' ? taskSection(remote) : remote, before)
    )
      throw Error('Conflict')
    if (id) {
      if (after) tx.set(ref, after)
      else tx.delete(ref)
    } else {
      const patch = { [key]: after, updatedAt: serverTimestamp() }
      // Full-root validation requires a list wrapper on legacy accounts.
      // Preserve the transaction's current list when another section is saved.
      const tasks = snap.data()?.tasks
      if (
        key !== 'tasks' &&
        tasks !== undefined &&
        !Array.isArray(tasks?.tasks)
      ) {
        const wrapped = taskSection(tasks)
        if (!Array.isArray(wrapped?.tasks)) throw Error('Unsupported tasks')
        patch.tasks = wrapped
      }
      tx.set(ref, patch, { mergeFields: Object.keys(patch) })
    }
  })
}

export const recover = store.recover

export function arenaIdentity(){return auth.currentUser?.getIdToken()}
