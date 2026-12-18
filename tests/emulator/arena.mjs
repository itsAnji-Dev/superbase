import assert from 'node:assert/strict'
import { assertFails } from '@firebase/rules-unit-testing'
import { initializeApp, deleteApp } from 'firebase/app'
import * as api from 'firebase/firestore/lite'
import { arenaStore, seedCareer } from '../../career.js'
export async function verifyArena() {
  const apps = []
  const connection = (uid) => {
    const app = initializeApp(
      { projectId: 'demo-lifehub' },
      'arena' + apps.length,
    )
    apps.push(app)
    const db = api.getFirestore(app)
    api.connectFirestoreEmulator(
      db,
      '127.0.0.1',
      8187,
      uid ? { mockUserToken: { sub: uid } } : {},
    )
    return db
  }
  try {
    const uid = 'arena-alpha'
    const a = connection(uid),
      b = connection(uid)
    const path = 'users/' + uid + '/arena/profile'
    const game = (db) => arenaStore(api, db, uid, () => uid)
    const seed = seedCareer(
      { getItem: () => null },
      'relay:' + 'a'.repeat(24),
      'Juno',
      0,
    )
    const one = game(a),
      two = game(b)
    await one(seed)
    await one(seed, {
      type: 'social',
      add: { ABC123ABCD: 'Stone' },
      block: [],
      remove: [],
    })
    const row = {
      outcome: 'Victory',
      label: 'Duel',
      kills: 3,
      deaths: 2,
      pts: 100,
    }
    const result = { type: 'result', id: '0123456789-1', row }
    await one(seed, result)
    await two(seed, result)
    await Promise.all([
      one(seed, { ...result, id: '0123456789-2' }),
      two(seed, { ...result, id: '0123456789-3' }),
    ])
    await two(seed, { type: 'kit', value: 1 })
    const restored = await game(connection(uid))(seed)
    assert.equal(restored.xp, 300)
    assert.equal(restored.wins, 3)
    assert.equal(restored.matches, 3)
    assert.equal(restored.kit, 1)
    assert.equal(restored.friends.ABC123ABCD, 'Stone')
    assert.equal(restored.kills, 9)
    assert.equal(restored.deaths, 6)
    const guest = {
      type: 'guest',
      id: 'guest-0123456789abcdef',
      data: { ...seed, xp: 50 },
      self: 'ABCDEF1234',
    }
    await one(seed, guest)
    const replay = await two(seed, guest)
    assert.equal(replay.xp, 350)
    assert.equal(replay.friends.ABC123ABCD, 'Stone')
    const receipt = path + '/rounds/' + result.id
    for (const db of [connection('beta'), connection(null)]) {
      for (const at of [path, receipt]) {
        const ref = api.doc(db, at)
        await assertFails(api.getDoc(ref))
        await assertFails(
          api.setDoc(
            ref,
            at === path
              ? { ...restored, updatedAt: api.serverTimestamp() }
              : { savedAt: api.serverTimestamp() },
          ),
        )
        await assertFails(api.deleteDoc(ref))
      }
    }
    await assertFails(
      api.setDoc(api.doc(a, receipt), { savedAt: api.serverTimestamp() }),
    )
    await assertFails(api.deleteDoc(api.doc(a, path)))
    await assertFails(api.getDocs(api.collection(a, 'users', uid, 'arena')))
    for (const patch of [
      { xp: -1 },
      { xp: 299 },
      { friends: [] },
      { history: Array(21).fill('x') },
      { admin: true },
      { name: '<x>' },
      { kit: 2 },
      { matches: 2 },
    ]) {
      await assertFails(
        api.updateDoc(api.doc(a, path), {
          ...patch,
          updatedAt: api.serverTimestamp(),
        }),
      )
    }
    console.log(
      'Game career restored on fresh clients. Retry, concurrent wins, rank, friend, ownership and validation checks passed.',
    )
  } finally {
    await Promise.all(apps.map((app) => deleteApp(app)))
  }
}
