import * as T from './three-local.js'
import { basin, maps } from './arena.js'

// One persistent set of source meshes, batched by the same instancer as the depot.
export function landscape() {
  let seed = 1711
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cache = new Map()
  function model(shape, color) {
    const key = shape + color
    if (!cache.has(key))
      cache.set(
        key,
        new T.Mesh(
          shape === 'round'
            ? new T.CylinderGeometry(0.5, 0.5, 1, 20)
            : new T.BoxGeometry(),
          new T.MeshStandardMaterial({ color, roughness: 0.91 }),
        ),
      )
    return cache.get(key)
  }
  function surface(size) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    return [canvas.getContext('2d'), texture]
  }
  const [ctx, leaves] = surface(512)
  // Cutout branches, with a small amount of sky showing through each crown.
  ctx.lineCap = 'round'
  for (let i = 0; i < 150; i++) {
    const h = 478 - 3.1 * i
    const dx =
      (i % 2 ? 1 : -1) *
      (6 + h * 0.45) *
      (0.33 + random() * 0.68) *
      (0.74 + Math.sin(h * 0.121) * 0.26)
    const dy = 6 + random() * 32
    ctx.strokeStyle = ['#172e27', '#26392c', '#314838', '#47563d', '#20352e'][
      i % 5
    ]
    const line = (x, y, u, v, w) => {
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(u, v)
      ctx.stroke()
    }
    line(256, h, 256 + dx, h + dy, 4)
    for (let j = 0; j < 44; j++) {
      const t = random(),
        x = 256 + dx * t,
        y = h + dy * t,
        l = 2 + random() * 24
      line(
        x,
        y,
        x + l * Math.sign(dx),
        y - 23 + random() * 42,
        2 + random() * 4,
      )
    }
  }
  const fir = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshStandardMaterial({
      map: leaves,
      alphaTest: 0.43,
      side: T.DoubleSide,
    }),
  )
  const [c, dust] = surface(1536)
  c.scale(12, 12)
  c.translate(64, 64)
  c.fillStyle = '#9784518a'
  c.fillRect(-64, -64, 128, 128)
  for (let i = 0; i < 1700; i++) {
    const x = random() * 128 - 64,
      z = random() * 128 - 64,
      r = random() * 6 + 1
    const g = c.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, i % 3 ? '#50532668' : '#ca87488a')
    g.addColorStop(1, '#8e7b4900')
    c.fillStyle = g
    c.fillRect(x - r, z - r, r * 2, r * 2)
  }
  for (let j = 0; j < 2; j++) {
    c.fillStyle = '#59402f80'
    c.fillRect(-4.6, -60, 9.2, 120)
    c.fillStyle = '#22232491'
    c.fillRect(-3.5, -60, 7, 120)
    c.fillStyle = '#fff3c990'
    for (const side of [-1, 1]) c.fillRect(side * 3.21, -60, 0.085, 120)
    c.fillStyle = '#ffd278c0'
    for (let k = -55; k <= 55; k += 5)
      if (Math.abs(k) > 4) c.fillRect(-0.063, k - 1, 0.126, 2.2)
    for (let i = 0; i < 300; i++) {
      const offset = (random() - 0.5) * 7
      c.fillStyle = i % 2 ? '#b5b3af0b' : '#0a0b0c0d'
      c.fillRect(offset, random() * 120 - 60, 0.2 * random(), random() * 8)
    }
    c.rotate(Math.PI / 2)
  }
  for (let i = 0; i < 55000; i++) {
    c.fillStyle = i % 2 ? '#130e0b24' : '#ffc78a22'
    c.fillRect(random() * 120 - 60, random() * 120 - 60, random() * 0.32, 0.08)
  }
  for (const [x, z, w, d, type] of maps[basin]) {
    c.fillStyle = '#17120956'
    c.fillRect(x - w * 0.48, z - d * 0.51, w * 1.13 + 0.46, d * 1.09 + 0.36)
    if (type === 'pine') {
      c.beginPath()
      c.ellipse(x, z, 2.3, 1.4, 0, 0, Math.PI * 2)
      c.fillStyle = '#2c331e55'
      c.fill()
    }
  }
  // Blend the road markings into the lit stone to keep ground shadows and normal detail.
  const [blades, grassMap] = surface(128)
  for (let i = 0; i < 108; i++) {
    const x = 20 + random() * 88
    blades.fillStyle = ['#7b7140', '#b3975b', '#655e32', '#8e8145'][i % 4]
    blades.beginPath()
    blades.moveTo(x, 128)
    blades.lineTo(x + (random() - 0.5) * 67, random() * 105)
    blades.lineTo(x + 4, 128)
    blades.fill()
  }
  const tuft = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshStandardMaterial({
      map: grassMap,
      alphaTest: 0.45,
      side: T.DoubleSide,
    }),
  )
  tuft.name = 'grass'
  const coated = new T.MeshStandardMaterial()
  coated.onBeforeCompile = (shader) => {
    shader.uniforms.paving = { value: dust }
    shader.fragmentShader =
      'uniform sampler2D paving;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    vec4 overlay=texture2D(paving,vMapUv/25.);
    diffuseColor.rgb=mix(diffuseColor.rgb,overlay.rgb,overlay.a*.89);`,
      )
  }
  const hills = new T.PlaneGeometry(310, 310, 156, 156)
  hills.rotateX(-Math.PI / 2)
  const pos = hills.attributes.position
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const t = Math.min(
      1,
      Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 56) / 42),
    )
    const h =
      -0.28 +
      t *
        (19 +
          6 * Math.cos(x * 0.165 + z * 0.074) +
          7 * Math.sin(z * 0.2 - x * 0.073) +
          random() * 6) +
      t * t * 9
    pos.setY(i, h)
    const color = new T.Color(
      h > 31 ? 0xceba98 : h > 11 ? 0x85644d : 0x695533,
    ).multiplyScalar(0.68 + random() * 0.52)
    colors.push(color.r, color.g, color.b)
  }
  hills.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  hills.computeVertexNormals()
  const ridge = new T.Mesh(
    hills,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  )
  return (place, assets, floor) => {
    if (floor.material !== coated) {
      for (const id of ['map', 'normalMap', 'roughnessMap'])
        coated[id] = floor.material[id]
      floor.material = coated
    }
    seed = 361
    const box = (x, y, z, w, h, d, col, a = 0) =>
      place(model('box', col), x, y, z, a, w, h, d)
    const round = (x, y, z, w, h, col) =>
      place(model('round', col), x, y, z, 0, w, h, w)
    const tree = (x, z) => {
      const h = 5.4 + random() * 8.6,
        spread = 0.32 + random() * 0.38
      round(x, h * 0.42, z, 0.63, h * 0.84, 0x39291d)
      for (let i = 0; i < 3; i++)
        place(
          fir,
          x,
          h * 0.61,
          z,
          (i * Math.PI) / 3 + x,
          h * spread,
          h * 0.82,
          1,
        )
    }
    place(ridge, 0, 0, 0)
    for (let i = 0; i < 420; i++) {
      const x = random() * 111 - 55.5,
        z = random() * 111 - 55.5
      if (Math.min(Math.abs(x), Math.abs(z)) < 5.3) continue
      for (let j = 0; j < 6; j++) {
        const h = 0.14 + random() * 0.38
        place(
          tuft,
          x + random() * 1.3,
          h * 0.47,
          z + random() * 1.5,
          random() * Math.PI,
          h * 2.1,
          h,
          1,
        )
      }
    }
    const iron = 0x333738,
      rust = 0x994124,
      cream = 0xc7b491
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        s = Math.sin(a),
        v = Math.cos(a)
      for (let j = -54; j <= 54; j += 4) {
        const x = j * v + 56.3 * s,
          z = 56.3 * v - j * s
        box(x, 0.8, z, 0.15, 1.6, 0.15, iron, a)
        for (const y of [0.53, 1.2]) box(x, y, z, 4, 0.12, 0.1, cream, a)
        if (j % 12 === 2) box(x, 1.52, z, 0.48, 0.48, 0.2, rust, a)
        if (random() > 0.27)
          tree(x + (3 + random() * 6) * s, z + (3 + random() * 6) * v)
      }
    }
    for (const [x, z, w, d, kind] of maps[basin]) {
      if (kind === 'pine') tree(x, z)
      if (kind === 'tower') {
        box(x, 3, z, 5, 6, 5, 0x877d68)
        box(x, 6.3, z, 6, 0.6, 6, iron)
        box(x, 7.4, z, 4.9, 1.8, 4.9, 0x27363b)
        box(x, 8.4, z, 6, 0.4, 6, rust)
        for (const side of [-1, 1])
          for (const j of [-2.4, 0, 2.4]) {
            box(x + j, 7.5, z + side * 2.46, 0.18, 2, 0.18, cream)
            box(x + side * 2.46, 7.5, z + j, 0.18, 2, 0.18, cream)
          }
        round(x, 10, z, 0.16, 5, iron)
        round(x, 12.5, z, 0.34, 0.4, rust)
        place(assets.aircon.scene, x, 8.65, z - 1, 0, 1.4)
      }
      if (kind === 'tank') {
        const h = 6 + random() * 3
        round(x, h / 2, z, w, h, cream)
        round(x, h * 0.66, z, w + 0.05, 1.05, rust)
        for (let k = 0; k < 6; k++)
          round(x, (h * k) / 5, z, w + 0.13, 0.1, iron)
        round(x, h + 0.6, z, 1.15, 1.2, iron)
        for (let j = 0; j < 2; j++)
          box(x + 0.48 * j, h / 2, z + 2.53, 0.065, h, 0.07, iron)
        for (let j = 0.3; j < h; j += 0.36)
          box(x + 0.24, j, z + 2.54, 0.55, 0.05, 0.08, iron)
      }
      if (kind === 'hangar') {
        const tint = x > 0 ? 0x616c6b : 0x8e5538
        box(x, 2.45, z, w, 4.9, d, tint)
        box(x, 5, z, w + 0.65, 0.28, d + 0.65, iron)
        box(x, 0.45, z, w + 0.08, 0.9, d + 0.08, 0x726655)
        for (const side of [-1, 1]) {
          const front = z + (side * d) / 2
          box(x, 2.04, front, 4, 4, 0.16, iron)
          for (let i = 0; i < 12; i++)
            box(x, 0.23 + i * 0.31, front, 3.87, 0.24, 0.2, 0x515659)
          for (let i = -w / 2; i <= w / 2; i += 0.5)
            if (Math.abs(i) > 2) box(x + i, 2.5, front, 0.07, 4.9, 0.16, iron)
          for (let i = -d / 2; i <= d / 2; i += 1.5)
            box(x + (side * w) / 2, 3.3, z + i, 0.2, 1.36, 1.29, 0x26383e)
          place(assets.aircon.scene, x + side * 3, 5.15, z, side, 1.55)
        }
      }
      if (kind === 'car')
        place(assets.car.scene, x, 0, z, w > d ? Math.PI / 2 : 0, 1.05)
    }
  }
}
