import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing'
import {
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs,
  deleteDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
const env = await initializeTestEnvironment({
  projectId: 'demo-lifehub',
  firestore: {
    host: '127.0.0.1',
    port: 8187,
    rules: readFileSync('firestore.rules', 'utf8'),
  },
})
try {
  const a = env.authenticatedContext('alpha').firestore()
  const b = env.authenticatedContext('beta').firestore()
  const anon = env.unauthenticatedContext().firestore()
  const path = 'users/alpha'
  const record = path + '/records/item'
  const goal = { kind: 'Goal', title: 'Reading', value: 20, date: '2026-11-01' }
  const state = { tasks: { tasks: [] }, updatedAt: serverTimestamp() }
  await assertSucceeds(setDoc(doc(a, path), state))
  await assertSucceeds(updateDoc(doc(a, path), state))
  await assertSucceeds(getDoc(doc(a, path)))
  await assertFails(getDocs(collection(a, 'users')))
  await assertFails(
    updateDoc(doc(a, path), {
      unexpected: 'field',
      updatedAt: serverTimestamp(),
    }),
  )
  await assertSucceeds(setDoc(doc(a, record), goal))
  await assertSucceeds(getDocs(collection(a, path + '/records')))
  await assertFails(updateDoc(doc(a, record), { value: 101 }))
  await assertFails(updateDoc(doc(a, record), { extra: true }))
  const { types, minuteKinds } = await import('../../modules.js')
  for (const kind of Object.keys(types)) {
    const value = types[kind][2] ? 1 : 0
    await assertSucceeds(
      setDoc(doc(a, record), {
        ...goal,
        kind,
        title: kind === 'Budget' ? 'Food' : 'Test',
        value,
      }),
    )
    await assertFails(updateDoc(doc(a, record), { value: -1 }))
    if (minuteKinds.includes(kind))
      await assertFails(updateDoc(doc(a, record), { value: 1441 }))
  }
  await assertFails(setDoc(doc(a, record), { ...goal, title: '   ' }))
  await assertFails(
    setDoc(doc(a, record), { ...goal, kind: 'Application', value: 5 }),
  )
  await assertFails(
    setDoc(doc(a, record), { ...goal, kind: 'Budget', title: 'Unlisted' }),
  )
  for (const db of [b, anon]) {
    for (const target of [record, path]) {
      await assertFails(getDoc(doc(db, target)))
      await assertFails(setDoc(doc(db, target), target === path ? state : goal))
      await assertFails(deleteDoc(doc(db, target)))
    }
    await assertFails(getDocs(collection(db, path + '/records')))
  }
  await assertSucceeds(deleteDoc(doc(a, record)))
  await assertFails(deleteDoc(doc(a, path)))
  console.log('Firestore rule checks passed')
  await (await import('./arena.mjs')).verifyArena()
  await (await import('./migration.mjs')).verifyMigration(env)
  await (await import('./lite.mjs')).verifyLite()
} finally {
  await env.cleanup()
}
