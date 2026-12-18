// Manual two-network smoke check. Use only with the temporary peer created by this script.
// Keep the host running and pass its public ID to the second machine. Never print session keys or room codes.
import { randomBytes } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'

export function probe(peer, waitMs = 120000) {
  const host = peer === 'host'
  if (!host && !/^[0-9A-F]{10}$/.test(peer))
    throw Error('Supply the QA host player ID')
  return new Promise((resolve, reject) => {
    const s = new WebSocket('wss://lifehub-iron-relay.onrender.com/play', {
      headers: { Origin: 'https://itsanji-dev.github.io' },
    })
    let friend,
      interval,
      joined = false,
      started = false,
      frames = 0,
      moved = false,
      done = false,
      ready = false
    const movement = [new Set(), new Set()]
    const timeout = setTimeout(
      () => finish(Error('Match probe timed out')),
      waitMs,
    )
    function send(type, data = {}) {
      if (s.readyState === 1) s.send(JSON.stringify({ type, ...data }))
    }
    function finish(error) {
      if (done) return
      done = true
      clearInterval(interval)
      clearTimeout(timeout)
      send('leave')
      s.close()
      if (error) reject(error)
      else resolve()
    }
    s.onopen = () =>
      send('hello', {
        name: host ? 'RelayHostQA' : 'RelayPeerQA',
        key: randomBytes(32).toString('hex'),
      })
    s.onerror = () => finish(Error('WebSocket connection failed'))
    s.onclose = () => finish(Error('Socket closed'))
    s.onmessage = ({ data }) => {
      try {
        const m = JSON.parse(data)
        if (m.type === 'error') throw Error(m.message)
        if (m.type === 'me') {
          if (host) console.log('QA host ID', m.tag)
          else send('add', { tag: peer })
        }
        if (m.type === 'roster' && host && !friend) {
          const f = m.requests.find((q) => q.name === 'RelayPeerQA')
          if (f) {
            friend = f.tag
            send('accept', { tag: friend })
            send('create', { mode: 'duel', map: 0, level: 1 })
          }
        }
        if (
          m.type === 'invite' &&
          !host &&
          m.from.tag === peer &&
          m.from.name === 'RelayHostQA'
        )
          send('join', { code: m.code })
        if (m.type === 'room' && m.phase === 'wait') {
          if (host && !joined) {
            joined = true
            send('invite', { tag: friend })
          }
          if (m.list.length === 2 && !ready) {
            ready = true
            send('ready')
          }
          if (
            host &&
            m.list.length === 2 &&
            m.list.every((p) => p.ready) &&
            !started
          ) {
            started = true
            send('start')
          }
        }
        if (m.type === 'frame') {
          const game = m.game
          frames++
          assert.equal(game.players.length, 2)
          assert(game.players.every((p) => !p.bot))
          if (!interval)
            interval = setInterval(
              () =>
                send('input', {
                  a: host ? 0 : Math.PI,
                  z: frames < 22 ? 1 : 0,
                  run: frames < 22,
                  duck: frames >= 16 && frames < 36,
                  jump: frames >= 43 && frames < 52,
                  lean: frames >= 62 && frames < 76 ? 1 : 0,
                  fire: host && frames >= 84,
                  slot: 0,
                }),
              33,
            )
          game.players.forEach((p, i) => {
            if (p.sprint > 0.8 && Math.hypot(p.vx, p.vz) > 4)
              movement[i].add('sprint')
            if (p.skid > 0.8) movement[i].add('slide')
            if (p.low > 0.95 && !p.slide) movement[i].add('crouch')
            if (p.y > 0.32) movement[i].add('jump')
            if (p.land > 0.4) movement[i].add('land')
            if (p.lean > 0.85) movement[i].add('peek')
          })
          moved ||=
            Math.abs(game.players[0].z) < 8.75 &&
            Math.abs(game.players[1].z) < 8.75
          if (game.winner != null) {
            assert.equal(game.winner, 0)
            assert.equal(game.players[0].kills, 3)
            assert(moved)
            for (const seen of movement)
              assert.equal(seen.size, 6, Array.from(seen).join(','))
            console.log(
              'Replicated sprint, slide, crouch, jump, landing and peek for both players',
            )
            console.log(
              'Private cross-network duel passed: invitation, ready, movement from both peers, final score 3–0.',
              frames,
              'snapshots received',
            )
            finish()
          }
        }
      } catch (e) {
        finish(e)
      }
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await probe(process.argv[2], 480000)
