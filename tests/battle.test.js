import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { advance, match, modes } from '../battle.js'
import { clear, maps, basin, pursuit, sight } from '../arena.js'

test('every map and mode has clear spawns and ignores invented points', () => {
  for (let map = 0; map < maps.length; map++)
    for (const mode of Object.keys(modes)) {
      const m = match({ map, mode }, [{ name: 'one' }])
      for (const p of m.players) assert(clear(map, p.x, p.z))
      advance(m, [{ kills: 100, hp: 1000, x: 1000000 }])
      assert.equal(m.players[0].kills, 0)
      assert(Math.abs(m.players[0].x) < 0.2)
      assert.equal(m.players.length, modes[mode].seats)
    }
})
test('hardpoint contests, flag captures, teammates and timed draws', () => {
  const players = ['A', 'B', 'C', 'D'].map((name) => ({ name }))
  const p = match({ mode: 'point' }, players)
  p.players[0].z = 0
  advance(p, [])
  assert.equal(p.owner, 0)
  p.players[1].z = 1
  advance(p, [])
  assert.equal(p.owner, -2)
  const f = match({ mode: 'flag' }, players)
  f.players[0].z = -10
  advance(f, [])
  assert.equal(f.flags[1], 0)
  f.players[0].z = 10
  advance(f, [])
  assert.equal(f.teams[0], 1)
  f.flags = [1, 0]
  advance(f, [])
  assert.equal(f.teams[0], 1)
  const t = match({ mode: 'team' }, players)
  t.players[2].x = 0
  t.players[2].z = 4
  t.elapsed = t.duration
  advance(t, [{ fire: true }])
  assert.equal(t.players[2].hp, 100)
  assert.equal(t.winner, -1)
})
test(
  'full WebSocket room, friend invitation, rejoin and start',
  { timeout: 30000 },
  async (t) => {
    const proc = spawn(process.execPath, ['arena-server.js'], {
      env: { ...process.env, PORT: '0', ARENA_HOSTED: '0' },
    })
    t.after(() => proc.kill())
    const [line] = await once(proc.stdout, 'data')
    const origin = new URL(line.toString().trim()).origin
    async function login(name, key = randomBytes(32).toString('hex')) {
      const s = new WebSocket(origin.replace('http', 'ws') + '/play', {
        headers: { Origin: origin },
      })
      t.after(() => s.close())
      const msgs = []
      s.onmessage = (e) => msgs.push(JSON.parse(e.data))
      const wait = async (type, pred = () => true) => {
        for (let j = 0; j < 550; j++) {
          const i = msgs.findIndex((m) => m.type === type && pred(m))
          if (i >= 0) return msgs.splice(i, 1)[0]
          await new Promise((r) => setTimeout(r, 10))
        }
        throw Error(
          'Timed out ' +
            type +
            ' ' +
            JSON.stringify(msgs.slice(-1)).slice(0, 200),
        )
      }
      const send = (type, d = {}) => s.send(JSON.stringify({ type, ...d }))
      await once(s, 'open')
      send('hello', { key, name })
      return { s, msgs, send, wait, key, tag: (await wait('me')).tag }
    }
    const a = await login('Alpha'),
      b = await login('Beta')
    a.send('add', { tag: b.tag })
    await b.wait('roster', (m) => m.requests.length === 1)
    b.send('accept', { tag: a.tag })
    await a.wait('roster', (m) => m.friends.length === 1)
    a.send('create', { mode: 'team', map: basin })
    const r = await a.wait('room')
    a.send('invite', { tag: b.tag })
    assert.equal((await b.wait('invite')).code, r.code)
    b.send('join', { code: r.code })
    await a.wait('room', (x) => x.list.length === 2)
    const observer = await login('Opponent')
    b.send('team')
    await a.wait('room', (m) => m.list[1]?.seat === 2)
    observer.send('join', { code: r.code })
    const roster = await a.wait('room', (m) => m.list.length === 3)
    assert.equal(roster.teamRadio, true)
    assert.equal(roster.list[2].seat, 1)
    const packet = 'A'.repeat(640)
    a.send('voice', { packet: 'B'.repeat(640), code: r.code, seat: 1 })
    a.send('voice', { packet, code: 'WRONG' })
    a.send('voice', { packet: 'invalid', code: r.code })
    for (let j = 0; j < 21; j++)
      a.send('voice', { packet, code: r.code, seat: 0 })
    const audio = await b.wait('voice')
    assert.equal(audio.from, a.tag)
    assert.equal(audio.code, r.code)
    assert.equal(audio.packet, packet)
    for (let j = 1; j < 21; j++) await b.wait('voice')
    b.send('chat', { text: 'Ready to play', code: r.code, seat: 2 })
    a.send('signal', { index: 1, code: r.code, seat: 0 })
    await b.wait('signal')
    observer.send('ping', { t: 14 })
    await observer.wait('pong')
    const privatePackets = ({ type }) =>
      ['voice', 'signal', 'chat'].includes(type)
    assert(!observer.msgs.some(privatePackets))
    assert.equal((await a.wait('chat')).text, 'Ready to play')
    a.send('start')
    await a.wait('error')
    b.s.close()
    await a.wait('room', (x) => !x.list[1].online)
    const c = await login('Beta', b.key)
    await c.wait('room', (x) => x.list.length === 3)
    observer.send('ready')
    c.send('ready')
    a.send('ready')
    await a.wait('room', (x) => x.list.every((y) => y.ready))
    a.send('start')
    const frame = await c.wait('frame')
    assert.equal(frame.game.players.length, 4)
    assert.equal(frame.game.players[2].bot, false)
    assert.equal(frame.game.map, basin)
    a.send('chat', { code: r.code, seat: 0, text: 'Flank' })
    await c.wait('chat', (m) => m.text === 'Flank')
    await observer.wait('frame', (m) => m.game.elapsed > 0.2)
    assert(!observer.msgs.some(privatePackets))
    observer.s.close()
    a.send('leave')

    await c.wait('left')
    await a.wait('left')
    const d = await login('Charlie'),
      e = await login('Delta')
    a.send('create', { mode: 'ffa', map: 3 })
    const next = await a.wait('room', (r) => r.settings.mode === 'ffa')
    for (const peer of [c, d, e]) peer.send('join', { code: next.code })
    const full = await a.wait('room', (r) => r.list.length === 4)
    assert.equal(full.teamRadio, false)
    a.send('voice', { code: next.code, seat: 0, packet })
    a.send('chat', { code: next.code, seat: 0, text: 'No team' })
    for (const peer of [a, c, d, e]) peer.send('ready')
    await a.wait(
      'room',
      (r) => r.list.length === 4 && r.list.every((p) => p.ready),
    )
    a.send('start')
    const live = await d.wait('frame')
    assert(!d.msgs.some(privatePackets))
    assert.equal(live.game.players.filter((p) => !p.bot).length, 4)
    const seat = full.list.find((p) => p.tag === e.tag).seat
    const startX = live.game.players[seat].x
    e.send('input', { x: 1, score: 200, hp: 500 })
    const seen = await d.wait(
      'frame',
      (f) => Math.abs(f.game.players[seat].x - startX) > 0.1,
    )
    assert.equal(seen.game.players[seat].score, 0)
    assert.equal(seen.game.players[seat].hp, 100)
    e.send('input', { lean: 1, a: 0 })
    await d.wait('frame', (m) => m.game.players[seat].lean > 0.91)
    e.send('input', { jump: true, a: 0 })
    await d.wait('frame', (m) => m.game.players[seat].y > 0.28)
    d.send('leave')
    await e.wait('left')
    await a.wait('left')
    a.send('block', { tag: c.tag })
    await a.wait('roster', (roster) => roster.blocked.includes(c.tag))
    a.send('create', { mode: 'flag' })
    const closed = await a.wait('room', (r) => r.settings.mode === 'flag')
    c.send('join', { code: closed.code })
    await c.wait('error')
  },
)

test('Basin has traversable outer sectors, cover and distant flags', () => {
  assert(clear(basin, 49, 51))
  assert(!clear(basin, 56, 0))
  const m = match({ mode: 'flag', map: basin }, [{ name: 'Scout' }])
  const p = m.players[0]
  assert.equal(p.z, 40)
  assert(!sight(basin, p, { x: 0, z: 0 }))
  const goal = pursuit(basin, p, { x: 0, z: 0 })
  assert(clear(basin, goal.x, goal.z))
  assert(sight(basin, p, goal))
  p.z = -42
  advance(m, [])
  assert.equal(m.flags[1], 0)
  p.z = 42
  advance(m, [])
  assert.equal(m.teams[0], 1)
})
