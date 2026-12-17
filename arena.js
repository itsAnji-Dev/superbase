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
]
export function spawn(i) {
  return {
    x: 0,
    z: i ? -9 : 9,
    a: i ? Math.PI : 0,
    hp: 100,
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
  const s = (dt * 6) / Math.max(1, Math.hypot(x, z)),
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
    p.cool = i && m.bot ? 0.55 : 0.16
    p.flash = 0.1
    p.ammo--
    const x = q.x - p.x,
      z = q.z - p.z,
      b = Math.sin(p.a),
      c = Math.cos(p.a)
    if (
      x * b - z * c > 0 &&
      Math.abs(x * c + z * b) < 0.62 &&
      sight(m.map, p, q)
    ) {
      p.hit = 0.14
      q.hp -= i && m.bot ? 10 : 25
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
