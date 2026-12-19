import ws from './ws-server.cjs'
import { createHash, randomBytes } from 'node:crypto'
import { player } from './arena-auth.js'
import { match, modes, config, controls, advance } from './battle.js'

const id = () => randomBytes(5).toString('hex').toUpperCase()
const name = (s) =>
  String(s || '')
    .replace(/[^a-zA-Z0-9_ -]/g, '')
    .trim()
    .slice(0, 16)
const send = (p, type, fields = {}) => {
  const s = p.socket
  if (s?.readyState === 1 && s.bufferedAmount < 65536)
    s.send(JSON.stringify({ type, ...fields }))
}
const info = (p) => ({ tag: p.tag, name: p.name })
const fail = (p, message) => send(p, 'error', { message })
export function attach(server, hosted) {
  const users = new Map(),
    rooms = new Map()
  const wss = new ws.WebSocketServer({
    noServer: true,
    maxPayload: 8000,
    perMessageDeflate: false,
  })
  server.on('upgrade', (req, socket, head) => {
    const origin = hosted
      ? 'https://itsanji-dev.github.io'
      : 'http://' + req.headers.host
    if (
      req.url !== '/play' ||
      req.headers.origin !== origin ||
      (!hosted && !origin.startsWith('http://127.0.0.1:')) ||
      wss.clients.size >= 80
    )
      return socket.destroy()
    wss.handleUpgrade(req, socket, head, (c) => wss.emit('connection', c))
  })

  function tags(list, limit) {
    return new Set(
      Array.isArray(list)
        ? list
            .filter((t) => typeof t === 'string' && /^[A-F0-9]{10}$/.test(t))
            .slice(0, limit)
        : [],
    )
  }
  // Restore a relationship only when both clients remember the other.
  function linked(p, f) {
    return (
      f &&
      p.friends.has(f.tag) &&
      f.friends.has(p.tag) &&
      !p.blocked.has(f.tag) &&
      !f.blocked.has(p.tag)
    )
  }
  function social(p) {
    send(p, 'roster', {
      saved: [...p.friends],
      blocked: [...p.blocked],
      friends: [...p.friends]
        .map((tag) => users.get(tag))
        .filter((f) => linked(p, f))
        .map((f) => ({
          ...info(f),
          status: !f.socket
            ? 'Offline'
            : f.room?.phase === 'match'
              ? 'In match'
              : f.room
                ? 'In room'
                : 'Online',
        })),
      requests: [...p.requests]
        .map((k) => users.get(k))
        .filter(Boolean)
        .map(info),
    })
  }
  function notify(p) {
    social(p)
    for (const key of p.friends) {
      const q = users.get(key)
      if (linked(p, q)) social(q)
    }
  }
  function publish(r) {
    const list = r.members.map((p) => ({
      ...info(p),
      online: !!p.socket,
      ready: p.ready,
      kit: p.kit,
      seat: p.seat,
    }))
    for (const p of r.members)
      send(p, 'room', {
        settings: r.settings,
        teamRadio: ['team', 'flag', 'point'].includes(r.settings.mode),
        code: r.code,
        list,
        quick: r.quick,
        phase: r.phase,
        round: r.round,
        seconds: Math.max(0, Math.ceil((r.go - Date.now()) / 1000)),
        result: r.phase === 'end' ? r.game : null,
      })
  }
  function depart(p) {
    const r = p.room
    if (!r) return
    p.room = null
    p.ready = false
    p.input = {}
    if (r.phase === 'match' || r.phase === 'count') {
      for (const f of r.members) {
        f.room = null
        f.ready = false
        send(f, 'left', {
          message:
            f === p ? 'You left the match' : p.name + ' left. Match cancelled.',
        })
        notify(f)
      }
      rooms.delete(r.code)
      return
    }
    r.members = r.members.filter((f) => p !== f)
    if (!r.members.length) rooms.delete(r.code)
    else {
      r.phase = 'wait'
      r.game = null
      r.quick = false
      r.members.forEach((f) => (f.ready = false))
      publish(r)
    }
    send(p, 'left')
    notify(p)
  }
  function start(r) {
    r.phase = 'count'
    r.go = Date.now() + 3500
    r.round++
    r.members.forEach((p) => (p.input = {}))
    publish(r)
  }
  function enter(p, r) {
    if (
      !r ||
      r.members.some((f) => f.blocked.has(p.tag) || p.blocked.has(f.tag)) ||
      (r.quick && r.verified !== p.verified) ||
      r.phase !== 'wait' ||
      r.members.length >= modes[r.settings.mode].seats
    )
      return fail(
        p,
        'Room closed, full or unavailable. Check the code with your host.',
      )
    p.seat = [0, 1, 2, 3].find((i) => !r.members.some((f) => f.seat === i))
    p.room = r
    p.ready = r.quick
    r.members.push(p)
    if (r.quick && r.members.length >= 2) start(r)
    else publish(r)
    notify(p)
  }
  function command(p, d) {
    const r = p.room,
      now = Date.now()
    if (d.type === 'ping') {
      send(p, 'pong', { t: Number(d.t) })
      return
    }
    if (d.type === 'input') {
      if (r?.phase === 'match') {
        p.input = controls(d)
        p.last = now
      }
      return
    }
    // Bind communication to the server's current room and seat, including during countdown.
    const comms = ['voice', 'chat', 'signal'].includes(d.type)
    if (
      comms &&
      (!r ||
        !['team', 'flag', 'point'].includes(r.settings.mode) ||
        d.code !== r.code ||
        d.seat !== p.seat)
    )
      return
    const receives = (f) =>
      f.seat % 2 === p.seat % 2 &&
      !f.blocked.has(p.tag) &&
      !p.blocked.has(f.tag)
    if (d.type !== 'voice' && ++p.commands > 15) return
    if (d.type === 'name' && !r && name(d.name)) {
      p.name = name(d.name)
      send(p, 'me', info(p))
      notify(p)
    }
    if (d.type === 'kit' && (!r || r.phase === 'wait')) {
      p.kit = d.kit === 1 ? 1 : 0
      if (r) publish(r)
    }
    if (
      ['add', 'accept', 'remove', 'decline', 'invite', 'block'].includes(d.type)
    ) {
      const f = users.get(d.tag)
      if (
        !f &&
        ['remove', 'block'].includes(d.type) &&
        p.friends.delete(d.tag)
      ) {
        if (d.type === 'block' && p.blocked.size < 64) p.blocked.add(d.tag)
        social(p)
        return
      }
      if (!f || f === p || f.blocked.has(p.tag) || p.blocked.has(f.tag))
        return fail(p, 'Player unavailable. Check the player ID.')
      if (d.type === 'add') {
        if (
          !f.socket ||
          f.requests.size >= 12 ||
          p.friends.size >= 32 ||
          f.friends.size >= 32
        )
          return fail(p, 'Player is offline or list is full.')
        if (linked(p, f)) return fail(p, 'Already friends.')
        if (f.requests.has(p.tag)) return fail(p, 'Request pending.')
        f.requests.add(p.tag)
        send(p, 'note', { message: 'Friend request sent' })
        send(f, 'note', { message: p.name + ' sent a friend request' })
      }
      if (
        d.type === 'accept' &&
        p.requests.has(f.tag) &&
        p.friends.size < 32 &&
        f.friends.size < 32
      ) {
        p.requests.delete(f.tag)
        f.requests.delete(p.tag)
        p.removed?.delete(f.tag)
        f.removed?.delete(p.tag)
        p.friends.add(f.tag)
        f.friends.add(p.tag)
      }
      if (d.type === 'decline') p.requests.delete(f.tag)
      if (['remove', 'block'].includes(d.type)) {
        p.requests.delete(f.tag)
        f.requests.delete(p.tag)
        p.friends.delete(f.tag)
        f.friends.delete(p.tag)
        if (!f.socket) (f.removed ??= new Set()).add(p.tag)
        if (d.type === 'block' && p.blocked.size < 64) p.blocked.add(f.tag)
      }
      if (d.type === 'invite') {
        if (
          !r ||
          r.phase !== 'wait' ||
          !f.socket ||
          f.room ||
          !linked(p, f) ||
          now - p.invited < 4000
        )
          return fail(
            p,
            'Invite unavailable. Check that your friend is in the lobby.',
          )
        p.invited = now
        send(f, 'invite', { from: info(p), code: r.code, settings: r.settings })
        send(p, 'note', { message: 'Invite sent to ' + f.name })
      }
      social(p)
      social(f)
      return
    }

    if (d.type === 'voice') {
      if (
        !r ||
        r.code !== d.code ||
        typeof d.packet !== 'string' ||
        d.packet.length !== 640 ||
        !/^[A-Za-z0-9+/]+$/.test(d.packet)
      )
        return
      if (!p.voiceWindow || now - p.voiceWindow >= 1000) {
        p.voiceWindow = now
        p.voiceCount = 0
      }
      if (++p.voiceCount > 32) return
      for (const f of r.members) {
        if (f !== p && receives(f) && f.socket?.bufferedAmount < 12000)
          send(f, 'voice', { from: p.tag, code: r.code, packet: d.packet })
      }
      return
    }
    if (d.type === 'chat' && r && now - (p.chat || 0) > 800) {
      const text = String(d.text || '')
        .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
        .trim()
        .slice(0, 130)
      if (text) {
        p.chat = now
        for (const f of r.members)
          if (receives(f)) send(f, 'chat', { from: info(p), text })
      }
      return
    }
    if (d.type === 'leave') return depart(p)
    if (!r) {
      if (d.type === 'join') return enter(p, rooms.get(d.code))
      if (['create', 'queue'].includes(d.type)) {
        const settings = config(d),
          quick = d.type === 'queue'
        if (quick) {
          const q = [...rooms.values()].find(
            (x) =>
              x.quick &&
              x.settings.mode === settings.mode &&
              x.phase === 'wait' &&
              x.verified === p.verified &&
              x.members.every(
                (f) =>
                  f.socket && !p.blocked.has(f.tag) && !f.blocked.has(p.tag),
              ),
          )
          if (q) return enter(p, q)
        }
        if (rooms.size >= 32)
          return fail(p, 'Server full. Try peer play or offline practice.')
        const code = id(),
          room = {
            code,
            settings,
            quick,
            members: [],
            verified: p.verified,
            phase: 'wait',
            round: 0,
            go: 0,
            created: now,
          }
        rooms.set(code, room)
        enter(p, room)
      }
      return
    }
    if (
      d.type === 'signal' &&
      now - p.signal > 1500 &&
      Number.isInteger(d.index) &&
      d.index >= 0 &&
      d.index < 6
    ) {
      p.signal = now
      for (const f of r.members)
        if (receives(f)) send(f, 'signal', { from: p.name, index: d.index })
    }
    if (d.type === 'ready' && ['wait', 'end'].includes(r.phase) && !r.quick) {
      p.ready = !p.ready
      publish(r)
    }
    if (d.type === 'rematch' && r.phase === 'end') {
      p.ready = !p.ready
      if (r.members.every((f) => f.ready && f.socket)) start(r)
      else publish(r)
    }
    if (
      d.type === 'start' &&
      r.members[0] === p &&
      r.phase === 'wait' &&
      !r.quick
    ) {
      if (!r.members.every((f) => f.ready && f.socket))
        return fail(p, 'All players must be ready.')
      start(r)
    }
    if (
      d.type === 'team' &&
      r.phase === 'wait' &&
      !r.quick &&
      modes[r.settings.mode].seats === 4
    ) {
      if (r.settings.mode === 'ffa' || p.ready)
        return fail(p, 'Unready before switching sides.')
      const seat = [0, 1, 2, 3].find(
        (i) => i % 2 !== p.seat % 2 && !r.members.some((f) => f.seat === i),
      )
      if (seat == null) return fail(p, 'That team is full.')
      p.seat = seat
      publish(r)
    }
  }
  wss.on('connection', (socket) => {
    let p,
      joining = false,
      packets = 0
    const deadline = setTimeout(() => {
      if (!p) socket.terminate()
    }, 12000)
    const reset = setInterval(() => {
      packets = 0
      if (p) p.commands = 0
    }, 1000)
    socket.alive = true
    socket.on('pong', () => (socket.alive = true))
    socket.on('error', () => socket.terminate())
    socket.on('close', () => {
      clearTimeout(deadline)
      clearInterval(reset)
      if (p && p.socket === socket) {
        p.socket = null
        p.off = Date.now()
        p.input = {}
        if (p.room) publish(p.room)
        notify(p)
      }
    })
    socket.on('message', async (raw) => {
      socket.alive = true
      if (++packets > 100) return socket.close(1008)
      try {
        const d = JSON.parse(raw)
        if (!d || typeof d.type !== 'string') throw Error()
        if (p) {
          if (socket === p.socket) command(p, d)
          return
        }
        if (d.type !== 'hello' || joining) throw Error()
        joining = true
        const verified = typeof d.identity === 'string'
        if (!verified && !/^[a-f0-9]{64}$/.test(d.key)) throw Error()
        const digest = createHash('sha256')
          .update(
            verified
              ? 'account:' + (await player(d.identity))
              : 'guest:' + d.key,
          )
          .digest('hex')
        if (socket.readyState !== 1) return
        const tag = digest.slice(0, 10).toUpperCase()
        const u = users.get(tag)
        if (u && (u.digest !== digest || (u.socket && !verified))) {
          socket.close(4001, 'Player already online in another tab')
          return
        }
        if (!u && users.size >= 2000)
          return socket.close(4002, 'Capacity reached')
        p = u || {
          tag,
          digest,
          verified,
          friends: tags(d.saved, 32),
          requests: new Set(),
          blocked: tags(d.blocked, 64),
          invited: 0,
          signal: 0,
          kit: 0,
        }
        // A verified device loads the current Firestore roster before hello.
        // Honor removals while the player was disconnected until they get the update.
        if (u && verified && d.synced === true) {
          const saved = tags(d.saved, 32)
          for (const old of p.removed || []) saved.delete(old)
          p.removed?.clear()
          for (const id of p.friends)
            if (!saved.has(id) && users.get(id)?.friends.has(p.tag))
              saved.add(id)
          p.friends = new Set([...saved].slice(0, 32))
          p.blocked = new Set(
            [...p.blocked, ...tags(d.blocked, 64)].slice(0, 64),
          )
        }
        if (p.socket)
          p.socket.close(4004, 'Your LifeHub game moved to another device.')
        p.socket = socket
        p.commands = 0
        p.last = 0
        p.input = {}
        if (!p.room) {
          p.name = name(d.name) || 'Scout ' + tag.slice(0, 4)
          p.kit = d.kit === 1 ? 1 : 0
        }
        users.set(tag, p)
        send(p, 'me', { ...info(p), inRoom: !!p.room })
        notify(p)
        if (p.room) publish(p.room)
      } catch {
        socket.close(4003, 'Invalid session')
      }
    })
  })
  let frame = 0
  const timer = setInterval(() => {
    frame++
    const now = Date.now()
    if (frame % 400 === 0)
      for (const socket of wss.clients) {
        if (!socket.alive) socket.terminate()
        else {
          socket.alive = false
          socket.ping()
        }
      }
    if (frame % 40 === 0) {
      for (const [key, p] of users) {
        if (!p.socket && now - p.off > 22000 && p.room) depart(p)
        if (!p.socket && now - p.off > 3600000) users.delete(key)
      }
    }
    for (const r of rooms.values()) {
      if (['wait', 'end'].includes(r.phase) && now - r.created > 600000) {
        for (const p of [...r.members]) depart(p)
        continue
      }
      if (r.phase === 'count') {
        if (now < r.go) {
          if (frame % 10 === 0) publish(r)
          continue
        }
        r.phase = 'match'
        r.game = match(
          r.settings,
          Array.from({ length: 4 }, (_, i) => {
            const p = r.members.find((f) => f.seat === i)
            return p ? { name: p.name, kit: p.kit, bot: false } : null
          }),
        )
        publish(r)
        r.members.forEach(notify)
      }
      if (r.phase !== 'match') continue
      advance(
        r.game,
        r.game.players.map((_, i) => {
          const p = r.members.find((f) => f.seat === i)
          return p && now - p.last < 350 ? p.input : {}
        }),
      )
      if (frame % 2 === 0 || r.game.winner != null) {
        for (const p of r.members) send(p, 'frame', { game: r.game })
      }
      if (r.game.winner != null) {
        r.phase = 'end'
        r.created = now
        r.members.forEach((p) => {
          p.ready = false
          notify(p)
        })
        publish(r)
      }
    }
  }, 25)
  timer.unref()
  server.on('close', () => clearInterval(timer))
}
