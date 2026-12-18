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
    vx: 0,
    vz: 0,
    low: 0,
    skid: 0,
    sprint: 0,
    land: 0,
    rest: 0,
    jumpHeld: 0,
    lean: 0,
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
// The camera, muzzle trace and target volumes use the same posture in every mode.
export function eye(p, fraction = 1) {
  const side = (p.lean || 0) * 0.34 * fraction
  const height =
    1.53 -
    0.44 * (p.low ?? Number(!!p.duck)) -
    0.4 * (p.skid || 0) -
    0.09 * (p.sprint || 0) -
    0.085 * (p.land || 0) -
    0.06 * Math.abs(p.lean || 0)
  return {
    x: p.x + Math.cos(p.a) * side,
    z: p.z + Math.sin(p.a) * side,
    y: p.y + height,
  }
}
export function hitTest(map, p, q) {
  const src = eye(p),
    head = eye(q),
    b = Math.sin(p.a),
    c = Math.cos(p.a)
  const depth = (q.x - src.x) * b - (q.z - src.z) * c
  if (depth <= 0) return
  const y = src.y + Math.tan(p.pitch) * depth - q.y
  if (y < 0 || y > head.y - q.y + 0.23) return
  const upper = y > head.y - q.y + 0.025
  const target = eye(
    q,
    Math.min(1, Math.max(0, (y - 0.45) / (head.y - q.y - 0.45))),
  )
  const x = target.x - src.x,
    z = target.z - src.z
  if (
    Math.abs(x * c + z * b) > (upper ? 0.22 : 0.36) ||
    !sight(map, src, target)
  )
    return
  return { depth, head: upper }
}
const approach = (a, b, delta) =>
  a + Math.sign(b - a) * Math.min(Math.abs(b - a), delta)
export function move(map, p, k, dt) {
  // The client predicts the same short steps the server uses.
  if (dt > 0.02501) {
    const n = Math.ceil(Math.min(dt, 0.15) / 0.025)
    for (let i = 0; i < n; i++) move(map, p, k, Math.min(dt, 0.15) / n)
    return
  }
  const x = Number.isFinite(k.x) ? Math.max(-1, Math.min(1, k.x)) : 0,
    z = Number.isFinite(k.z) ? Math.max(-1, Math.min(1, k.z)) : 0,
    norm = Math.max(1, Math.hypot(x, z))
  if (Number.isFinite(k.a)) p.a = k.a % (Math.PI * 2)
  p.pitch = Number.isFinite(k.pitch)
    ? Math.max(-1.3, Math.min(1.3, k.pitch))
    : 0
  if ((k.slot === 0 || k.slot === 1) && p.slot !== k.slot) {
    p.slot = k.slot
    p.cool = 0.38
  }
  const c = Math.cos(p.a),
    b = Math.sin(p.a),
    speed = Math.hypot(p.vx, p.vz)
  const lean = Number.isFinite(k.lean) ? Math.max(-1, Math.min(1, k.lean)) : 0
  p.land = Math.max(0, p.land - dt * 4.7)
  p.rest = Math.max(0, p.rest - dt)
  const sprinting =
    k.run &&
    z > 0.48 &&
    !k.duck &&
    !k.ads &&
    !k.fire &&
    !lean &&
    !p.slide &&
    !(p.reload > 0)
  if (k.duck && !p.duck && !p.y && !p.rest && p.sprint > 0.5 && speed > 3.65) {
    p.slide = 0.69
    p.rest = 1.08
  }
  p.sprint = approach(p.sprint, sprinting ? 1 : 0, dt * 6.5)
  p.duck = !!k.duck
  if (k.jump && !p.jumpHeld && !p.y && !p.duck && !p.slide && p.land < 0.22) {
    p.vy = 3.65
  }
  p.jumpHeld = k.jump ? 1 : 0
  if (p.y > 0 || p.vy > 0) {
    p.y += p.vy * dt - 6.4 * dt * dt
    p.vy -= 12.8 * dt
    if (p.y <= 0) {
      p.vy = p.y = 0
      p.land = 1
    }
  }
  p.low = approach(p.low, !p.y && (p.duck || p.slide > 0.06) ? 1 : 0, dt * 5.8)
  p.skid = approach(p.skid, p.slide > 0.115 ? 1 : 0, dt * 7.5)
  let dx, dz
  if (p.slide > 0) {
    // Carry momentum along the entry direction even if the player turns.
    const next = Math.max(0, speed - dt * 5.7) / Math.max(0.01, speed)
    p.vx *= next
    p.vz *= next
    p.slide = Math.max(0, p.slide - dt)
  } else {
    const forward = p.duck
        ? 1.13
        : k.walk || k.ads
          ? 1.58
          : sprinting
            ? 5.25
            : z < 0
              ? 2.12
              : 3.05,
      lateral = p.duck ? 0.94 : k.walk || k.ads ? 1.24 : sprinting ? 2.65 : 1.86
    dx = (x * c * lateral + z * b * forward) / norm - p.vx
    dz = (x * b * lateral - z * c * forward) / norm - p.vz
    const accel = p.y ? 3.7 : !x && !z ? 26 : sprinting ? 17 : 22
    const t = Math.min(1, (dt * accel) / (Math.hypot(dx, dz) || 1))
    p.vx += dx * t
    p.vz += dz * t
  }
  const u = p.x + p.vx * dt,
    v = p.z + p.vz * dt
  if (clear(map, u, p.z)) p.x = u
  else p.vx = 0
  if (clear(map, p.x, v)) p.z = v
  else p.vz = 0
  if (p.slide && Math.hypot(p.vx, p.vz) < 1.05) p.slide = 0
  p.lean = approach(p.lean, p.y || p.slide || sprinting ? 0 : lean, dt * 6.3)
  while (Math.abs(p.lean) > 0.001 && !clear(map, eye(p).x, eye(p).z, 0.13))
    p.lean = approach(p.lean, 0, 0.08)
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
    if (hitTest(m.map, p, q)) {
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
