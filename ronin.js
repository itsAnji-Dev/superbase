import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
// The original warrior uses a 118-unit kasa, a 49-unit crown and a split faceplate.
export function create(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 1, 2000)
  scene.fog = new T.FogExp2(0x2b1219, 0.00046)
  const group = (parent) => {
    const g = new T.Group()
    parent.add(g)
    return g
  }
  const actor = group(scene),
    head = group(actor),
    body = group(actor)
  const mat = (color, metalness = 0.55, roughness = 0.36) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const dark = mat(0x12121b),
    rim = mat(0x5e6069),
    iron = mat(0x292935),
    black = mat(0x05050a, 0.25),
    red = mat(0xc31014, 0.32),
    gold = mat(0xc88245, 0.72)
  const light = new T.MeshBasicMaterial({ color: 0xff3919 }),
    hot = new T.MeshBasicMaterial({ color: 0xffe6ae })
  function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    parent.add(o)
    o.castShadow = m === red || m === iron || m === dark
    o.receiveShadow = true
    return o
  }
  const ring = (g, r, w, m, y) => {
    const o = mesh(g, new T.TorusGeometry(r, w, 6, 96), m, 0, y)
    o.rotation.x = Math.PI / 2
    return o
  }
  function plate(g, pts, m, z, depth = 3) {
    let path = new T.Shape()
    pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    path.closePath()
    return mesh(
      g,
      new T.ExtrudeGeometry(path, {
        depth,
        bevelSegments: 1,
        bevelThickness: 0.7,
        bevelSize: 0.65,
      }),
      m,
      0,
      0,
      z,
    )
  }
  function strip(g, pts, m, r = 1) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
    return mesh(g, new T.TubeGeometry(curve, 12, r, 5, false), m)
  }
  mesh(body, new T.CylinderGeometry(48, 99, 143, 12), dark, 0, -119, -7)
  mesh(head, new T.SphereGeometry(46, 24, 20), black, 0, -4).scale.set(
    1,
    1.23,
    0.95,
  )
  const halo = document.createElement('canvas')
  halo.width = halo.height = 128
  let ctx = halo.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#ff6744')
  grad.addColorStop(0.25, '#ff2101ac')
  grad.addColorStop(1, '#ff000000')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  let glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(halo),
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    let g = group(head)
    g.scale.x = s
    plate(
      g,
      [
        [0, 26],
        [42, 19],
        [36, 9],
        [4, 0],
      ],
      iron,
      39,
    )
    plate(
      g,
      [
        [4, -3],
        [34, 6],
        [36, 2],
        [10, -8],
      ],
      light,
      44,
      1,
    )
    strip(
      g,
      [
        [9, -4, 46],
        [18, -1, 46],
        [32, 3, 46],
      ],
      hot,
      0.84,
    )
    let bloom = new T.Sprite(glow)
    bloom.position.set(s * 21, -2, 50)
    bloom.scale.set(64, 24, 1)
    head.add(bloom)
    plate(
      g,
      [
        [4, -12],
        [44, 0],
        [39, -28],
        [15, -52],
        [4, -48],
      ],
      dark,
      36,
    )
    plate(
      g,
      [
        [19, -21],
        [42, -3],
        [32, -30],
        [16, -44],
      ],
      iron,
      40,
    )
    strip(
      g,
      [
        [23, -29, 45],
        [34, -20, 44],
        [39, -10, 42],
      ],
      rim,
      0.7,
    )
    for (let i = 0; i < 4; i++)
      strip(
        g,
        [
          [6, -20 - i * 5, 53],
          [17, -17 - i * 5, 46],
        ],
        black,
        1.25,
      )
    const ear = mesh(g, new T.CylinderGeometry(17, 17, 11, 16), rim, 45, -8, 1)
    ear.rotation.z = 1.57
    for (let i = 0; i < 4; i++)
      plate(
        g,
        [
          [31, -8 - i * 10],
          [54, -13 - i * 10],
          [61, -30 - i * 10],
          [39, -27 - i * 10],
        ],
        iron,
        4 + i * 2,
      )
    const arm = group(body)
    arm.scale.x = s
    for (let i = 0; i < 5; i++) {
      let l = group(arm)
      l.position.set(i * 4, -i * 17, -i * 2)
      plate(
        l,
        [
          [48, -92],
          [66, -63],
          [101, -68],
          [120, -95],
          [87, -91],
          [68, -101],
        ],
        i % 2 ? dark : iron,
        15,
        13,
      )
      strip(
        l,
        [
          [67, -66, 30],
          [99, -71, 30],
          [116, -91, 30],
        ],
        i ? rim : red,
        1,
      )
      for (let j = 0; j < 3; j++)
        mesh(l, new T.SphereGeometry(1.75, 7, 5), gold, 75 + j * 10, -79, 31)
    }
    for (let i = 0; i < 4; i++) {
      const p = group(arm)
      p.position.y = -i * 23
      plate(
        p,
        [
          [3, -107],
          [55, -79],
          [69, -96],
          [10, -133],
        ],
        i % 2 ? dark : iron,
        49 - i * 2,
      )
      strip(
        p,
        [
          [10, -130, 54 - i * 2],
          [47, -110, 54 - i * 2],
          [67, -96, 54 - i * 2],
        ],
        rim,
        0.8,
      )
    }
    for (let i = 0; i < 3; i++)
      strip(
        arm,
        [
          [7, -106 - i * 4, 58],
          [43, -87 - i * 3, 54],
          [64, -65 - i * 3, 31],
          [63, -57, -18],
        ],
        i === 1 ? red : dark,
        3,
      )
  }
  plate(
    head,
    [
      [-18, -14],
      [0, -6],
      [18, -14],
      [10, -44],
      [0, -53],
      [-10, -44],
    ],
    dark,
    43,
    6,
  )
  plate(
    head,
    [
      [-9, -15],
      [0, -6],
      [9, -15],
      [0, -20],
    ],
    iron,
    51,
  )
  for (let i = 0; i < 5; i++) {
    let cloth = ring(
      body,
      49 + i * 2,
      8,
      mat(i % 2 ? 0x720b15 : 0x9e0b15, 0.08, 0.69),
      -53 - i * 7,
    )
    cloth.rotation.y = 0.15 * Math.sin(i * 2)
    cloth.rotation.x -= 0.13
  }
  mesh(body, new T.OctahedronGeometry(12), gold, 0, -116, 57).scale.z = 0.45
  mesh(body, new T.OctahedronGeometry(8), light, 0, -116, 61)
  const hat = group(head)
  mesh(hat, new T.CylinderGeometry(6, 118, 49, 96), red, 0, 49.5)
  mesh(hat, new T.CylinderGeometry(118, 117, 3, 96), black, 0, 24)
  ring(hat, 118, 1.1, red, 25)
  ring(hat, 117, 0.55, gold, 22)
  const ribs = new T.InstancedMesh(
    new T.CylinderGeometry(0.29, 0.76, 122, 5),
    mat(0x710606),
    128,
  )
  const dummy = new T.Object3D()
  for (let i = 0; i < 128; i++) {
    const a = (i * Math.PI) / 64
    dummy.position.set(Math.cos(a) * 62, 49.7, Math.sin(a) * 62)
    dummy.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(-112 * Math.cos(a), 49, -112 * Math.sin(a)).normalize(),
    )
    dummy.updateMatrix()
    ribs.setMatrixAt(i, dummy.matrix)
  }
  hat.add(ribs)
  for (let i = 0; i < 4; i++) ring(hat, 7 + i * 2, 1, gold, 74 - i)
  const tassel = group(hat)
  tassel.position.set(93, 23, 69)
  for (let i = -1; i <= 1; i++)
    strip(
      tassel,
      [
        [0, 0, 0],
        [i * 2, -39, 0],
        [i * 4, -73 + i * 8, 2],
      ],
      red,
      0.85,
    )
  mesh(tassel, new T.SphereGeometry(3, 8, 8), gold, 0, -36, 0)
  const fabric = new T.PlaneGeometry(195, 32, 36, 6)
  const wind = { value: 0 },
    gust = { value: 0 }
  const silk = mat(0xab0917, 0.06, 0.63)
  silk.side = T.DoubleSide
  silk.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.uniforms.gust = gust
    shader.vertexShader =
      'uniform float wind, gust;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 vec3 transformed=position;
 float d=(98.-position.x)/196.;
 float bend=d*8.-wind*2.;
 transformed.y+=d*(21.+(19.+gust*9.)*sin(bend)+6.*sin(2.*bend));
 transformed.z+=sin(bend+position.y*.08)*18.*d;
 `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 diffuseColor.rgb*=.85+.15*sin(vViewPosition.y*2.+.3*vViewPosition.x);
 `,
    )
  }
  mesh(body, fabric, silk, -126, -68, -12)
  scene.add(new T.HemisphereLight(0xffeeee, 0x423545, 1.12))
  function lamp(color, power, x, y, z) {
    let l = new T.DirectionalLight(color, power)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  let key = lamp(0xffded6, 3.2, -190, 260, 170),
    edge = lamp(0xff391c, 6, 150, 80, -110)
  lamp(0xaccdff, 1.6, -140, -45, 90)
  key.castShadow = true
  key.shadow.mapSize.set(512, 512)
  Object.assign(key.shadow.camera, {
    left: -160,
    right: 160,
    top: 145,
    bottom: -180,
    far: 660,
  })
  key.shadow.normalBias = 1
  // Batch rigid pieces in local joint space. Reverse winding on mirrored plates.
  function batch(root, skip) {
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert(),
      sets = new Map()
    const visit = (g) => {
      if (g === skip || g.isInstancedMesh || g.isSprite || g.material === silk)
        return
      if (!g.isMesh) {
        g.children.forEach(visit)
        return
      }
      const m = inv.clone().multiply(g.matrixWorld)
      const geo = g.geometry.index
        ? g.geometry.toNonIndexed()
        : g.geometry.clone()
      geo.applyMatrix4(m)
      if (m.determinant() < 0)
        for (const attr of Object.values(geo.attributes)) {
          for (let i = 0; i < attr.count; i += 3)
            for (let k = 0; k < attr.itemSize; k++) {
              const j = i * attr.itemSize + k,
                l = j + attr.itemSize,
                v = attr.array[j]
              attr.array[j] = attr.array[l]
              attr.array[l] = v
            }
        }
      if (!sets.has(g.material)) sets.set(g.material, [])
      sets.get(g.material).push({ g, geo })
    }
    visit(root)
    for (const [material, parts] of sets) {
      if (parts.length === 1) continue
      const combined = new T.BufferGeometry()
      for (const key of ['position', 'normal', 'uv']) {
        const attrs = parts.map(({ geo }) => geo.attributes[key])
        const data = new Float32Array(
          attrs.reduce((n, a) => n + a.array.length, 0),
        )
        let offset = 0
        for (const a of attrs) {
          data.set(a.array, offset)
          offset += a.array.length
        }
        combined.setAttribute(
          key,
          new T.BufferAttribute(data, attrs[0].itemSize),
        )
      }
      for (const { g, geo } of parts) {
        g.removeFromParent()
        g.geometry.dispose()
        geo.dispose()
      }
      mesh(root, combined, material)
    }
  }
  batch(body)
  batch(head, hat)
  batch(hat, tassel)
  let width,
    height,
    left,
    top,
    cw,
    ch,
    shadowTime = -1
  return {
    size(w, h, d, cx, cy, r) {
      width = w
      height = h
      left = Math.max(0, Math.floor(cx - 2.5 * r))
      top = Math.max(0, Math.floor(cy - 1.08 * r))
      cw = Math.min(w - left, Math.ceil(cx + 1.94 * r - left))
      ch = Math.min(h - top, Math.ceil(cy + 2.6 * r - top))
      const fade =
        w <= 720 ? (cy > 200 ? [300, 420] : [218, 338]) : [h * 0.57, h * 0.79]
      Object.assign(canvas.style, {
        width: cw + 'px',
        height: ch + 'px',
        left: left + 'px',
        top: top + 'px',
        maskImage:
          'linear-gradient(black ' +
          (fade[0] - top) +
          'px, transparent ' +
          (fade[1] - top) +
          'px)',
      })
      renderer.setPixelRatio(Math.min(d, devicePixelRatio))
      renderer.setSize(cw, ch, false)
    },
    draw(t, x, y, r, mx, my, p, v) {
      let a = Math.sin(p * 1.5) * 0.54
      cam.position.set(
        Math.sin(a) * 570,
        21 + Math.sin(p * 2) * 64,
        Math.cos(a) * 570,
      )
      cam.lookAt(0, 0, 0)
      cam.fov = (2 * Math.atan((height * 158) / (2 * r * 570)) * 180) / Math.PI
      cam.setViewOffset(
        width,
        height,
        left + width / 2 - x,
        top + height / 2 - y - r * 0.19,
        cw,
        ch,
      )
      cam.updateProjectionMatrix()
      body.rotation.y = mx * 0.1 + 0.08
      actor.position.y = Math.sin(t * 1.5) * 1.7
      head.rotation.set(
        0.035 + my * 0.105 + 0.016 * Math.sin(t),
        0.11 + mx * 0.38 + a * 0.56,
        -0.04 - mx * 0.044,
      )
      hat.rotation.x = 0.042
      tassel.rotation.z = 0.08 * Math.sin(t * 1.8) + mx * 0.11
      edge.color.setHSL((0.02 + p * 0.087) % 1, 0.97, 0.58)
      key.position.x = -190 + mx * 95
      wind.value = t
      gust.value = v + Math.abs(mx)
      if (t - shadowTime > 0.09) {
        renderer.shadowMap.needsUpdate = true
        shadowTime = t
      }
      renderer.render(scene, cam)
    },
  }
}
