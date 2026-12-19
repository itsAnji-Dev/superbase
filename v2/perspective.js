import { reloadPose } from './locomotion.js'
import * as T from './three-local.js'
import { clear, eye, hitTest } from './arena.js'
const limit = (v, n) => Math.max(-n, Math.min(v, n))
const blend = (a, b, t) => a + (b - a) * t
const up = new T.Vector3(0, 1, 0)
export function perspective(camera, gun) {
  let state = null
  let elapsed = 0,
    phase = 0
  function reset() {
    state = null
  }
  function follow(
    m,
    player,
    view,
    dt,
    { aim, pitch, ads, slot, third, fov, motion = 1 },
  ) {
    const p = {
      ...player,
      ...view,
      a: aim,
      pitch,
      flash: player.flash,
      reload: player.reload,
      shot: player.shot,
    }
    const origin = eye(p)
    const dead = p.alive === false
    const s = (state ??= {
      x: p.x,
      z: p.z,
      aim,
      pitch,
      speed: 0,
      roll: 0,
      sway: 0,
      nod: 0,
      travel: 0,
      land: 0,
      sprint: 0,
      base: origin.y - p.y,
      lean: 0,
      skid: 0,
      air: 0,
      shoulder: 0,
      over: 0,
    })
    const ease = (key, target, rate = 15) =>
      (s[key] = blend(s[key], target, 1 - Math.exp(-dt * rate)))
    const distance = Math.hypot(p.x - s.x, p.z - s.z)
    const velocity = Math.hypot(p.vx ?? 0, p.vz ?? 0)
    const side = (p.vx || 0) * Math.cos(aim) + (p.vz || 0) * Math.sin(aim)
    const sprint = ease(
      'sprint',
      (p.sprint || 0) * Math.min(1, velocity / 4) * (1 - ads),
      10,
    )
    const lean = ease('lean', p.lean || 0, 22),
      skid = ease('skid', p.skid || 0, 20)
    const step = ease(
      'travel',
      p.y || p.slide ? 0 : Math.min(1, velocity / 1.6),
      15,
    )
    const land = ease('land', p.land || 0, 20),
      air = ease('air', limit(p.vy / 4, 1), 13)
    const sideways = ease('roll', limit(side / 2, 1), 9)
    const drag = ease(
      'sway',
      limit(Math.sin(aim - s.aim) / Math.max(0.001, dt), 4),
      11,
    )
    const nod = ease(
      'nod',
      limit((pitch - s.pitch) / Math.max(0.001, dt), 3),
      10,
    )
    elapsed += dt
    if (!p.y && !p.slide && distance < 1)
      phase +=
        (distance * Math.PI * 2) /
        (1.17 + 0.138 * velocity + 0.43 * sprint - 0.4 * (p.low || 0))
    const swing = motion * Math.sin(phase) * step,
      bounce = motion * Math.cos(2 * phase) * step
    const adsFree = 1 - ads
    const breath = motion * Math.sin(elapsed * 2.48)
    const eyeY = ease('base', origin.y - p.y, 24)
    const roll =
      lean * 0.143 + motion * (skid * 0.08 + 0.013 * sideways) + 0.004 * swing
    camera.fov = fov - 24 * ads + 3.8 * sprint * motion
    camera.updateProjectionMatrix()
    camera.position.set(
      origin.x,
      p.y +
        (dead
          ? 0.56
          : eyeY +
            adsFree *
              (0.003 * breath - 0.011 * bounce - 0.012 * sprint * bounce)),
      origin.z,
    )
    camera.rotation.set(pitch, -aim, dead ? 0 : roll, 'YXZ')
    Object.assign(s, { x: p.x, z: p.z, pitch, aim })
    const kick = Math.max(0, p.flash)
    const {
      tilt: reload,
      lock,
      bolt,
    } = reloadPose(Math.max(0, p.reload) / (m.mode ? 1.35 : 1.1))
    gun.position.set(
      Math.min(0.084, camera.aspect * 0.068) * adsFree +
        adsFree *
          (0.008 * swing - 0.005 * sideways - 0.003 * drag - 0.038 * sprint),
      -0.154 +
        (slot ? 0.0214 : 0.0293) * ads +
        adsFree *
          (0.002 * breath -
            0.006 * bounce -
            0.007 * sprint * bounce -
            0.008 * nod -
            0.011 * air -
            0.009 * sprint -
            0.018 * land) +
        0.09 * reload +
        0.014 * lock,
      -0.302 +
        0.015 * ads +
        0.19 * kick -
        0.025 * sprint +
        0.012 * land -
        0.09 * reload +
        0.015 * bolt,
    )
    gun.rotation.set(
      0.32 * kick -
        (-0.1 * reload + 0.04 * bolt) +
        adsFree *
          (0.014 -
            0.09 * sprint -
            0.039 * air +
            0.011 * bounce -
            0.055 * land -
            0.014 * nod),
      adsFree * (0.069 + 0.425 * sprint + 0.015 * swing + 0.019 * drag),
      adsFree *
        (0.023 -
          0.29 * sprint -
          0.08 * lean -
          0.105 * skid +
          0.022 * swing -
          0.024 * sideways -
          0.016 * drag) -
        0.49 * reload,
    )
    // Sweep the shoulder camera from the player's eye to avoid looking through cover.
    // Scope always uses the actual line of fire.
    if (!third || ads > 0.18 || dead) {
      s.shoulder = 0
      return null
    }
    const start = camera.position.clone()
    const forward = camera.getWorldDirection(new T.Vector3())
    const right = forward.clone().cross(up).normalize()
    const boom = forward
      .clone()
      .multiplyScalar(-2.72)
      .addScaledVector(right, Math.min(0.94, camera.aspect * 0.86))
      .addScaledVector(up, 0.39 - p.y * 0.53)
    let space = 0
    for (let n = 1; n <= 32; n++) {
      const k = n / 32
      if (
        !clear(m.map, start.x + boom.x * k, start.z + boom.z * k, 0.21) ||
        start.y + boom.y * k < 0.15
      )
        break
      space = k
    }
    s.shoulder = Math.min(space, s.shoulder + dt * 5)
    if (s.shoulder < 0.32) return null
    camera.position.addScaledVector(boom, s.shoulder)
    let depth = 12
    for (const q of m.players) {
      if (q === player || q.alive === false) continue
      const hit = hitTest(m.map, p, q)
      if (hit) depth = Math.min(depth, Math.max(1, hit.depth / Math.cos(pitch)))
    }
    camera.lookAt(start.addScaledVector(forward, depth))
    camera.rotateZ(roll * 0.38)
    camera.projectionMatrix.elements[9] -= 0.16
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    return p
  }
  return { reset, follow }
}
