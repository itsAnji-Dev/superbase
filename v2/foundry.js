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
      : ['crate', 'barrel', 'barrier', 'operator', 'rifle', 'carbine']),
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
  let mixer, action
  const weapons = []
  function animate(name) {
    if (!mixer || action?.getClip().name === name) return
    const clip = assets.operator.animations.find((c) => c.name === name)
    if (!clip) return
    action?.fadeOut(0.15)
    action = mixer.clipAction(clip).reset().fadeIn(0.15).play()
  }
  if (!world) {
    // The asset contains an open and a closed chest. Stack only the closed one.
    const crates = assets.crate.scene
    for (const child of [...crates.children])
      if (child.name.endsWith('_b')) crates.remove(child)
    crates.position.x = 0.5
    const model = assets.operator.scene
    model.scale.set(0.78, 1, 0.78)

    // Weathering stays in bind space so cloth moves with the skeleton.
    function finish(material, suit) {
      material.customProgramCacheKey = () => (suit ? 'woven' : 'metal')
      material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 surfaceP;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nsurfaceP=position;',
          )
        shader.fragmentShader =
          'varying vec3 surfaceP;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n' +
              'vec3 v=surfaceP*380.;float grain=fract(sin(dot(floor(v),vec3(7.1,9.4,3.4)))*32767.);diffuseColor.rgb*=.74+.38*grain;' +
              (suit
                ? 'float weave=sin(v.x)*sin(v.y)*sin(v.z);diffuseColor.rgb*=.98+weave*.21;'
                : 'diffuseColor.rgb+=.016*grain;'),
          )
      }
    }
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
        o.frustumCulled = false
        if (o.material.name === 'Hazmat_Main') {
          o.material.color.set(0xc8843e)
          finish(o.material, true)
        }
        if (o.material.name === 'Black') {
          o.material.roughness = 0.19
          o.material.metalness = 0.7
        }
      }
    })
    bot.add(model)
    mixer = new T.AnimationMixer(model)
    animate('Idle')
    for (const k of ['rifle', 'carbine']) {
      const obj = assets[k].scene
      obj.rotation.y = Math.PI / 2
      const box = new T.Box3().setFromObject(obj)
      const f = 0.76 / box.getSize(new T.Vector3()).z
      obj.scale.setScalar(f)
      obj.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-f)
      obj.traverse((o) => {
        if (o.isMesh) {
          finish(o.material, false)
          o.material.metalness = 0.45
          o.material.roughness = 0.48
          o.renderOrder = 10
          o.frustumCulled = false
        }
      })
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
  scene.add(particles)
  const stages = new Map()
  function stage(n) {
    if (!stages.has(n)) {
      const id = world ? 'stone' : ['road', 'snow', 'stone'][n]
      stages.set(
        n,
        Promise.all(
          [
            world ? 'hangar' : ['dusk', 'yard', 'hangar'][n],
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
    scene.environmentIntensity = 0.78
    paint(n)
    particles.visible = !world
    particles.material.color.set(n === 1 ? 0xe5f7ff : 0xffcf91)
    particles.material.opacity = n === 1 ? 0.85 : 0.42
    scene.fog = new T.FogExp2(n === 1 ? 0xc5d3e2 : 0xddbaa2, 0.017)
    sun.color.set(n === 1 ? 0xd3eaff : 0xffd6a2)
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
          const stack = len <= 2 ? 2 : 3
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
          if (len <= 2) place(assets.barrier.scene, u, 1.48, v, a, 1.2)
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
    animate,
    update(dt, slot, firing) {
      if (particles.visible) {
        for (let i = 1; i < dots.length; i += 3)
          dots[i] = (dots[i] + dt * (active === 1 ? -1.2 : 0.38) + 12) % 12
        flakes.attributes.position.needsUpdate = true
      }
      mixer?.update(dt)
      bot.getObjectByName('Head')?.scale.setScalar(0.68)
      weapons.forEach((o, i) => (o.visible = slot === i))
      flash.intensity = firing ? 4 : 0
    },
  }
}
