import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import * as lite from 'firebase/firestore/lite'
import { rowStore } from '../../rows.js'

export async function verifyLite() {
  const apps = []
  function connection(uid) {
    const app = initializeApp({ projectId: 'demo-lifehub' }, uid)
    apps.push(app)
    const db = lite.getFirestore(app)
    lite.connectFirestoreEmulator(db, '127.0.0.1', 8187, {
      mockUserToken: { sub: uid },
    })
    return db
  }
  try {
    const uid = 'lite-test'
    const db = connection(uid)
    const store = rowStore(
      {
        ...lite,
        getDocFromServer: lite.getDoc,
        getDocsFromServer: lite.getDocs,
      },
      db,
      () => uid,
    )
    const root = lite.doc(db, 'users', uid)
    assert.deepEqual(await store.read(uid, root), {})
    const tasks = {
      tasks: [{ id: 'test', title: 'Test', priority: 'Normal', done: false }],
    }
    await store.recover(uid, { tasks }, [
      {
        id: 'test',
        kind: 'Goal',
        title: 'Test',
        date: '2026-01-01',
        value: 25,
      },
    ])
    assert.deepEqual((await store.read(uid, root)).tasks, tasks)
    const list = await lite.getDocs(lite.collection(root, 'records'))
    assert.equal(list.docs[0].data().value, 25)
    await assert.rejects(
      lite.getDoc(lite.doc(connection('lite-other'), 'users', uid)),
      (e) => e.code === 'permission-denied',
    )
    console.log('Firestore Lite sign-in data path passed')
  } finally {
    await Promise.all(apps.map((app) => deleteApp(app)))
  }
}
