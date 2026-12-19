import * as T from './three-local.js'
import { operator, reloadPose } from './locomotion.js'
import { landscape } from './basin.js'
import { flagBases } from './battle.js'
import { maps, eye, basin, radius } from './arena.js'
export async function foundry(renderer, scene, camera, world, progress) {
  const loader = new T.GLTFLoader(),
    textures = new T.TextureLoader(),
    assets = {}
  const names = [
    'wall',
    ...(world
      ? ['desk', 'sofa']
      : [
          'crate',
          'barrel',
          'barrier',
          'operator',
          'rifle',
          'carbine',
          'third',
          'car',
          'aircon',
          'lamp',
          'power',
          'unit',
          'tyre',
          'sacks',
          'box',
        ]),
  ]
  let done = 0
  await Promise.all(
    names.map(async (k) => {
      assets[k] = await loader.loadAsync('./' + k + '.glb')
      progress(++done, names.length)
    }),
  )
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const sun = new T.DirectionalLight(0xffdbab, 3)
  sun.position.set(-9, 11, 7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 0.2,
    far: 46,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.025
  sun.shadow.mapSize.set(1024, 1024)
  scene.add(sun, new T.HemisphereLight(0xe6f3ff, 0x938274, 0.75))
  const floor = new T.Mesh(
    new T.PlaneGeometry(26, 26),
    new T.MeshStandardMaterial(),
  )
  floor.rotation.x = -Math.PI / 2
  const baseFloor = floor.material
  floor.receiveShadow = true
  scene.add(floor)
  const batches = new T.Group()
  scene.add(batches)
  const bot = new T.Group(),
    gun = new T.Group()
  scene.add(bot)
  camera.add(gun)
  const flash = new T.PointLight(0xff9d42, 0, 3)
  gun.add(flash)
  flash.position.set(0, 0.02, -0.35)

  const weapons = [],
    actors = []
  function cloneRig(model) {
    const copy = model.clone(),
      lookup = new Map()
    function pair(x, y) {
      lookup.set(x, y)
      x.children.forEach((child, i) => pair(child, y.children[i]))
    }
    pair(model, copy)
    for (const [source, target] of lookup) {
      if (!source.isSkinnedMesh) continue
      const rig = source.skeleton.clone()
      rig.bones = source.skeleton.bones.map((b) => lookup.get(b))
      target.bind(rig, source.bindMatrix)
    }
    return copy
  }
  // Extract the tan rifle without duplicating the first-person arm rig.
  const alternate = new T.Group()
  if (!world) {
    const model = assets.carbine.scene
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.name === 'FPArms') return
      const piece = o.clone(false)
      o.matrixWorld.decompose(piece.position, piece.quaternion, piece.scale)
      piece.castShadow = true
      alternate.add(piece)
    })
    alternate.rotation.y = Math.PI
    alternate.scale.setScalar(0.472)
    alternate.position.set(0, -0.038, 0.061)
  }
  const actor = (group, model) =>
    operator(
      group,
      model,
      assets.operator.animations,
      assets.third.scene,
      alternate,
    )
  function marker(text, color) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.textAlign = 'center'
    ctx.font = 'bold 72px Arial'
    ctx.lineWidth = 9
    ctx.strokeStyle = '#111b22'
    ctx.strokeText(text, 48, 72)
    ctx.fillStyle = color
    ctx.fillText(text, 48, 72)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const sp = new T.Sprite(
      new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false }),
    )
    sp.visible = false
    scene.add(sp)
    return sp
  }
  const markers = [],
    ally = '#73ffdf',
    foe = '#ff744b'
  const ring = new T.Mesh(
    new T.RingGeometry(2.6, 2.75, 48),
    new T.MeshBasicMaterial({
      color: 0xffba44,
      transparent: true,
      opacity: 0.85,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  )
  ring.visible = false
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)

  function mark(x, y, z, j, size = 0.82) {
    const sp = markers[j]
    sp.visible = true
    sp.position.set(x, y, z)
    sp.scale.setScalar(size)
  }

  const streaks = Array.from({ length: 4 }, () => {
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
      new T.LineBasicMaterial({
        color: 0xffd39b,
        transparent: true,
        opacity: 0.7,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    line.frustumCulled = false
    line.visible = false
    scene.add(line)
    return line
  })
  function drawPlayers(m, seat, time, dt = 0.016, playerView = null) {
    for (const [i, line] of streaks.entries()) {
      const p = m?.players[i]
      line.visible = !!(p && p.flash > 0 && p.alive && i !== seat)
      if (!line.visible) continue
      const origin = eye(p)
      const dx = Math.sin(p.a),
        dz = -Math.cos(p.a),
        h = origin.y - 0.08,
        dy = Math.tan(p.pitch)
      let distance = m.map === basin ? 115 : 22
      for (let n = 0.2; n < distance; n += 0.25) {
        const x = origin.x + dx * n,
          z = origin.z + dz * n
        if (
          Math.max(Math.abs(x), Math.abs(z)) >= radius(m.map) ||
          maps[m.map].some(
            ([u, v, w, d]) =>
              Math.abs(x - u) < w / 2 && Math.abs(z - v) < d / 2,
          )
        ) {
          distance = n
          break
        }
      }
      const pos = line.geometry.attributes.position
      const start = Math.min(distance, 1 + Math.max(0, 0.08 - p.flash) * 160)
      const end = Math.min(distance, start + 3.5)
      pos.setXYZ(
        0,
        origin.x + dx * start,
        h + dy * start,
        origin.z + dz * start,
      )
      pos.setXYZ(1, origin.x + dx * end, h + dy * end, origin.z + dz * end)
      pos.needsUpdate = true
    }

    markers.forEach((s) => (s.visible = false))
    ring.visible = false
    actors.forEach((a, i) => {
      a.bot.visible = !m && i === 0
      if (!m) {
        a.dead = true
        if (i === 0) a.pose({ a: 0, y: 0, vx: 0, vz: 0 }, dt, false, true)
      }
    })
    if (!m) return
    const local = actors[3]
    local.bot.visible = !!playerView
    if (playerView) {
      const b = local.bot
      b.position.set(playerView.x, playerView.y, playerView.z)
      b.rotation.y = Math.PI - playerView.a
      local.pose(playerView, dt, local.dead)
      local.dead = false
    } else local.dead = true
    const self = m.players[seat]
    let j = 0
    for (const [id, q] of m.players.entries()) {
      if (id === seat) continue
      const a = actors[j++],
        b = a.bot
      const live = q.alive !== false
      b.visible = live
      if (!live) {
        a.dead = true
        continue
      }
      const dist = Math.hypot(q.x - b.position.x, q.z - b.position.z)
      const snap = a.dead || dist > 2.2
      // Render between network updates. Cap extrapolation when packets stop.
      if (snap || q.x !== a.x || q.z !== a.z || q.y !== a.y || q.vy !== a.vy) {
        a.x = q.x
        a.z = q.z
        a.y = q.y
        a.vy = q.vy
        a.sample = time
      }
      const gapSeconds = Math.min(0.049, Math.max(0, time - a.sample) * 0.001)
      const amount = snap ? 1 : 1 - Math.exp(-dt * 26)
      b.position.lerp(
        target.set(
          q.x + (q.vx || 0) * gapSeconds,
          Math.max(0, q.y + (q.vy || 0) * gapSeconds - 6.4 * gapSeconds ** 2),
          q.z + (q.vz || 0) * gapSeconds,
        ),
        amount,
      )
      const gap = Math.PI - q.a - b.rotation.y
      b.rotation.y +=
        Math.atan2(Math.sin(gap), Math.cos(gap)) *
        (snap ? 1 : 1 - Math.exp(-dt * 24))
      a.pose(q, dt, snap)
      a.dead = false
      if (m.mode && self.team === q.team)
        mark(b.position.x, eye(q).y + 0.52, b.position.z, 2, 0.62)
    }
    if (!m.mode) return
    const hover = Math.sin(time / 300) * 0.09
    m.packs.forEach(([x, z, t], i) => {
      if (t <= 0) mark(x, 0.58 + hover, z, i)
    })
    if (m.mode === 'point') {
      const [x, z] = m.zone
      ring.position.set(x, 0.03, z)
      ring.visible = true
      ring.material.color.set(
        m.owner < 0 ? 0xffbd59 : m.owner === self.team ? ally : foe,
      )
      mark(x, 2.9 + hover, z, 3)
    }
    if (m.mode === 'flag')
      m.flags.forEach((id, team) => {
        const c = m.players[id]
        if (id !== seat)
          mark(
            c ? c.x : 0,
            c ? c.y + 2.7 : 1.7 + hover,
            c ? c.z : flagBases(m.map)[team][1],
            self.team === team ? 4 : 5,
            1.28,
          )
      })
  }
  const target = new T.Vector3()
  if (!world) {
    // The asset contains an open and a closed chest. Stack only the closed one.
    const crates = assets.crate.scene
    for (const child of [...crates.children])
      if (child.name.endsWith('_b')) crates.remove(child)
    crates.position.x = 0.5

    const source = assets.operator.scene
    const spare = [cloneRig(source), cloneRig(source), cloneRig(source)]
    actors.push(actor(bot, source))
    for (const [i, model] of spare.entries()) {
      model.traverse((o) => {
        if (o.isMesh && !/Head$/.test(o.material.name)) {
          o.material = o.material.clone()
          o.material.color.multiply(
            new T.Color([0x9ec4ee, 0xffbc87, 0xb7b5c3][i]),
          )
        }
      })
      const group = new T.Group()
      scene.add(group)
      group.visible = false
      actors.push(actor(group, model))
    }
    markers.push(
      marker('+', ally),
      marker('+', ally),
      marker('▼', ally),
      marker('◇', '#ffbe5e'),
      marker('⚑', ally),
      marker('⚑', foe),
    )
    for (const k of ['rifle', 'carbine']) {
      const obj = assets[k].scene
      obj.scale.setScalar(0.5)
      // The supplied first-person arms have a separate grip pose, stored as a single frame.
      const mixer = new T.AnimationMixer(obj)
      const grip = mixer.clipAction(
        assets[k].animations.find((clip) => clip.name === 'grip_vgrip'),
      )
      grip.clampWhenFinished = true
      grip.setLoop(T.LoopOnce, 1).play()
      mixer.update(0.001)
      const front = new T.Group()
      const rail = assets.third.scene.getObjectByName('Foregrip')
      rail.updateWorldMatrix(true, false)
      const handle = rail.clone()
      handle.matrix.copy(rail.matrixWorld)
      handle.matrix.decompose(handle.position, handle.quaternion, handle.scale)
      front.add(handle)
      front.scale.setScalar(0.88)
      front.position.set(
        0,
        k === 'rifle' ? 0.106 : 0.071,
        k === 'rifle' ? 0.206 : 0.148,
      )
      obj.add(front)
      obj.traverse((o) => (o.frustumCulled = false))
      gun.add(obj)
      const control = (name) => obj.getObjectByName(name)
      const hand = control('IK_Hand_Cntrl_L'),
        forearm = control('Forearm_L'),
        mag = control('Magazine'),
        bolt = control('ChargingHandle')
      const shoulder = control('UpArm_L')
      const rest = [hand, forearm, mag, bolt, shoulder].map((n) =>
        n.position.clone(),
      )
      // Curl the support thumb toward the rail while holding the foregrip.
      const thumb = control('Bone_L020')
      const thumbRest = thumb.quaternion.clone()
      const axis = thumb.parent
        .getWorldQuaternion(new T.Quaternion())
        .invert()
        .multiply(obj.getWorldQuaternion(new T.Quaternion()))
      const thumbHold = axis
        .clone()
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(0.04, 0.68, 0.16)),
        )
        .multiply(axis.clone().invert())
        .multiply(thumbRest)
      const wrist = hand.quaternion.clone()
      const orient = obj.getWorldQuaternion(new T.Quaternion())
      const basis = [hand, forearm, mag, bolt, shoulder].map((n) =>
        n.parent
          .getWorldQuaternion(new T.Quaternion())
          .invert()
          .multiply(orient),
      )
      const translate = (n, i, x, y, z) =>
        n.position
          .copy(rest[i])
          .add(new T.Vector3(x, y, z).applyQuaternion(basis[i]))
      obj.userData.reload = (remaining) => {
        const { reach, drop, bolt: pull, lock } = reloadPose(remaining)
        const contact = 1 - Math.max(reach, pull)
        thumb.quaternion.copy(thumbRest).slerp(thumbHold, contact)
        translate(
          hand,
          0,
          0.03 * reach - 0.034 * drop - 0.03 * pull,
          0.018 * contact -
            0.076 * reach -
            0.33 * drop +
            0.15 * pull +
            0.023 * lock,
          0.31 * reach + 0.335 * pull,
        )
        hand.quaternion.copy(wrist)
        hand.rotateZ(0.33 * reach - 0.16 * pull)
        translate(
          forearm,
          1,
          -0.05 * drop,
          -0.117 * reach - 0.13 * drop,
          0.088 * reach,
        )
        translate(
          shoulder,
          4,
          0.1 * reach,
          -0.34 * reach - 0.13 * drop,
          0.055 * reach,
        )
        translate(mag, 2, -0.034 * drop, -0.33 * drop + 0.023 * lock, 0)
        translate(bolt, 3, 0, 0, 0.132 * pull)
      }
      weapons.push(obj)
    }
  }
  const ground = document.createElement('canvas')
  ground.width = ground.height = 1024
  const ink = ground.getContext('2d')
  const imprint = new T.CanvasTexture(ground)
  imprint.colorSpace = T.SRGBColorSpace
  const painted = new T.Mesh(
    floor.geometry,
    new T.MeshBasicMaterial({
      map: imprint,
      transparent: true,
      depthWrite: false,
    }),
  )
  painted.rotation.x = -Math.PI / 2
  painted.position.y = 0.009
  scene.add(painted)
  function paint(n) {
    ink.clearRect(0, 0, 1024, 1024)
    if (!world) {
      ink.fillStyle = '#efb334af'
      for (let i = 0; i < 14; i++) {
        for (const side of [375, 645]) ink.fillRect(side, 35 + 70 * i, 4, 42)
      }
      ink.font = 'bold 66px Arial'
      ink.textAlign = 'center'
      ink.fillStyle = '#ffe8bf99'
      ink.fillText('0' + (n + 1), 512, 796)
      ink.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 60000; i++)
        ink.fillRect(340 + Math.random() * 345, Math.random() * 1024, 1.4, 1.4)
      ink.globalCompositeOperation = 'source-over'
    }
    for (const [x, z, w, d] of [
      ...maps[n],
      [0, -12, 24, 0.25],
      [0, 12, 24, 0.25],
      [12, 0, 0.25, 24],
      [-12, 0, 0.25, 24],
    ]) {
      ink.shadowBlur = 28
      ink.shadowColor = '#100b0b'
      ink.fillStyle = '#120e1360'
      ink.fillRect(
        512 + (x - w / 2) * 39.38,
        512 + (z - d / 2) * 39.38,
        w * 39.38,
        d * 39.38,
      )
    }
    ink.shadowBlur = 0
    imprint.needsUpdate = true
  }

  const flakes = new T.BufferGeometry()
  const dots = new Float32Array(1800)
  for (let i = 0; i < dots.length; i += 3) {
    dots[i] = Math.random() * 24 - 12
    dots[i + 1] = Math.random() * 12
    dots[i + 2] = Math.random() * 24 - 12
  }
  flakes.setAttribute('position', new T.BufferAttribute(dots, 3))
  const particles = new T.Points(
    flakes,
    new T.PointsMaterial({
      transparent: true,
      depthWrite: false,
      size: 0.035,
      opacity: 0.6,
      color: 0xffdc87,
    }),
  )
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d'),
    glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, 'white')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 32, 32)
  particles.material.map = new T.CanvasTexture(sprite)
  scene.add(particles)

  const cables = new T.Group()
  scene.add(cables)
  const wire = new T.MeshStandardMaterial({ color: 0x211e19, roughness: 0.86 })
  if (!world)
    for (const z of [-9.5, 10.5]) {
      for (let k = 0; k < 3; k++) {
        const path = new T.CatmullRomCurve3([
          new T.Vector3(-12, 5.8, z),
          new T.Vector3(-1, 4 + k * 0.24, z - 0.5 * k),
          new T.Vector3(12, 5.9, z - k),
        ])
        cables.add(new T.Mesh(new T.TubeGeometry(path, 24, 0.029, 5), wire))
      }
    }
  const stages = new Map()
  function stage(n) {
    if (!stages.has(n)) {
      const id = world ? 'stone' : ['road', 'snow', 'stone', 'road', 'stone'][n]
      stages.set(
        n,
        Promise.all(
          [
            world
              ? 'hangar'
              : ['dusk', 'yard', 'hangar', 'sunset', 'sunset'][n],
            id,
            id + '-n',
            id + '-r',
          ].map((k) => textures.loadAsync('./' + k + '.webp')),
        ).then(([sky, map, normalMap, roughnessMap]) => {
          sky.mapping = T.EquirectangularReflectionMapping
          sky.colorSpace = map.colorSpace = T.SRGBColorSpace
          for (const t of [map, normalMap, roughnessMap]) {
            t.wrapS = t.wrapT = T.RepeatWrapping
            t.repeat.setScalar(n === basin ? 25 : 5)
            t.anisotropy = 4
          }
          return { sky, map, normalMap, roughnessMap }
        }),
      )
    }
    return stages.get(n)
  }
  let active = -1,
    outdoors
  async function build(n) {
    if (active === n) return
    active = n
    const { sky, ...material } = await stage(n)
    if (active !== n) return
    scene.background = sky
    scene.environment = sky

    cables.visible = n === 0 || n === 2
    scene.backgroundRotation.y =
      n === 0 ? 1.82 : n === 1 ? -0.5 : n === 3 ? 2.67 : 0
    scene.environmentRotation.copy(scene.backgroundRotation)
    scene.environmentIntensity = n === 2 ? 0.52 : 0.82
    sun.position.set(n === 1 ? 6 : -11, n === 1 ? 14 : 8, n === 2 ? -6 : 7)
    const shift = n === 1 ? 0x9eabb8 : n === 2 ? 0x95847b : 0xffffff
    assets.wall.scene.traverse((o) => {
      if (o.isMesh) o.material.color.setHex(shift)
    })
    const open = n === basin
    const width = open ? 62 : 19
    Object.assign(sun.shadow.camera, {
      left: -width,
      right: width,
      top: width,
      bottom: -width,
      far: open ? 230 : 46,
    })
    sun.shadow.camera.updateProjectionMatrix()
    if (open) sun.position.set(-55, 71, 43)
    camera.far = open ? 270 : 120
    floor.scale.setScalar(open ? 128 / 26 : 1)
    painted.visible = !open
    if (!open) paint(n)
    particles.visible = !world
    particles.material.color.set(n === 1 ? 0xe5f7ff : 0xffcf91)
    particles.material.opacity = n === 1 ? 0.85 : 0.42
    scene.fog = new T.FogExp2(
      n === 1 ? 0xc5d3e2 : 0xc1b4a0,
      open ? 0.009 : n === 1 ? 0.022 : 0.012,
    )
    sun.color.set(n === 1 ? 0xd3eaff : n === 3 ? 0xff9e5f : 0xffc790)
    sun.intensity = world || n === 2 ? 1.15 : 3.2
    floor.material = baseFloor
    Object.assign(floor.material, material)
    floor.material.needsUpdate = true
    for (const mesh of batches.children) mesh.dispose()
    batches.clear()
    const instances = new Map()
    function place(source, x, y, z, a = 0, sx = 1, sy = sx, sz = sx) {
      const root = new T.Object3D()
      root.position.set(x, y, z)
      root.scale.set(sx, sy, sz)
      root.rotation.y = a
      root.updateMatrix()
      source.updateMatrixWorld(true)
      source.traverse((o) => {
        if (!o.isMesh) return
        if (!instances.has(o)) instances.set(o, [])
        instances.get(o).push(root.matrix.clone().multiply(o.matrixWorld))
      })
    }
    const walls = assets.wall.scene
    if (open) {
      outdoors ??= landscape()
      outdoors(place, assets, floor)
    } else
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2,
          c = Math.cos(angle),
          s = Math.sin(angle)

        if (!world) {
          const side = (obj, u, y, scale, depth = 11.53) =>
            place(
              assets[obj].scene,
              c * u - depth * s,
              y,
              -depth * c - u * s,
              angle,
              scale,
            )
          if (
            (n === 3 && i !== 1) ||
            (n === 0 && i % 2 === 0) ||
            (n === 1 && i % 2 === 1)
          ) {
            for (let j = 0; j < 14; j++)
              side('barrier', -11.14 + j * 1.714, 0, 1.04, 12.02)
            for (const x of [-8.5, 8.5]) side('lamp', x, 0, 1.4, 12.12)
            continue
          }
          for (const u of [-9, 3, 9]) {
            side('aircon', u, 3.16, 0.86, 11.72)
            side('power', u - 1.4, 1, 0.75, 11.8)
          }
          side('lamp', -6, 0, 1.24, 11.65)
          side('lamp', 6, 0, 1.24, 11.65)
        }
        for (const child of walls.children) {
          const window = child.name.includes('window')
          for (let j = 0; j < (window ? 8 : 4); j++) {
            const offset = window ? j * 3 - 12 : j * 6 + 4
            const levels = window
              ? world
                ? 0
                : 1 + ((i + n) % 3 === 0 ? 1 : 0)
              : 1
            for (let l = 0; l < levels; l++)
              place(
                child,
                c * offset - 11.98 * s,
                window ? -5 + 3 * l : 0,
                -11.98 * c - offset * s,
                angle,
              )
          }
        }
      }
    for (const [x, z, w, d, kind] of maps[n]) {
      if (kind) continue
      const horiz = w >= d,
        a = horiz ? 0 : Math.PI / 2,
        len = Math.max(w, d),
        depth = Math.min(w, d)

      if (
        !world &&
        ((x === -6 && n === 0) || (x === 8 && n === 1) || (x === 7 && n === 2))
      ) {
        place(
          assets.car.scene,
          x,
          0,
          z,
          a + Math.PI / 2,
          depth / 1.86,
          1.08,
          len / 4.45,
        )
        continue
      }
      if (!world && len === 2) {
        place(assets.unit.scene, x, 0, z, a, 2.15)
        place(assets.tyre.scene, x - 0.44, 0.43, z + 0.8, a, 1.4)
        place(assets.box.scene, x + 0.33, 1.2, z, a, 1.6)
        continue
      }
      const num = Math.max(1, Math.round(len / 2.6))
      for (let i = 0; i < num; i++) {
        const off = ((i + 0.5) / num - 0.5) * len,
          u = x + (horiz ? off : 0),
          v = z + (horiz ? 0 : off)
        if (world) {
          place(
            assets[x > 0 ? 'desk' : 'sofa'].scene,
            u,
            0,
            v,
            a,
            len / num / 1.85,
            1.32,
            depth / 1.35,
          )
        } else {
          const stack = i % 2 || x > 0 ? 2 : 3
          for (let j = 0; j < stack; j++)
            place(
              assets.crate.scene,
              u,
              j * 0.735,
              v,
              a + 0.012 * j,
              len / num / 0.82,
              2.5,
              depth / 0.5,
            )
          if (i === 0 && len > 3)
            place(assets.barrel.scene, u, stack * 0.735, v, a)
          if (i % 2) place(assets.sacks.scene, u, 1.48, v, a, 1.6)
          else if (x > 0) place(assets.barrier.scene, u, 1.46, v, a, 1.15)
        }
      }
    }
    for (const [o, matrices] of instances) {
      const mesh = new T.InstancedMesh(o.geometry, o.material, matrices.length)
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.receiveShadow = true
      mesh.castShadow =
        o.name !== 'grass' &&
        !o.name.includes('window') &&
        !o.name.includes('wall')
      batches.add(mesh)
    }
  }
  let rosterKey = ''
  const plates = document.getElementById('formation')
  function lineup(members, time, dt) {
    ring.visible = false
    markers.forEach((s) => (s.visible = false))
    streaks.forEach((s) => (s.visible = false))
    const n = members.length || 1,
      portrait = camera.aspect < 0.88
    // Reserve the navigation rail and the room panel on short landscape screens.
    const tight = !portrait && innerHeight <= 540
    const left = 0.02 + 122 / innerWidth
    const right =
      0.98 - Math.max(204, Math.min(288, innerWidth * 0.3)) / innerWidth
    const area = portrait
      ? 0.94
      : tight
        ? Math.max(0.28, right - left)
        : Math.max(0.47, Math.min(0.56, 1 - 355 / innerWidth))
    const center = portrait
      ? 0.5
      : tight
        ? (left + right) / 2
        : innerWidth < 950
          ? 0.426
          : 0.45
    const span = Math.max(
      portrait ? 4.1 : 2.44,
      (n * (tight ? 0.97 : 0.86)) / (area * camera.aspect),
    )
    camera.fov = (2 * Math.atan(span / 8) * 180) / Math.PI
    camera.position.set(0, 0.93, 6)
    camera.rotation.set(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = portrait ? -0.22 : 0
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const width = span * camera.aspect
    const step = Math.min(area / n, 1.12 / width)
    const key =
      members
        .map((m) => [m.name, m.ready, m.seat, m.online].join('/'))
        .join('|') +
      ':' +
      innerWidth +
      ':' +
      innerHeight
    const refresh = key !== rosterKey
    if (refresh) {
      plates.replaceChildren()
      rosterKey = key
    }
    for (const [i, a] of actors.entries()) {
      const m = members[i],
        b = a.bot
      a.dead = true
      b.visible = !!m
      if (!m) continue
      const x = center + step * (i - (n - 1) / 2)
      const depth = i === 0 ? 4 : 4.32
      b.position.set(((x - 0.5) * width * depth) / 4, 0, 6 - depth)
      b.rotation.y =
        (i % 2 ? -0.072 : 0.19) + 0.018 * Math.sin(time * 0.00055 + i)
      a.pose({ a: 0, y: 0, vx: 0, vz: 0, slot: m.kit }, dt, false, true)
      if (refresh) {
        const badge = document.createElement('div')
        badge.className = 'nameplate' + (m.ready ? ' ready' : '')
        badge.textContent = (m.ready ? '✓ ' : i === 0 ? '◆ ' : '') + m.name
        badge.title = m.name
        const line = document.createElement('small')
        line.textContent = !m.online
          ? 'Rejoining'
          : n === 1
            ? 'Operator'
            : m.solo
              ? m.ready
                ? 'Ready'
                : 'Waiting'
              : (m.seat % 2 ? 'Raven' : 'Falcon') +
                (m.ready ? ' · Ready' : ' · Waiting')
        badge.append(line)
        badge.style.left = x * 100 + '%'
        badge.style.top =
          ((portrait ? 0.39 : 0.5) + 0.75 / ((span * depth) / 4)) * 100 + '%'
        badge.style.maxWidth = Math.max(52, step * innerWidth - 4) + 'px'
        plates.append(badge)
      }
    }
  }

  await build(0)
  return {
    build,
    bot,
    gun,
    drawPlayers,
    lineup,

    update(dt, slot, firing, reload = 0) {
      if (particles.visible) {
        for (let i = 1; i < dots.length; i += 3)
          dots[i] = (dots[i] + dt * (active === 1 ? -1.2 : 0.38) + 12) % 12
        flakes.attributes.position.needsUpdate = true
      }

      weapons.forEach((o, i) => {
        o.visible = slot === i
        o.userData.reload(o.visible ? reload : 0)
      })
      flash.intensity = firing ? 0.8 : 0
    },
  }
}
