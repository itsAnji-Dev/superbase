import * as T from './three-local.js'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x, a, b) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const vec = (x, y, z) => new T.Vector3(x, y, z)
const quat = () => new T.Quaternion()
const pos = (o) => o.getWorldPosition(vec())
const rot = (o) => o.getWorldQuaternion(quat())
const turn = (x, y, z) => quat().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
const tau = 2 * Math.PI

function orient(bone, q) {
  bone.quaternion.copy(rot(bone.parent).invert().multiply(q))
  bone.updateWorldMatrix(false, false)
}

// Solve thigh/shin or upper arm/forearm in the plane containing the pole.
// Preserve the ankle or wrist angle independently of the elbow or knee.
function limb(a, b, end, goal, pole, endRotation) {
  const start = pos(a),
    joint = pos(b),
    tip = pos(end)
  const l = start.distanceTo(joint),
    m = joint.distanceTo(tip)
  const dir = goal.clone().sub(start)
  const d = clamp(dir.length(), Math.abs(l - m) + 0.002, l + m - 0.001)
  dir.normalize()
  const along = (d * d + l * l - m * m) / (2 * d)
  const across = Math.sqrt(Math.max(0, l * l - along * along))
  pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  const elbow = start
    .clone()
    .addScaledVector(dir, along)
    .addScaledVector(pole, across)
  const swing = quat().setFromUnitVectors(
    joint.sub(start).normalize(),
    elbow.clone().sub(start).normalize(),
  )
  orient(a, swing.multiply(rot(a)))
  const hinge = pos(b)
  orient(
    b,
    quat()
      .setFromUnitVectors(
        pos(end).sub(hinge).normalize(),
        goal.clone().sub(hinge).normalize(),
      )
      .multiply(rot(b)),
  )
  orient(end, endRotation)
}

// Phase zero is the left boot's contact. Offsets and cycle travel (metres)
// are measured from the retargeted leg tracks, not the source clip length.
const gait = {
  walk_F: [0.06, 1.25, 0.135],
  walk_B: [0.94, 0.76, 0.128],
  walk_L: [0.02, 0.71, 0.13],
  walk_R: [0.1, 0.685, 0.13],
  jog_F: [0, 1.53, 0.181],
  jog_B: [0.96, 1.08, 0.157],
  run_F: [0.89, 2.36, 0.16],
  crouch_F: [0.06, 0.765, 0.145],
  crouch_B: [0.96, 0.61, 0.155],
  crouch_L: [0.04, 0.72, 0.126],
  crouch_R: [0.08, 0.74, 0.126],
}
export function reloadPose(remaining) {
  const t = clamp(1 - remaining)
  const pulse = (a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d))
  return {
    tilt: pulse(0, 0.22, 0.74, 1),
    reach: pulse(0.03, 0.2, 0.72, 0.95),
    drop: pulse(0.22, 0.43, 0.51, 0.695),
    bolt: pulse(0.745, 0.825, 0.86, 0.956),
    lock: pulse(0.665, 0.713, 0.713, 0.79),
  }
}
// Build a local frame from the actual palm. The two wrists have different bind axes.
function palmFrame(forward, up) {
  const z = forward.normalize(),
    x = up.cross(z).normalize()
  return quat().setFromRotationMatrix(
    new T.Matrix4().makeBasis(x, z.clone().cross(x), z),
  )
}

function fitGlove(joints, sign) {
  const left = sign > 0,
    key = left ? 'LeftHand' : 'RightHand',
    wrist = joints[key]
  const joint = (name, n) => joints[key + name + n]
  const knuckle = pos(joint('Middle', 1))
  const forward = knuckle.clone().sub(pos(wrist))
  const across = pos(joint('Index', 1)).sub(pos(joint('Pinky', 1)))
  const src = palmFrame(forward.clone(), across)
  const incline = left ? 0.21 : 0.33
  const dst = palmFrame(
    vec(-sign * (left ? 0.27 : 0.29), left ? 0.32 : 0.155, 1),
    vec(0, 1, incline),
  )
  const delta = dst.multiply(src.invert())
  const orientation = delta.clone().multiply(rot(wrist))
  const anchor = left ? vec(0.031, -0.056, 0.243) : vec(-0.03, -0.072, -0.067)
  const point = anchor.sub(forward.applyQuaternion(delta))
  // Bake joint rotations once in the weapon's frame. Leave the index alongside the receiver.
  orient(wrist, orientation)
  for (const digit of ['Middle', 'Pinky', 'Ring', 'Index', 'Thumb']) {
    const path =
      digit === 'Thumb'
        ? [
            [-sign * 0.7, 0.72, -0.2],
            [-sign, 0.2, 0.3],
            [-sign * 0.4, -0.13, 1],
          ]
        : digit === 'Index' && !left
          ? [
              [0.12, 0.37, 1],
              [0.22, 0.06, 1],
              [0.17, -0.26, 1],
            ]
          : [
              [-sign * 0.3, -incline * 0.75, 1],
              [-sign, 0.02, -0.1],
              [-sign * 0.27, incline, -1],
            ]
    path.forEach(([x, y, z], i) => {
      const bone = joint(digit, i + 1),
        child = joint(digit, i + 2)
      const current = pos(child).sub(pos(bone)).normalize()
      orient(
        bone,
        quat()
          .setFromUnitVectors(current, vec(x, y, z).normalize())
          .multiply(rot(bone)),
      )
    })
  }
  return { orientation, point }
}

export function operator(bot, model, clips, rifle, alternate) {
  const joints = {}
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      if (o.material.map) {
        // Preserve fabric detail when the sun is behind the operator.
        o.material.emissiveMap = o.material.map
        o.material.emissive.setRGB(0.125, 0.136, 0.145)
      }
      o.frustumCulled = false
    }
    if (o.name.startsWith('mixamorig'))
      joints[o.name.slice(9).split('_')[0]] = o
  })
  bot.add(model)
  const mixer = new T.AnimationMixer(model)
  const source = (name) => clips.find((c) => c.name === name)
  mixer.clipAction(source('aim_idle')).play()
  mixer.update(0.1)
  const spine = joints.Spine,
    hips = joints.Hips,
    head = joints.Head
  const reference = rot(bot).invert().multiply(rot(spine))
  const rest = new Map()
  spine.traverse((b) => {
    if (b.isBone) rest.set(b, b.quaternion.clone())
  })
  mixer.stopAllAction()
  const tracks = {}
  for (const clip of clips) {
    const key = clip.name.replace('mocap_', '').split('@')[0]
    if (!gait[key] && !['aim_idle', 'jump_start', 'slide_loop'].includes(key))
      continue
    const lower = new T.AnimationClip(
      key,
      clip.duration,
      clip.tracks.filter((t) => /Hips|Leg|Foot|Toe/.test(t.name)),
    )
    const action = mixer.clipAction(lower).play()
    action.paused = true
    action.weight = 0
    tracks[key] = action
  }
  const gun = new T.Group()
  const held = rifle.clone()
  held.traverse((o) => {
    if (o.name.includes('SpareMagazine')) o.visible = false
    if (o.isMesh) o.castShadow = true
  })
  const mag = held.getObjectByName('Magazine')
  const magHome = mag?.position.clone()
  held.scale.setScalar(0.44)
  held.rotation.y = Math.PI
  gun.add(held)
  const scar = alternate?.clone()
  const scarMag = scar?.getObjectByName('MagazineGeometry')
  const scarHome = scarMag?.position.clone()
  if (scar) {
    gun.add(scar)
    const mount = held.getObjectByName('Foregrip')
    mount.updateWorldMatrix(true, false)
    const handle = mount.clone()
    mount.matrixWorld.decompose(
      handle.position,
      handle.quaternion,
      handle.scale,
    )
    gun.add(handle)
    mount.visible = false
  }
  bot.add(gun)
  const fire = new T.PointLight(0xffa654, 0, 2.2)
  fire.position.set(0, 0.025, 0.67)
  gun.add(fire)
  const feet = [1, -1].map((sign) => {
    const k = sign === 1 ? 'Left' : 'Right'
    return {
      sign,
      a: joints[k + 'UpLeg'],
      b: joints[k + 'Leg'],
      end: joints[k + 'Foot'],
      toe: joints[k + 'ToeBase'],
      anchor: null,
    }
  })
  // Capture both sole orientations at mid-stance on the retargeted rig.
  tracks.walk_F.weight = 1
  const legPose = new Map()
  for (const leg of feet) {
    tracks.walk_F.time =
      tracks.walk_F.getClip().duration * (leg.sign === 1 ? 0.26 : 0.76)
    mixer.update(0)
    leg.flat = rot(bot).invert().multiply(rot(leg.end))
    for (const bone of [leg.a, leg.b, leg.end])
      legPose.set(bone, bone.quaternion.clone())
  }
  tracks.walk_F.weight = 0
  const hands = feet.map(({ sign }) => {
    const k = sign === 1 ? 'Left' : 'Right'
    return {
      sign,
      a: joints[k + 'Arm'],
      b: joints[k + 'ForeArm'],
      end: joints[k + 'Hand'],
      reach:
        pos(joints[k + 'Arm']).distanceTo(pos(joints[k + 'ForeArm'])) +
        pos(joints[k + 'ForeArm']).distanceTo(pos(joints[k + 'Hand'])) -
        0.005,
      ...fitGlove(joints, sign),
    }
  })
  for (const [bone, q] of rest)
    if (bone.name.includes('Hand')) q.copy(bone.quaternion)
  // A soft contact shadow stays visible on devices without shadow maps.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d'),
    fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, 'rgba(17,12,8,0.76)')
  fade.addColorStop(0.6, 'rgba(17,12,8,0.26)')
  fade.addColorStop(1, 'rgba(17,12,8,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  bot.add(shadow)
  let pelvis = 0
  const previous = vec()
  let phase = 0,
    clock = 0,
    moving = 0,
    ground = 0,
    speed = 0,
    low = 0,
    slide = 0,
    lean = 0,
    sprint = 0,
    pitch = 0,
    side = 0,
    land = 0
  let direction = 0,
    first = true,
    fireKick = 0,
    oldShot = 0,
    oldYaw = 0,
    twist = 0
  const weights = {}
  function pose(p, dt, reset = false, lobby = false) {
    dt = clamp(dt, 0.0001, 0.1)
    first = first || reset
    const follow = (v, to, rate = 16) =>
      first ? to : to + (v - to) * Math.exp(-rate * dt)
    const delta = bot.position.clone().sub(previous)
    const distance = first ? 0 : Math.hypot(delta.x, delta.z)
    previous.copy(bot.position)
    const yaw = p.a || 0
    const ca = Math.cos(yaw),
      sa = Math.sin(yaw)
    const vx = p.vx ?? delta.x / dt,
      vz = p.vz ?? delta.z / dt
    const fwd = vx * sa - vz * ca,
      strafe = vx * ca + vz * sa
    const velocity = Math.hypot(vx, vz)
    const yawChange = first
      ? 0
      : Math.atan2(Math.sin(yaw - oldYaw), Math.cos(yaw - oldYaw))
    oldYaw = yaw
    twist = follow(twist, clamp(yawChange / dt, -4, 4) * 0.043, 10)
    clock += dt
    speed = follow(speed, velocity, 18)
    ground = follow(ground, p.y > 0.002 ? 0 : 1, 25)

    low = follow(low, p.low ?? +!!p.duck, 26)
    slide = follow(slide, p.skid ?? 0, 24)
    lean = follow(lean, p.lean || 0, 24)
    sprint = follow(sprint, (p.sprint || 0) * smooth(speed, 2.6, 4.9), 13)
    land = follow(land, p.land || 0, 25)
    pitch = follow(pitch, clamp(p.pitch || 0, -1.05, 1.05), 22)
    side = follow(side, clamp(strafe / 2, -1, 1), 11)
    moving = follow(moving, smooth(velocity, 0.02, 0.43), 16)
    if (velocity > 0.1 && !p.slide) direction = Math.atan2(strafe, fwd)
    const lateral = Math.sin(direction),
      forward = Math.cos(direction)
    const x = Math.abs(lateral),
      z = Math.abs(forward),
      sum = x * x + z * z
    const horizontal = lateral > 0 ? 'R' : 'L',
      vertical = forward < 0 ? 'B' : 'F'
    const next = {}
    const jog = smooth(speed, 1.6, 2.65),
      run = vertical === 'F' ? smooth(speed, 2.86, 4.62) : 0
    next['walk_' + horizontal] = ((x * x) / sum) * (1 - low)
    next['crouch_' + horizontal] = ((x * x) / sum) * low
    next['walk_' + vertical] = ((z * z) / sum) * (1 - jog) * (1 - low)
    next['jog_' + vertical] = ((z * z) / sum) * jog * (1 - run) * (1 - low)
    next.run_F = ((z * z) / sum) * run * (1 - low)
    next['crouch_' + vertical] = ((z * z) / sum) * low
    let stride = 0,
      lift = 0
    for (const id in gait) {
      const w = (weights[id] = follow(weights[id] || 0, next[id] || 0, 17))
      stride += gait[id][1] * w
      lift += gait[id][2] * w
    }
    phase =
      (phase +
        Math.min(0.27, distance / Math.max(0.55, stride)) *
          ground *
          (1 - slide)) %
      1
    const wave = Math.sin(tau * phase)
    const step = (id, weight, t) => {
      const a = tracks[id]
      a.weight = weight < 0.0001 ? 0 : weight
      a.time = t * a.getClip().duration
    }
    const planted = ground * (1 - slide)
    for (const id in gait)
      step(id, weights[id] * moving * planted, (phase + gait[id][0]) % 1)
    step('aim_idle', (1 - moving) * planted, clock % 1)
    step(
      'jump_start',
      1 - ground,
      0.17 + 0.67 * clamp((3.65 - (p.vy || 0)) / 7.3),
    )
    step(
      'slide_loop',
      slide * ground,
      0.18 + 0.64 * clamp(1 - (p.slide || 0) / 0.69),
    )
    model.position.set(0, 0, 0)
    // Restore last frame's sampled rotations. Three skips unchanged keys.
    for (const [bone, q] of legPose) bone.quaternion.copy(q)
    mixer.update(0)
    for (const [bone, q] of legPose) q.copy(bone.quaternion)
    for (const [bone, q] of rest) bone.quaternion.copy(q)
    bot.updateMatrixWorld(true)
    const basis = rot(bot),
      local = (x, y, z) => vec(x, y, z).applyQuaternion(basis)
    shadow.position.set(0, 0.017 - bot.position.y, 0.015 + 0.24 * slide)
    shadow.material.opacity = 0.86 / (1 + bot.position.y * 3)
    shadow.scale.set(1.17 + low * 0.2, 1.18 + slide * 0.93, 1)
    const hipHeight = pos(hips).y - bot.position.y
    pelvis = follow(pelvis, hipHeight, 24)
    const easeHip = clamp(pelvis - hipHeight, -0.034, 0.034) * planted * moving
    const down = planted * (0.34 * low + 0.104 * land)
    const across = -0.097 * lean - 0.026 * side
    const y =
      easeHip +
      planted * (0.04 * (1 - moving) - moving * lift) +
      slide * 0.189 -
      down
    model.position.set(across, y, planted * (-0.12 * low - 0.055 * land))
    model.updateMatrixWorld(true)
    for (const leg of feet) {
      const ankle = pos(leg.end),
        toe = pos(leg.toe),
        goal = ankle.clone()
      const normalHeight =
        0.115 + (Math.max(0.115, 0.054 + ankle.y - toe.y) - 0.115) * moving
      const floor = bot.position.y + normalHeight
      goal.y += down - easeHip
      goal.addScaledVector(local(1, 0, 0), -across * planted)
      const idle = planted * (1 - moving)
      const center = bot.localToWorld(
        vec(
          leg.sign * ((lobby ? 0.225 : 0.2) + low * 0.035),
          normalHeight,
          leg.sign * (lobby ? 0.11 : 0.17) - 0.065,
        ),
      )
      goal.lerp(center, idle)
      goal.addScaledVector(local(0, 0, 1), planted * 0.13 * low)
      const support = planted * smooth(ground, 0.68, 1)
      goal.y += Math.max(0, floor - goal.y) * ground
      // Slide on the leading heel with the trailing knee folded outward.
      if (leg.sign < 0)
        goal.y += (bot.position.y + 0.127 - goal.y) * slide * ground
      if (
        first ||
        support < 0.85 ||
        goal.y > floor + 0.046 ||
        Math.abs(yawChange) > 0.15
      )
        leg.anchor = null
      else if (!leg.anchor) leg.anchor = goal.clone()
      if (leg.anchor) {
        const off = leg.anchor.clone().sub(goal)
        off.y = 0
        if (off.length() > 0.12) leg.anchor = goal.clone()
        else goal.addScaledVector(off, 1 - smooth(off.length(), 0.045, 0.12))
      }
      const pole = local(leg.sign * (0.16 + 0.38 * low), 0, 1)
      const natural = pos(leg.b).sub(pos(leg.a)).normalize()
      pole.lerp(natural, 1 - support * (0.72 + 0.24 * low))
      const foot = rot(leg.end)
      if (idle > 0.01) {
        const flat = basis
          .clone()
          .multiply(turn(0, leg.sign * 0.15, 0))
          .multiply(leg.flat)
        foot.slerp(flat, idle)
      }
      limb(leg.a, leg.b, leg.end, goal, pole, foot)
    }
    if ((p.shot ?? 0) !== oldShot || p.flash > 0.064) fireKick = 1
    oldShot = p.shot ?? 0
    fireKick *= Math.exp(-dt * 17)
    const reload = p.reload > 0 ? Math.sin(Math.PI * clamp(p.reload / 1.35)) : 0
    const sway = Math.sin(clock * 2.55)
    const weight = planted * moving
    const roll =
      lean * 0.415 +
      side * 0.07 +
      twist * 0.35 +
      wave * 0.032 * weight +
      0.094 * slide
    const bend =
      0.16 * sprint +
      0.14 * low +
      0.12 * land -
      0.35 * slide -
      0.47 * pitch +
      0.012 * sway -
      0.037 * fireKick
    const torso = turn(
      lobby ? -0.065 + 0.006 * sway : bend,
      (lobby ? -0.29 : -0.16) + twist + (0.05 + 0.059 * sprint) * wave * weight,
      roll,
    )
    orient(spine, basis.clone().multiply(torso).multiply(reference))
    joints.Neck.rotateX(-pitch * 0.39 - bend * 0.64 - 0.067 * sprint)
    head.rotateZ(-roll * 0.38)
    head.rotateY(
      (lobby ? 0.19 + 0.045 * Math.sin(clock * 0.83) : 0.1) -
        0.065 * wave * weight,
    )
    spine.updateMatrixWorld(true)
    const neck = bot.worldToLocal(pos(joints.Neck))
    const carry = 0.405 * sprint + 0.24 * reload
    const k = turn(
      -pitch * (1 - 0.58 * sprint) +
        carry -
        0.055 * fireKick +
        0.027 * weight * Math.cos(phase * 2 * tau) +
        0.009 * sway,
      0.024 +
        carry * 1.64 +
        twist * 0.35 +
        (0.028 + 0.073 * sprint) * wave * weight,
      roll - 0.58 * reload - 0.31 * sprint,
    )
    // Sling-height carry. Anchor the stock to the strong shoulder and solve both arms to the rail.
    if (lobby)
      k.copy(turn(0.475 + 0.01 * sway, 0.98 + 0.014 * Math.sin(clock), -0.1))
    gun.quaternion.copy(k)
    gun.position
      .copy(neck)
      .add(
        vec(
          -0.134,
          -0.036 -
            0.088 * sprint -
            0.09 * reload +
            0.026 * sprint * Math.cos(phase * 2 * tau),
          0.014,
        ).applyQuaternion(torso),
      )
      .add(vec(0, 0, 0.281 - 0.028 * fireKick).applyQuaternion(k))
    if (lobby)
      gun.position
        .copy(neck)
        .add(vec(-0.201, -0.062 + 0.005 * sway, 0.115))
        .add(vec(0, 0, 0.315).applyQuaternion(k))
    // Keep the support hand inside its reachable sphere during extreme leans and downward sprints.
    // Translate the whole rifle before solving either elbow, keeping the grips rigidly coupled.
    const support = hands[0]
    const shoulder = bot.worldToLocal(pos(support.a))
    const offset = support.point
      .clone()
      .applyQuaternion(k)
      .add(gun.position)
      .sub(shoulder)
    const excess = offset.length() - support.reach
    if (excess > 0) gun.position.addScaledVector(offset.normalize(), -excess)
    const stages = reloadPose(Math.max(0, p.reload || 0) / 1.35)
    if (mag) {
      mag.position.copy(magHome)
      mag.position.y -= 0.42 * stages.drop
    }
    held.visible = !scar || p.slot !== 1
    if (scar) {
      scar.visible = !held.visible
      if (scarMag) scarMag.position.copy(scarHome).y -= 0.39 * stages.drop
    }
    gun.updateMatrixWorld(true)
    for (const arm of hands) {
      const left = arm.sign === 1
      const grip = arm.point.clone()
      if (left)
        grip
          .lerp(vec(0.05, -0.15 - 0.18 * stages.drop, -0.024), stages.reach)
          .lerp(vec(0.048, 0.03, -0.18), stages.bolt)
      gun.localToWorld(grip)
      const pole = local(arm.sign * (left ? 0.66 : 0.84), -1, -1.18)
      const wrist = rot(gun).multiply(arm.orientation)
      limb(arm.a, arm.b, arm.end, grip, pole, wrist)
    }
    fire.intensity = p.flash > 0 ? 2 : 0
    first = false
  }
  return { bot, fire, pose }
}
