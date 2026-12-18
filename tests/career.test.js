import test from 'node:test'
import assert from 'node:assert/strict'
import {
  seedCareer,
  guestPreview,
  pendingCareer,
  applyChange,
  rosterChange,
} from '../career.js'
const key = 'relay:' + 'e'.repeat(24)
function memory() {
  const values = {}
  Object.defineProperties(values, {
    getItem: { value: (k) => values[k] ?? null },
    setItem: {
      value: (k, v) => {
        values[k] = v
      },
    },
    removeItem: {
      value: (k) => {
        delete values[k]
      },
    },
  })
  return values
}
test('a guest cannot seed an account and social changes merge without losing other friends', () => {
  const storage = memory()
  storage.setItem('relay:guest', 500)
  assert.throws(() => seedCareer(storage, 'relay:guest', 'Rook', 0))
  const account = seedCareer(storage, key, 'Rook', 0)
  assert.equal(account.xp, 0)
  const change = rosterChange({ names: {} }, { names: { ABCD123456: 'Juno' } })
  const saved = applyChange(
    { ...account, friends: { BADA123456: 'Kite' } },
    change,
  )
  assert.equal(saved.friends.BADA123456, 'Kite')
  assert.equal(saved.friends.ABCD123456, 'Juno')
  const removed = applyChange(
    saved,
    rosterChange(
      { names: saved.friends },
      { names: { BADA123456: 'Kite' }, blocked: ['ABCD123456'] },
    ),
  )
  assert.deepEqual(removed.friends, { BADA123456: 'Kite' })
  assert.deepEqual(removed.blocked, ['ABCD123456'])
})
test('interrupted result stays scoped to the player and replays on next login', async () => {
  const storage = memory()
  const seed = seedCareer(storage, key, 'Rook', 0)
  const states = []
  const one = pendingCareer(
    storage,
    key,
    async (data, change) => {
      if (change) throw Error('offline')
      return data
    },
    (_, state) => states.push(state),
  )
  await one.open(seed)
  one.change({
    type: 'result',
    id: 'AABBCCDDEE-4',
    row: { outcome: 'Victory', label: 'Duel', kills: 3, deaths: 0, pts: 100 },
  })
  await one.flush()
  assert.equal(states.at(-1), 'pending')
  one.close()
  const load = (other) =>
    pendingCareer(
      storage,
      other,
      async (data, op) => (op ? applyChange(data, op) : data),
      () => {},
    )
  assert.equal((await load('relay:other').open(seed)).xp, 0)
  const restored = await load(key).open(seed)
  assert.equal(restored.xp, 100)
  assert.equal(restored.wins, 1)
  assert.equal(Object.keys(storage).length, 0)
})

test('guest imports preserve account identity, contacts, blocks and totals', () => {
  const storage = memory()
  storage.setItem('relay:guest', 200)
  storage.setItem(
    'relay:guest:history',
    JSON.stringify([
      { outcome: 'Victory', label: 'Duel', kills: 3, deaths: 1, pts: 100 },
    ]),
  )
  storage.setItem(
    'relay:guest:contacts',
    JSON.stringify({
      names: {
        ABCD000001: 'Me',
        ABCD000002: 'Old',
        ABCD000003: 'Blocked',
        ABCD000004: 'Juno',
      },
    }),
  )
  const base = {
    ...seedCareer(storage, key, 'Scout', 1),
    xp: 100,
    blocked: ['ABCD000003'],
    friends: { ABCD000002: 'Stone' },
  }
  const out = applyChange(base, {
    type: 'guest',
    data: guestPreview(storage),
    self: 'ABCD000001',
  })
  assert.deepEqual(out.friends, { ABCD000002: 'Stone', ABCD000004: 'Juno' })
  assert.deepEqual(
    [out.xp, out.name, out.kit, out.wins, out.kills, out.deaths],
    [300, 'Scout', 1, 1, 3, 1],
  )
  assert.equal(base.xp, 100)
  assert.equal(guestPreview(storage).xp, 200)
})
