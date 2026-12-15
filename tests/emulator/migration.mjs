import assert from 'node:assert/strict'
import { mkdtemp, unlink, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { assertFails } from '@firebase/rules-unit-testing'
import * as api from 'firebase/firestore'
import { migrate } from '../../tools/migration/migrate.mjs'
import { rowStore } from '../../rows.js'
import { createRequire } from 'node:module'
const { Firestore } = createRequire(
  new URL('../../tools/migration/package.json', import.meta.url),
)('@google-cloud/firestore')
const {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  deleteField,
  getDocs,
  collection,
} = api
export async function verifyMigration(env) {
  const project = 'demo-lifehub',
    uid = 'migrationTest'
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8187'
  const admin = new Firestore({ projectId: project })
  const directory = await mkdtemp(join(tmpdir(), 'lifehub-test-'))
  const file = join(directory, 'snapshot.json')
  const run = (mode) => migrate(admin, { project, uid, mode, file })
  try {
    const db = env.authenticatedContext(uid).firestore()
    const other = env.authenticatedContext('other').firestore()
    const root = doc(db, 'users', uid)
    const marker = doc(root, 'schema', 'v4')
    const tasks = {
      tasks: Array.from({ length: 155 }, (_, i) => ({
        id: 't' + i,
        title: 'Task ' + i,
        priority: 'High',
        done: false,
      })),
    }
    const money = {
      entries: [
        {
          id: 'm1',
          amount: 250,
          type: 'income',
          note: 'Test',
          category: 'Other',
          ts: '2026-01-05T00:00:00Z',
        },
      ],
    }
    const portfolio = {
      projects: [
        {
          id: 'p1',
          title: 'Site',
          stack: 'JS',
          url: 'https://example.org',
          desc: 'Test',
        },
      ],
    }
    const collections = {
      items: [{ id: 'c1', name: 'Book', emoji: 'B', note: '' }],
    }
    await setDoc(root, {
      tasks,
      money,
      portfolio,
      collections,
      updatedAt: serverTimestamp(),
    })
    await assertFails(
      updateDoc(root, { tasks: deleteField(), updatedAt: serverTimestamp() }),
    )
    await assertFails(setDoc(marker, { phase: 'active' }))
    await assertFails(getDoc(doc(other, marker.path)))
    await assertFails(
      updateDoc(root, { money: 'bad', updatedAt: serverTimestamp() }),
    )
    await run('backup')
    await assert.rejects(run('backup'))
    await updateDoc(root, {
      tasks: { tasks: [] },
      updatedAt: serverTimestamp(),
    })
    await assert.rejects(run('stage'), /Backup mismatch/)
    await updateDoc(root, { tasks, updatedAt: serverTimestamp() })
    await run('stage')
    const id = (await getDoc(marker)).data().run
    const first = doc(root, 'runs', id, 'tasks', 't0')
    await assertFails(getDoc(first))
    await assertFails(
      updateDoc(root, { tasks: { tasks: [] }, updatedAt: serverTimestamp() }),
    )
    await run('stage')
    assert.equal((await getDoc(marker)).data().run, id)
    const ref = admin.doc(first.path)
    const original = (await ref.get()).data()
    await ref.update({ 'row.title': 'changed' })
    await assert.rejects(run('stage'), /Staging conflict/)
    await assert.rejects(run('activate'), /Verification failed/)
    await ref.set(original)
    await run('activate')
    await assertFails(getDocs(collection(other, first.parent.path)))
    await assertFails(setDoc(doc(other, first.path), original))
    await assertFails(updateDoc(first, { 'row.done': 'bad' }))
    await assertFails(updateDoc(first, { 'row.id': 'other' }))
    await assertFails(updateDoc(first, { rank: 1 }))
    await assertFails(
      updateDoc(doc(root, 'runs', id, 'money', 'm1'), { 'row.amount': -1 }),
    )
    const client = rowStore(api, db, () => uid)
    const loaded = await client.read(uid, root)
    assert.deepEqual(loaded.tasks, tasks)
    assert.deepEqual(loaded.portfolio, portfolio)
    assert.deepEqual(loaded.collections, collections)
    await assertFails(
      updateDoc(doc(root, 'runs', id, 'portfolio', 'p1'), {
        'row.url': 'javascript:alert(1)',
      }),
    )
    await assertFails(
      updateDoc(doc(root, 'runs', id, 'collections', 'c1'), {
        'row.note': false,
      }),
    )
    await assertFails(
      updateDoc(root, {
        portfolio: { projects: [] },
        updatedAt: serverTimestamp(),
      }),
    )
    assert.deepEqual(loaded.money, money)
    const changed = structuredClone(tasks)
    changed.tasks[0].done = true
    await client.write(uid, 'tasks', tasks, changed)
    const separate = structuredClone(tasks)
    separate.tasks[1].done = true
    await client.write(uid, 'tasks', tasks, separate)
    assert.equal((await getDoc(first)).data().row.done, true)
    await assert.rejects(
      client.write(uid, 'tasks', tasks, changed),
      /Record changed/,
    )
    await assert.rejects(run('rollback'), /Verification failed/)
    assert.equal((await getDoc(marker)).data().phase, 'active')
    assert.deepEqual((await getDoc(root)).data().tasks, tasks)
    await client.write(uid, 'tasks', changed, tasks)
    await client.write(uid, 'tasks', separate, tasks)
    const more = {
      entries: [{ ...money.entries[0], id: 'm2' }, ...money.entries],
    }
    await client.write(uid, 'money', money, more)
    assert.deepEqual((await client.read(uid, root)).money, more)
    await client.write(uid, 'money', more, money)
    await run('rollback')
    await assertFails(getDoc(first))
    await assert.rejects(
      client.write(uid, 'tasks', tasks, changed),
      /Migration changed|permission/i,
    )
    assert.deepEqual((await client.read(uid, root)).tasks, tasks)
    await assert.rejects(client.recover(uid, {}, []), /Restore conflict/)
    const clean = 'recoveryTest'
    const cleanDb = env.authenticatedContext(clean).firestore()
    const recovery = rowStore(api, cleanDb, () => clean)
    const restoredRoot = doc(cleanDb, 'users', clean)
    const event = {
      kind: 'Event',
      title: 'Review',
      id: 'row',
      date: '2026-01-01',
      value: 0,
    }
    await assert.rejects(recovery.recover(uid, {}, []), /Session changed/)
    await assertFails(
      recovery.recover(clean, { money }, [{ ...event, value: 3 }]),
    )
    assert.equal((await getDoc(restoredRoot)).exists(), false)
    await recovery.recover(clean, { money }, [event])
    assert.deepEqual((await getDoc(restoredRoot)).data().money, money)
    assert.equal(
      (await getDoc(doc(restoredRoot, 'records', 'row'))).data().title,
      event.title,
    )
    await assert.rejects(
      recovery.recover(clean, { tasks }, []),
      /Restore conflict/,
    )
    console.log('Migration and recovery checks passed')
  } finally {
    await admin.terminate()
    await unlink(file).catch(() => {})
    await rmdir(directory)
  }
}
