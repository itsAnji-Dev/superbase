import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn as run } from 'node:child_process'
import { once } from 'node:events'
import { spawn, move, sight, tick } from '../arena.js'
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
