import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn as run } from 'node:child_process'
import { once } from 'node:events'
import { pursuit, spawn, move, sight, tick } from '../arena.js'
test('walls block movement and hits, forged scores ignored', () => {
  const p = spawn(0),
    q = spawn(1)
  p.x = q.x = 4
  assert.equal(sight(1, p, q), false)
  for (let i = 0; i < 120; i++) move(1, p, { z: 1 }, 0.02)
  assert(p.z > 4.5)
  tick({ map: 1, players: [p, q] }, [{ score: 3, fire: true }, {}], 0.02)
  assert.equal(q.hp, 100)
  assert.equal(p.score, 0)
})
test('private duel admits two clients, rejects unknown tokens and expires on exit', async (t) => {
  const server = run(process.execPath, ['arena-server.js'], {
    env: { ...process.env, PORT: '0' },
  })
  t.after(() => server.kill())
  const [line] = await once(server.stdout, 'data')
  const origin = new URL(line.toString().trim()).origin
  const post = (body) =>
    fetch(origin + '/arena', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const a = await (await post({ action: 'create' })).json()
  const invite = { action: 'join', code: a.code }
  const b = await (await post(invite)).json()
  assert.equal(b.index, 1)
  assert.equal((await post(invite)).status, 400)
  assert.equal((await post({ ...a, token: 'wrong' })).status, 400)
  assert.equal((await (await post(a)).json()).ready, true)
  await post({ ...b, action: 'leave' })
  assert.equal((await post(a)).status, 400)
})

test('jump lands, high aim misses, pursuit moves around central cover', () => {
  const p = spawn(0),
    q = spawn(1)
  tick(
    { map: 0, players: [p, q] },
    [{ pitch: 1.1, fire: true, jump: true }, {}],
    0.02,
  )
  assert.equal(q.hp, 100)
  assert(p.y > 0)
  for (let i = 0; i < 60; i++) move(0, p, {}, 0.02)
  assert.equal(p.y, 0)
  assert(!sight(2, q, p))
  for (let i = 0; i < 300 && !sight(2, q, p); i++) {
    const target = pursuit(2, q, p)
    move(2, q, { a: Math.atan2(target.x - q.x, q.z - target.z), z: 0.8 }, 0.02)
  }
  assert(sight(2, q, p))
})
test('hosted login rejects malformed credentials', async () => {
  const { player } = await import('../arena-auth.js')
  await assert.rejects(player('invalid'))
  await assert.rejects(player('e30.e30.A'))
})

test('hosted guest credentials never grant access to the authenticated endpoint', async (t) => {
  const proc = run(process.execPath, ['arena-server.js'], {
    env: { ...process.env, ARENA_HOSTED: '1', PORT: '0' },
  })
  t.after(() => proc.kill())
  const [line] = await once(proc.stdout, 'data')
  const root = 'http://127.0.0.1:' + line.toString().trim().split(' ').pop()
  const post = (route, body, origin = 'https://itsanji-dev.github.io') =>
    fetch(root + route, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  assert.equal(await (await fetch(root + '/health')).text(), 'ok')
  assert.equal((await post('/arena', { action: 'create' })).status, 400)
  assert.equal(
    (await post('/guest', { action: 'queue' }, 'https://example.org')).status,
    400,
  )
  const session = await (await post('/guest', { action: 'create' })).json()
  assert.equal(session.index, 0)
  assert.equal((await post('/arena', session)).status, 400)
  assert.equal(
    (await post('/guest', { action: 'join', code: session.code })).status,
    200,
  )
  assert.equal((await (await post('/guest', session)).json()).ready, true)
})
