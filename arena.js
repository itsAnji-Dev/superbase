// Coordinates are metres on the XZ plane. Yaw zero faces north.
export const maps = [
  [
    [-6, -4, 5, 2],
    [6, 4, 5, 2],
    [-5, 5, 2, 4],
    [5, -5, 2, 4],
    [-9, 1, 2, 2],
    [9, -1, 2, 2],
  ],
  [
    [-4, 0, 3, 9],
    [4, 0, 3, 9],
    [-8, 7, 5, 2],
    [8, -7, 5, 2],
    [-9, -5, 2, 3],
    [9, 5, 2, 3],
  ],
  [
    [0, -4, 4, 2],
    [0, 4, 4, 2],
    [7, 0, 2, 7],
    [-7, 0, 2, 7],
    [-6, 8, 4, 2],
    [6, -8, 4, 2],
  ],
  [
    [-6, -4, 7, 2],
    [6, 4, 7, 2],
    [-6, 4, 2, 6],
    [6, -4, 2, 6],
    [-1, 5, 2, 2],
    [1, -5, 2, 2],
  ],
]
export function spawn(i) {
  return {
    x: 0,
    z: i ? -9 : 9,
    a: i ? Math.PI : 0,
    hp: 100,
    y: 0,
    vy: 0,
    pitch: 0,
    duck: false,
    slide: 0,
    slot: 0,
    score: 0,
    cool: 0,
    ammo: 16,
    reload: 0,
    flash: 0,
    hit: 0,
  }
}
export function clear(map, x, z, r = 0.45) {
  return (
    Math.max(Math.abs(x), Math.abs(z)) < 12 - r &&
    maps[map].every(
      ([u, v, w, d]) =>
        Math.abs(x - u) > w / 2 + r || Math.abs(z - v) > d / 2 + r,
    )
  )
}
export function sight(map, p, q) {
  const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 6)
  for (let i = 1; i < n; i++)
    if (
      !clear(map, p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n, 0)
    )
      return false
  return true
}
export function move(map, p, k, dt) {
  const x = Number.isFinite(k.x) ? k.x : 0,
    z = Number.isFinite(k.z) ? k.z : 0
  if (Number.isFinite(k.a)) p.a = k.a % (2 * Math.PI)
  p.pitch = Number.isFinite(k.pitch)
    ? Math.max(-1.3, Math.min(1.3, k.pitch))
    : 0
  if (k.jump && !p.y && !p.duck) p.vy = 5
  p.vy -= 14 * dt
  p.y = Math.max(0, p.y + p.vy * dt)
  if (!p.y) p.vy = 0
  if (k.duck && !p.duck && k.run) p.slide = 0.42
  p.slide = Math.max(0, p.slide - dt)
  p.duck = !!k.duck
  if ((k.slot === 0 || k.slot === 1) && p.slot !== k.slot) {
    p.slot = k.slot
    p.cool = 0.38
  }
  const s =
      (dt * (p.slide ? 8 : p.duck ? 2 : k.run ? 6.8 : 4.2)) /
      Math.max(1, Math.hypot(x, z)),
    c = Math.cos(p.a),
    b = Math.sin(p.a)
  const u = p.x + (x * c + z * b) * s,
    v = p.z + (x * b - z * c) * s
  if (clear(map, u, p.z)) p.x = u
  if (clear(map, p.x, v)) p.z = v
}
export function tick(m, inputs, dt) {
  if (m.winner != null) return
  for (const [i, p] of m.players.entries()) {
    const k = inputs[i],
      q = m.players[1 - i]
    move(m.map, p, k, dt)
    p.cool -= dt
    p.hit -= dt
    p.flash -= dt
    if (p.reload > 0) {
      p.reload -= dt
      if (p.reload <= 0) p.ammo = 16
      continue
    }
    if ((k.reload && p.ammo < 16) || !p.ammo) {
      p.reload = 1.1
      continue
    }
    if (!k.fire || p.cool > 0) continue
    p.cool = i && m.bot ? 0.55 : p.slot ? 0.31 : 0.16
    p.flash = 0.1
    p.ammo--
    const x = q.x - p.x,
      z = q.z - p.z,
      b = Math.sin(p.a),
      c = Math.cos(p.a)
    if (
      x * b - z * c > 0 &&
      Math.abs(
        p.y +
          (p.duck ? 1 : 1.5) +
          Math.tan(p.pitch) * Math.hypot(x, z) -
          q.y -
          (q.duck ? 0.68 : 1),
      ) < (q.duck ? 0.7 : 1) &&
      Math.abs(x * c + z * b) < 0.56 &&
      sight(m.map, p, q)
    ) {
      p.hit = 0.14
      q.hp -= i && m.bot ? 10 : p.slot ? 40 : 25
      if (q.hp <= 0) {
        if (++p.score >= 3) {
          m.winner = i
          return
        }
        Object.assign(q, spawn(1 - i), { score: q.score, cool: 1 })
        Object.assign(p, spawn(i), { score: p.score, cool: 1 })
        break
      }
    }
  }
}

// Find the next free cell toward a clear firing lane, respecting body width.
export function pursuit(map, q, p) {
  const start = { x: Math.round(q.x), z: Math.round(q.z) }
  const open = [start],
    visited = new Set()
  for (const c of open) {
    if (c.first && sight(map, c, p)) return c.first
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = c.x + u,
        z = c.z + v,
        id = x * 32 + z
      if (visited.has(id) || !clear(map, x, z)) continue
      visited.add(id)
      open.push({ x, z, first: c.first || { x, z } })
    }
  }
  return p
}
