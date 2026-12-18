// Casual two-player sessions. No workspace state, credentials or ranked results.
import { Peer } from './peer-local.js'
import { spawn, tick } from './arena.js'
const prefix = 'lifehub-iron-4-'
const random = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)
const playerKeys = Object.keys(spawn(0))
function checked(raw) {
  if (
    !raw ||
    !Array.isArray(raw.players) ||
    raw.players.length !== 2 ||
    ![0, 1, 2].includes(raw.map) ||
    ![undefined, 0, 1].includes(raw.winner)
  )
    throw Error()
  const players = raw.players.map((p) => {
    const clean = spawn(0)
    for (const k of playerKeys) {
      if (
        k === 'duck'
          ? typeof p[k] !== 'boolean'
          : !Number.isFinite(p[k]) || Math.abs(p[k]) > 100000
      )
        throw Error()
      clean[k] = p[k]
    }
    return clean
  })
  return { players, map: raw.map, winner: raw.winner }
}
function controls(o) {
  const num = (k) => (Number.isFinite(o[k]) ? o[k] : 0)
  return {
    a: num('a'),
    x: num('x'),
    z: num('z'),
    pitch: num('pitch'),
    lean: num('lean'),
    ads: o.ads === true,
    walk: o.walk === true,
    slot: o.slot === 1 ? 1 : 0,
    fire: o.fire === true,
    run: o.run === true,
    duck: o.duck === true,
    jump: o.jump === true,
    reload: o.reload === true,
  }
}
export function connect(mode, code, map, read, apply, status, end) {
  let peer,
    channel,
    closed = false,
    started = false,
    timer,
    deadline,
    remote = {},
    seen = 0,
    finished = false
  const invite = mode === 'queue' ? 'quick' : code || random()
  const state = { map, players: [spawn(0), spawn(1)] }
  function dispose() {
    if (closed) return
    closed = true
    clearInterval(timer)
    clearTimeout(deadline)
    channel?.close()
    peer?.destroy()
  }
  function stop(message) {
    if (closed) return
    dispose()
    end(message)
  }
  function arm(ms, message) {
    clearTimeout(deadline)
    deadline = setTimeout(() => stop(message), ms)
  }
  function attach(c, host) {
    if (channel || closed) {
      c.close()
      return
    }
    channel = c
    arm(23000, 'Connection timed out. Try another network or a new room.')
    c.on('error', () => stop('Connection failed. Try a new room.'))
    c.on('close', () =>
      stop(finished ? 'Duel complete' : 'Opponent disconnected'),
    )
    c.on('data', (msg) => {
      if (closed || !msg) return
      seen = performance.now()
      if (host) {
        if (msg.ack && finished) {
          stop(state.winner === 0 ? 'Duel won' : 'Duel lost')
          return
        }
        remote = controls(msg)
      } else {
        try {
          const snapshot = checked(msg)
          apply(snapshot, 1)
          if (snapshot.winner != null && !finished) {
            finished = true
            c.send({ ack: true })
            const result = snapshot.winner === 1 ? 'Duel won' : 'Duel lost'
            clearInterval(timer)
            arm(350, result)
            c.off('close')
            c.on('close', () => stop(result))
          }
        } catch {
          stop('Invalid game update')
        }
      }
    })
    c.on('open', () => {
      if (closed) return
      started = true
      clearTimeout(deadline)
      if (host && mode === 'queue') peer.disconnect()
      seen = performance.now()
      let sent = 0
      timer = setInterval(
        () => {
          if (closed || finished) return
          const age = performance.now() - seen
          if (age > 11000) {
            stop('Opponent timed out')
            return
          }
          if (!c.open) return
          if (!host) {
            if (c.bufferSize < 3) c.send(read())
            return
          }
          tick(state, [read(), age < 350 ? remote : {}], 0.025)
          apply(state, 0)
          if ((++sent % 2 === 0 && c.bufferSize < 3) || state.winner != null)
            c.send(state)
          if (state.winner != null) {
            finished = true
            arm(2200, state.winner === 0 ? 'Duel won' : 'Duel lost')
          }
        },
        host ? 25 : 33,
      )
    })
  }
  function register(host) {
    arm(20000, 'Could not reach the free lobby service. Check your connection.')
    const node = (peer = new Peer(prefix + (host ? invite : random()), {
      debug: 0,
      secure: true,
    }))
    node.on('error', (e) => {
      if (closed || node !== peer) return
      if (e.type === 'unavailable-id' && mode === 'queue' && host) {
        node.destroy()
        register(false)
        return
      }
      if (!started)
        stop(
          e.type === 'peer-unavailable'
            ? 'Room not found. Check the code.'
            : 'Lobby service unavailable. Please try again.',
        )
    })
    node.on('connection', (c) =>
      host && !channel ? attach(c, true) : c.close(),
    )
    node.on('open', () => {
      if (closed || node !== peer) return
      if (!host) {
        status('Connecting to opponent…')
        attach(
          node.connect(prefix + invite, {
            serialization: 'json',
            reliable: true,
          }),
          false,
        )
        return
      }
      arm(180000, 'No player joined. Start a new room to try again.')
      status(
        mode === 'queue'
          ? 'Searching for another player…'
          : 'Room code · ' + invite,
        mode === 'queue' ? null : invite,
      )
    })
  }
  register(mode !== 'join')
  return dispose
}
