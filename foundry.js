import * as T from './three-local.js'
import { maps } from './arena.js'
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
  function actor(bot, model) {
    let mixer, action

    function animate(name) {
      name =
        {
          Idle: 'ready_idle',
          Run_Gun: 'aim_run',
          Jump: 'jump_loop',
          Duck: 'aim_crouch_idle',
          Idle_Shoot: 'aim_idle',
        }[name] || name
      if (!mixer || action?.getClip().name === name) return
      const clip = assets.operator.animations.find((c) => c.name === name)
      if (!clip) return
      action?.fadeOut(0.15)
      action = mixer.clipAction(clip).reset().fadeIn(0.15).play()
    }

    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.frustumCulled = false
      }
    })
    bot.add(model)
    mixer = new T.AnimationMixer(model)
    animate('Idle')
    mixer.update(0.2)
    const right = model.getObjectByName('mixamorigRightHand_011'),
      left = model.getObjectByName('mixamorigLeftHand_035')
    const held = assets.third.scene.clone()
    bot.add(held)
    const vec = new T.Vector3(),
      tip = new T.Vector3()
    let support
    model.traverse((o) => {
      if (/^mixamorigLeftHand_/.test(o.name)) support = o
    })
    bot.userData.pose = () => {
      if (!right || !support) return
      bot.worldToLocal(right.getWorldPosition(vec))
      bot.worldToLocal(support.getWorldPosition(tip))
      held.position.copy(vec)
      held.position.y += 0.045
      held.quaternion.setFromRotationMatrix(
        new T.Matrix4().lookAt(vec, tip, new T.Vector3(0, 1, 0)),
      )
      held.scale.setScalar(0.44)
    }

    const fire = new T.PointLight(0xff9a42, 0, 2.2)
    fire.position.set(0, 1.5, 0.7)
    bot.add(fire)
    return {
      bot,
      animate,
      fire,
      step(dt) {
        mixer.update(dt)
        bot.userData.pose()
      },
    }
  }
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
  function drawPlayers(m, seat, time, dt) {
    for (const [i, line] of streaks.entries()) {
      const p = m?.players[i]
      line.visible = !!(p && p.flash > 0 && p.alive && i !== seat)
      if (!line.visible) continue
      const dx = Math.sin(p.a),
        dz = -Math.cos(p.a),
        h = p.y + (p.duck ? 0.95 : 1.42),
        dy = Math.tan(p.pitch)
      let distance = 22
      for (let n = 0.2; n < 22; n += 0.25) {
        const x = p.x + dx * n,
          z = p.z + dz * n
        if (
          Math.max(Math.abs(x), Math.abs(z)) >= 12 ||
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
      pos.setXYZ(0, p.x + dx * start, h + dy * start, p.z + dz * start)
      pos.setXYZ(1, p.x + dx * end, h + dy * end, p.z + dz * end)
      pos.needsUpdate = true
    }

    markers.forEach((s) => (s.visible = false))
    ring.visible = false
    actors.forEach((a, i) => {
      a.bot.visible = !m && i === 0
      if (!m) a.fire.intensity = 0
    })
    if (!m) return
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
      if (dist > 0.025) a.moved = time
      const amount = a.dead || dist > 2.2 ? 1 : 1 - Math.exp(-dt * 24)
      b.position.lerp(target.set(q.x, q.y, q.z), amount)
      a.dead = false
      b.rotation.y = Math.PI - q.a
      a.fire.intensity = q.flash > 0 ? 2 : 0
      a.animate(
        q.y
          ? 'Jump'
          : q.duck
            ? 'Duck'
            : q.flash > 0 || time - (a.moved || 0) > 170
              ? 'Idle_Shoot'
              : 'Run_Gun',
      )
      if (m.mode && self.team === q.team)
        mark(b.position.x, q.y + 2.08, b.position.z, 2, 0.62)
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
            c ? c.z : team ? -10 : 10,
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
    const spare = [cloneRig(source), cloneRig(source)]
    actors.push(actor(bot, source))
    for (const model of spare) {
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
      obj.traverse((o) => (o.frustumCulled = false))
      gun.add(obj)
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
      const id = world ? 'stone' : ['road', 'snow', 'stone', 'road'][n]
      stages.set(
        n,
        Promise.all(
          [
            world ? 'hangar' : ['dusk', 'yard', 'hangar', 'sunset'][n],
            id,
            id + '-n',
            id + '-r',
          ].map((k) => textures.loadAsync('./' + k + '.webp')),
        ).then(([sky, map, normalMap, roughnessMap]) => {
          sky.mapping = T.EquirectangularReflectionMapping
          sky.colorSpace = map.colorSpace = T.SRGBColorSpace
          for (const t of [map, normalMap, roughnessMap]) {
            t.wrapS = t.wrapT = T.RepeatWrapping
            t.repeat.set(5, 5)
            t.anisotropy = 4
          }
          return { sky, map, normalMap, roughnessMap }
        }),
      )
    }
    return stages.get(n)
  }
  let active = -1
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
    paint(n)
    particles.visible = !world
    particles.material.color.set(n === 1 ? 0xe5f7ff : 0xffcf91)
    particles.material.opacity = n === 1 ? 0.85 : 0.42
    scene.fog = new T.FogExp2(
      n === 1 ? 0xc5d3e2 : 0xc1b4a0,
      n === 1 ? 0.022 : 0.012,
    )
    sun.color.set(n === 1 ? 0xd3eaff : n === 3 ? 0xff9e5f : 0xffc790)
    sun.intensity = world || n === 2 ? 1.15 : 3.2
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
    for (const [x, z, w, d] of maps[n]) {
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
      mesh.castShadow = !o.name.includes('window') && !o.name.includes('wall')
      batches.add(mesh)
    }
  }
  await build(0)
  return {
    build,
    bot,
    gun,
    drawPlayers,
    animate: actors[0]?.animate,
    update(dt, slot, firing, reload = 0) {
      if (particles.visible) {
        for (let i = 1; i < dots.length; i += 3)
          dots[i] = (dots[i] + dt * (active === 1 ? -1.2 : 0.38) + 12) % 12
        flakes.attributes.position.needsUpdate = true
      }
      for (const a of actors) if (a.bot.visible) a.step(dt)
      weapons.forEach((o, i) => {
        o.visible = slot === i
        const magazine = o.getObjectByName('Magazine')
        if (magazine) {
          magazine.userData.origin ??= magazine.position.y
          magazine.position.y =
            magazine.userData.origin - 0.38 * Math.sin(Math.PI * reload)
        }
      })
      flash.intensity = firing ? 0.8 : 0
    },
  }
}
