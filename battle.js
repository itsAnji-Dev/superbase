import {
  spawn,
  move,
  eye,
  hitTest,
  clear,
  sight,
  pursuit,
  maps,
  basin,
} from './arena.js'

export const arenas = [
  'Copper Quay',
  'Frost Depot',
  'The Foundry',
  'Crosswind',
  'Cinder Basin',
]
export const modes = {
  duel: {
    label: 'Duel',
    seats: 2,
    goal: 3,
    hint: 'First to 3 eliminations. One opponent, no backup.',
  },
  team: {
    label: 'Team deathmatch',
    seats: 4,
    goal: 10,
    hint: 'Two squads of two. First team to 10 eliminations.',
  },
  ffa: {
    label: 'Free for all',
    seats: 4,
    goal: 7,
    hint: 'Four operators. No teams. First to 7 eliminations.',
  },
  point: {
    label: 'Hardpoint',
    seats: 4,
    goal: 40,
    hint: 'Hold the amber zone for 40 seconds. The zone moves every 24 seconds.',
  },
  flag: {
    label: 'Capture the flag',
    seats: 4,
    goal: 2,
    hint: 'Steal their flag and bring it to your base twice. Your flag must be home.',
  },
}
export const kits = [
  { name: 'M4A1', capacity: 24, damage: 25, cadence: 0.15 },
  { name: 'SCAR-L', capacity: 16, damage: 40, cadence: 0.27 },
]
export const bases = [
  [0, 10],
  [0, -10],
]
export const flagBases = (map) =>
  map === basin
    ? [
        [0, 42],
        [0, -42],
      ]
    : bases
export function config(data) {
  return {
    mode: Object.hasOwn(modes, data.mode) ? data.mode : 'duel',
    map: Number.isInteger(data.map) && maps[data.map] ? data.map : 0,
    level: [0, 1, 2].includes(data.level) ? data.level : 1,
  }
}
export function controls(k = {}) {
  const num = (v, limit) =>
    Number.isFinite(v) ? Math.max(-limit, Math.min(limit, v)) : 0
  return {
    a: num(k.a, 1e6),
    pitch: num(k.pitch, 1.3),
    slot: k.slot === 1 ? 1 : 0,
    x: num(k.x, 1),
    z: num(k.z, 1),
    run: k.run === true,
    lean: num(k.lean, 1),
    ads: k.ads === true,
    walk: k.walk === true,
    duck: k.duck === true,
    reload: k.reload === true,
    jump: k.jump === true,
    fire: k.fire === true,
  }
}
function deploy(i, team, agent, map) {
  const p = {
    ...spawn(i % 2),
    x: i < 2 ? 0 : i === 2 ? -3 : 3,
    z: (i % 2 ? -1 : 1) * (map === basin ? 40 : 9),
    team,
    alive: true,
    shield: 0,
    down: 0,
    kills: 0,
    deaths: 0,
    streak: 0,
    ammo: 24,
    mags: [24, 16],
    lastShot: 0,
    shot: 0,
    med: 0,
    bot: agent.bot,
    name: agent.name,
  }
  if (agent.kit === 1) {
    p.slot = 1
    p.ammo = 16
  }
  return p
}
export function match(options, people) {
  const { mode, map, level } = config(options)
  const players = Array.from({ length: modes[mode].seats }, (_, i) =>
    deploy(
      i,
      mode === 'ffa' ? i : i % 2,
      people[i] || { bot: true, name: ['Juno', 'Sable', 'Viper', 'Talon'][i] },
      map,
    ),
  )
  return {
    mode,
    map,
    level,
    players,
    teams: Array(mode === 'ffa' ? 4 : 2).fill(0),
    elapsed: 0,
    duration: map === basin ? 360 : mode === 'duel' ? 120 : 240,
    zone: [0, 0],
    owner: -1,
    flags: [-1, -1],
    feed: [],
    event: 0,
    packs:
      map === basin
        ? [
            [-29, 0, 0],
            [29, 0, 0],
          ]
        : [
            [-10, 0, 0],
            [10, 0, 0],
          ].map(([x, z, t]) => [x, clear(map, x, z) ? 0 : 3, t]),
  }
}
function event(m, text) {
  m.feed.unshift({ text, id: ++m.event, time: m.elapsed })
  m.feed.length = Math.min(4, m.feed.length)
}
const distance = (p, t) => Math.hypot(p.x - t[0], p.z - t[1])
const brain = new WeakMap()
function ai(m, p, idx) {
  const enemies = m.players.filter((o) => o.team !== p.team && o.alive)
  enemies.sort((a, b) => distance(p, [a.x, a.z]) - distance(p, [b.x, b.z]))
  const q = enemies.find((o) => sight(m.map, p, o)),
    op = q || enemies[0]
  const target = op ? [op.x, op.z] : [0, 0]
  let dest = target
  if (m.mode === 'point') dest = m.zone
  if (m.mode === 'flag') {
    const ours = m.flags[p.team],
      theirs = m.flags[1 - p.team]
    dest =
      theirs === idx
        ? flagBases(m.map)[p.team]
        : ours >= 0
          ? [m.players[ours].x, m.players[ours].z]
          : flagBases(m.map)[1 - p.team]
  }
  if (p.hp <= 30) {
    const pack = m.packs.find((t) => t[2] <= 0 && distance(p, t) < 6)
    if (pack) dest = pack
  }
  let b = brain.get(p)
  if (!b) {
    b = { next: 0, angle: p.a }
    brain.set(p, b)
  }
  const end = { x: dest[0], z: dest[1] }
  if (m.elapsed >= b.next) {
    b.next = m.elapsed + 0.22
    b.nextCell =
      m.map !== basin && sight(m.map, p, end) ? end : pursuit(m.map, p, end)
  }
  const goal = b.nextCell
  const look = q && eye(q)
  const a = q
    ? Math.atan2(look.x - p.x, p.z - look.z)
    : Math.atan2(goal.x - p.x, p.z - goal.z)
  const turn = Math.atan2(Math.sin(a - b.angle), Math.cos(a - b.angle))
  b.angle += Math.sign(turn) * Math.min(Math.abs(turn), 0.085 + 0.04 * m.level)
  const dx = goal.x - p.x,
    dz = goal.z - p.z,
    d = Math.hypot(dx, dz) || 1
  const forward = distance(p, dest) > (dest === target ? 5.5 : 0.75) ? 0.8 : 0
  const sway = q ? Math.sin(m.elapsed * 2 + idx) * 0.48 : 0
  return {
    run: !q && d > 0.7 && Math.abs(turn) < 0.32,
    duck: !!q && forward === 0 && Math.cos(m.elapsed * 1.5 + idx) > 0.68,
    a: b.angle + Math.sin(m.elapsed * 4 + idx) * [0.058, 0.022, 0.006][m.level],
    x: (forward * (dx * Math.cos(b.angle) + dz * Math.sin(b.angle))) / d + sway,
    z: (forward * (dx * Math.sin(b.angle) - dz * Math.cos(b.angle))) / d,
    fire: !!q && Math.abs(turn) < 0.12,
    pitch: q
      ? Math.atan2(look.y - eye(p).y - 0.18, Math.hypot(q.x - p.x, q.z - p.z))
      : 0,
    slot: p.slot,
  }
}
function eliminate(m, p, victim) {
  const v = m.players[victim]
  v.hp = 0
  v.down = 2.3
  v.alive = false
  v.deaths++
  v.streak = 0
  p.streak++
  p.kills++
  p.score++
  if (!['point', 'flag'].includes(m.mode)) m.teams[p.team]++
  m.flags.forEach((value, i) => {
    if (value === victim) m.flags[i] = -1
  })
  event(m, p.name + '  ▸  ' + v.name)
}
function gun(m, p, k, i, dt) {
  p.cool -= dt
  p.flash -= dt
  p.hit -= dt
  p.med -= dt
  p.shield -= dt
  if (p.reload > 0) {
    p.reload -= dt
    if (p.reload <= 0) p.mags[p.slot] = p.ammo = kits[p.slot].capacity
    return
  }
  if (!p.ammo || (k.reload && p.ammo < kits[p.slot].capacity)) {
    p.reload = 1.35
    return
  }
  if (!k.fire || p.cool > 0) return
  p.shield = 0
  p.ammo--
  p.mags[p.slot] = p.ammo
  p.shot++
  p.lastShot = m.elapsed
  p.flash = 0.08
  p.cool = p.bot ? [0.66, 0.43, 0.31][m.level] : kits[p.slot].cadence

  let at = -1,
    closest = 100,
    head = false
  for (const [j, q] of m.players.entries()) {
    if (i === j || !q.alive || p.team === q.team || q.shield > 0) continue
    const hit = hitTest(m.map, p, q)
    if (!hit || hit.depth > closest) continue
    at = j
    closest = hit.depth
    head = hit.head
  }
  if (at < 0) return
  p.hit = 0.17
  const victim = m.players[at]
  victim.hp -= p.bot
    ? [8, 12, 20][m.level]
    : Math.round(kits[p.slot].damage * (head ? 1.6 : 1))
  if (victim.hp <= 0) eliminate(m, p, at)
}
export function advance(m, inputs, dt = 0.025) {
  if (m.winner != null) return
  m.elapsed += dt
  for (const pack of m.packs) pack[2] = Math.max(0, pack[2] - dt)
  const commands = []
  for (const [i, p] of m.players.entries()) {
    if (!p.alive) {
      p.down -= dt
      if (p.down <= 0) {
        const fresh = deploy(i, p.team, { ...p, kit: p.slot }, m.map)
        Object.assign(p, fresh, {
          kills: p.kills,
          deaths: p.deaths,
          score: p.kills,
          shield: 1.2,
          shot: p.shot,
        })
        brain.delete(p)
      }
      continue
    }
    const k = (commands[i] = p.bot ? ai(m, p, i) : controls(inputs[i]))
    const old = p.slot
    move(m.map, p, k, dt)
    if (old !== p.slot) {
      p.ammo = p.mags[p.slot]
      p.reload = 0
    }
    for (const pack of m.packs)
      if (pack[2] <= 0 && p.hp < 100 && distance(p, pack) < 1.2) {
        p.hp = Math.min(100, p.hp + 45)
        p.med = 1
        pack[2] = 16
      }
  }
  for (const [i, p] of m.players.entries())
    if (p.alive && commands[i]) gun(m, p, commands[i], i, dt)
  if (m.mode === 'point') {
    m.zone = [
      [0, 0],
      [0, m.map === basin ? 28 : 8],
      [0, m.map === basin ? -28 : -8],
    ][Math.floor(m.elapsed / 24) % 3]
    const set = new Set(
      m.players
        .filter((p) => p.alive && distance(p, m.zone) < 2.75)
        .map((p) => p.team),
    )
    m.owner = set.size === 1 ? [...set][0] : set.size > 1 ? -2 : -1
    if (m.owner >= 0) m.teams[m.owner] += dt
  }
  if (m.mode === 'flag')
    for (const [i, p] of m.players.entries()) {
      if (!p.alive) continue
      const other = 1 - p.team
      if (m.flags[other] === -1 && distance(p, flagBases(m.map)[other]) < 1.5) {
        m.flags[other] = i
        event(m, p.name + ' took the flag')
      }
      if (
        m.flags[p.team] === -1 &&
        m.flags[other] === i &&
        distance(p, flagBases(m.map)[p.team]) < 1.5
      ) {
        m.flags[other] = -1
        m.teams[p.team]++
        event(m, p.name + ' captured the flag')
      }
    }
  const high = Math.max(...m.teams)
  if (high >= modes[m.mode].goal || m.elapsed >= m.duration)
    m.winner =
      m.teams.filter((x) => Math.floor(x) === Math.floor(high)).length === 1
        ? m.teams.indexOf(high)
        : -1
}
