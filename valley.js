import { paintWarrior } from './automaton-3d.js'
const $ = (id) => document.getElementById(id)
const root = document.documentElement,
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
const tau = Math.PI * 2
function paint(w, h, anchor, cy, r) {
  let seed = 159
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const c = $('sky').getContext('2d')
  function poly(points, color) {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fill()
  }
  function disk(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function glow(x, y, size, a, b) {
    let g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  let bg = c.createLinearGradient(0, 0, 0, h)
  ;['#0a0a12', '#30202a', '#ba473b', '#170f19', '#07070c'].forEach((s, i) =>
    bg.addColorStop(i / 4, s),
  )
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  disk(anchor, cy, r * 2.6, glow(anchor, cy, r * 2.6, '#ff5c36e0', '#ff341000'))
  const sun = c.createLinearGradient(0, cy - r, 0, cy + r)
  sun.addColorStop(0, '#ff301e')
  sun.addColorStop(0.64, '#ff7947')
  sun.addColorStop(1, '#ffbd78')
  disk(anchor, cy, r, sun)
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = ['#ffad7177', '#ffad7133', '#ffad7122'][i]
    c.lineWidth = 0.8
    c.beginPath()
    c.arc(anchor, cy, r * [1.04, 1.065, 1.31][i], 0, tau)
    c.stroke()
  }
  for (let i = 0; i < 260; i++) {
    let x = w * rand(),
      y = rand() * cy * 1.38
    c.fillStyle = 'rgba(255,192,131,' + rand() * 0.65 + ')'
    c.fillRect(x, y, rand() * 1.9, 1.3)
    if (i % 6 === 0) {
      c.save()
      c.translate(x, y)
      c.scale(1, 0.036 + rand() * 0.04)
      disk(0, 0, r, glow(0, 0, r, '#ffba901e', '#ffba9000'))
      c.restore()
    }
  }
  // Ridgelines with successively sharper silhouettes and deeper mist
  for (let j = 0; j < 6; j++) {
    let y0 = cy + r * (0.12 + j * 0.33),
      points = [],
      noise = 0
    for (let x = -1; x < w + 5; x += 2) {
      noise = noise * 0.94 + (rand() - 0.5) * 4
      let y =
        y0 +
        r *
          (0.23 * Math.sin((x / r) * 3 + j * 2) +
            0.07 * Math.sin((x / r) * 8 + j) +
            0.044 * Math.cos((x / r) * 14 + j * 2) -
            Math.min(0.85, (Math.abs(x - anchor) / r) * 0.25)) +
        noise
      points.push([x, y])
      if (j > 2 && rand() < 0.48) {
        let size = rand() * j * j * 0.7
        points.push([x + 1, y - size], [x + 3, y])
      }
    }
    let ridge = c.createLinearGradient(0, y0 - r * 0.75, 0, y0 + r * 0.37)
    ridge.addColorStop(
      0,
      ['#793033', '#61272d', '#451c27', '#2b1521', '#1b111c', '#0e0c14'][j],
    )
    ridge.addColorStop(1, j < 4 ? '#c85a4688' : '#16101b')
    poly([...points, [w, h], [0, h]], ridge)
    if (j === 2) {
      const tower = (x, y, s) => {
        c.save()
        c.translate(x, y)
        c.scale(s, s)
        let ground = [[-240, 300]]
        for (let dx = -240; dx <= 240; dx += 5)
          ground.push([dx, Math.max(0, Math.abs(dx) - 22) * 0.87 + rand() * 10])
        poly([...ground, [240, 300]], '#25131d')
        c.fillStyle = '#22131d'
        c.fillRect(-2, -200, 4, 205)
        for (let k = 0; k < 5; k++) {
          let a = 38 - k * 4,
            b = -35 - k * 28
          c.fillStyle = '#25131d'
          c.fillRect(-a * 0.58, b, a * 1.16, 49)
          for (let n = -2; n <= 2; n++) {
            c.fillStyle = rand() < 0.4 ? '#ffac6699' : '#421d24'
            c.fillRect(n * 6 - 1, b + 4, 3, 8)
          }
          poly(
            [
              [-a * 1.3, b - 7],
              [-a, b - 3],
              [-a * 0.48, b - 8],
              [0, b - 27],
              [a * 0.48, b - 8],
              [a, b - 3],
              [a * 1.3, b - 7],
              [a, b + 1],
              [-a, b + 1],
            ],
            '#20111b',
          )
        }
        c.restore()
      }
      tower(anchor - r * 1.35, cy + r * 0.72, r / 220)
      tower(anchor + r * 1.49, cy + r * 0.55, r / 340)
    }
  }
  // Wind-blown pine branches
  function branch(x, y, a, len, d) {
    let dx = Math.cos(a) * len,
      dy = Math.sin(a) * len,
      th = len * 0.055
    poly(
      [
        [x - th, y + th],
        [x + dx, y + dy],
        [x + dx * 0.5, y + dy * 0.35 - th],
        [x + th, y - th],
      ],
      '#090a10',
    )
    if (d > 0)
      for (let i = 0; i < 3; i++) {
        let k = 0.55 + rand() * 0.45
        branch(
          x + dx * k,
          y + dy * k,
          a + (rand() - 0.5) * 1.7,
          len * (0.47 + rand() * 0.27),
          d - 1,
        )
      }
    else
      for (let i = 0; i < 13; i++) {
        c.fillStyle = '#100d15'
        c.beginPath()
        c.ellipse(
          x + dx + len * (rand() - 0.5),
          y + dy + len * 0.26 * (rand() - 0.5),
          rand() * len * 0.42,
          rand() * len * 0.125,
          -0.1,
          0,
          tau,
        )
        c.fill()
      }
  }
  branch(-12, h * 0.5, -1.18, Math.min(w * 0.12, h * 0.26), 5)
  branch(w + 15, h * 0.36, 3.85, Math.min(w * 0.1, h * 0.21), 5)
  for (let j = 0; j < 13; j++) {
    let x = anchor + r * (1 + rand() * 0.9),
      y = cy - r * (0.25 + rand() * 0.7),
      s = 3 + rand() * 6
    poly(
      [
        [x - s, y - s * 0.44],
        [x, y],
        [x + s, y - s * 0.74],
        [x, y + s * 0.38],
      ],
      '#190f18',
    )
  }
}
export function scene() {
  let w,
    h,
    cx,
    cy,
    r,
    scale,
    raf,
    then = 0,
    t = 0,
    frame = 0,
    three,
    loading = false,
    quality = 1.45,
    scroll = 0,
    target = 0,
    velocity = 0,
    x = 0,
    y = 0,
    mx = 0,
    my = 0,
    still = false,
    last = 0,
    slow = 0
  const sky = $('sky'),
    ink = $('ink'),
    fx = $('sparks'),
    world = $('world'),
    model = $('model')

  const sparks = Array.from({ length: 96 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
  ])
  function fit(canvas, width, height, d) {
    canvas.width = Math.round(width * d)
    canvas.height = Math.round(height * d)
    canvas.getContext('2d').setTransform(d, 0, 0, d, 0, 0)
  }
  function refresh() {
    const home = !$('home').hidden,
      phone = innerWidth <= 720
    root.classList.toggle('inside', home)
    still =
      reduced.matches ||
      root.classList.contains('lite') ||
      root.classList.contains('compact')
    $('motion').textContent = still ? '▶' : 'Ⅱ'
    $('motion').setAttribute(
      'aria-label',
      still ? 'Resume animation' : 'Pause animation',
    )
    $('motion').disabled = reduced.matches || root.classList.contains('compact')
    w = world.clientWidth
    h = world.clientHeight
    cx = w * (phone ? 0.5 : home ? 0.705 : 0.302)
    cy = phone ? (home ? 242 : 166) : h * 0.414
    r = phone
      ? Math.min(w * 0.324, home ? 152 : 115)
      : Math.min(w * 0.177, h * 0.278)
    scale = r / 158
    for (let canvas of [sky, ink, fx])
      fit(canvas, w, h, Math.min(devicePixelRatio, canvas === fx ? 1 : 1.6))
    paint(w, h, cx, cy, r)
    if (
      !three &&
      !loading &&
      !still &&
      navigator.onLine &&
      !navigator.connection?.saveData
    ) {
      loading = true
      import('./ronin.js')
        .then(({ create }) => {
          three = create(model)
          refresh()
        })
        .catch(() => {
          loading = false
          model.hidden = true
        })
    }
    model.hidden = !three || still
    ink.hidden = !model.hidden
    if (!model.hidden) three.size(w, h, quality)
    measure()
    wake()
  }
  function measure() {
    const nodes = [...document.querySelectorAll('#welcome,#overview,.chapter')]
    const top = scrollY + Math.min(innerHeight * 0.22, scrollY * 0.4 + 85)
    let n = 0
    if (!$('home').hidden)
      nodes.forEach((el, i) => {
        const next = nodes[i + 1],
          start = el.offsetTop
        if (top >= start)
          n =
            i +
            (next
              ? Math.min(1, (top - start) / Math.max(1, next.offsetTop - start))
              : 0)
      })
    velocity = Math.min(1, Math.abs(scrollY - last) / 75)
    last = scrollY
    target = scrollY < 1 ? 0 : n
    $('scrollmeter').value =
      scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
    const active = Math.floor(n + 0.09)
    document
      .querySelectorAll('#chapters a')
      .forEach((el, i) => el.setAttribute('aria-current', String(i === active)))
    wake()
  }
  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(draw)
  }
  function draw(now) {
    raf = 0
    const dt = Math.min(60, now - then)
    then = now
    if (document.hidden) return
    if (!still && dt > 28 && three && ++slow === 34) {
      quality = 0.92
      three.size(w, h, quality)
    }
    if (!still && slow > 45 && dt < 30) {
      wake()
      then = now - dt
      return
    }
    if (!still) t += dt * 0.001
    x += (mx - x) * 0.064
    y += (my - y) * 0.064
    scroll = still
      ? target
      : scroll + (target - scroll) * Math.min(1, dt * 0.009)
    velocity *= 0.87
    let phase = still ? 0 : Math.min(1, scroll),
      swing = still ? 0 : Math.sin(scroll * 1.46)
    if (still) {
      velocity = 0
      scroll = 0
    }
    let a = still ? 0 : x,
      b = still ? 0 : y
    const dx = r * (a * 0.046 + phase * (swing * 0.19 + (w > 720 ? 0.2 : 0))),
      dy = r * (b * 0.035 + 0.1 * phase * Math.sin(scroll * 2.45))
    const zoom =
      1 + phase * (0.035 + 0.16 * Math.cos(scroll * 2.15)) + velocity * 0.045
    sky.style.transform =
      'scale(1.06) translate(' + dx * 0.21 + 'px,' + dy * 0.21 + 'px)'
    world.style.setProperty(
      '--hue',
      Math.round(
        [0, 0, 15, 35, -30, -58, 176, 201, -17, 10, 0][Math.round(target)] || 0,
      ) + 'deg',
    )
    world.style.setProperty('--shade', String(phase * 0.39))
    if (!model.hidden)
      three.draw(t, cx + dx, cy + dy, r * zoom * 1.13, a, b, scroll, velocity)
    else {
      const c = ink.getContext('2d')
      c.clearRect(0, 0, w, h)
      c.save()
      c.translate(cx + dx, cy + dy + r * 0.22)
      c.scale(scale * zoom, scale * zoom)
      paintWarrior(
        c,
        (u, v, z) => {
          let k = 535 / (z + 250)
          return { x: u * k, y: -v * k, z, scale: k }
        },
        a * 0.52 + swing * 0.39,
        b * 0.31 - 0.36,
        t * 1000,
        0,
        0,
        { vermilion: true, sunGlow: '#ff492028', rimLight: '#fb6946' },
      )
      c.restore()
    }
    const c = fx.getContext('2d')
    c.clearRect(0, 0, w, h)
    for (let [u, v, p, q] of sparks) {
      let size = 1 + p * p * p * 6,
        px = (u * w + t * (4 + q * 21) + dx * q + 2 * w) % w,
        py =
          ((((v - t * (0.008 + p * 0.033) - scroll * 0.038 * q) % 1) + 1) % 1) *
          h
      c.save()
      c.translate(px, py)
      c.rotate(-0.65 + Math.sin(q * 70 + t) * 0.53)
      c.fillStyle = p > 0.9 ? '#ff361b99' : '#ff965aaf'
      if (size > 5) {
        c.shadowBlur = 10
        c.shadowColor = '#ff3211'
      }
      c.beginPath()
      c.ellipse(0, 0, size, size * 0.29, 0, 0, tau)
      c.fill()
      c.restore()
    }
    frame++
    if (!still) wake()
  }
  addEventListener(
    'pointermove',
    (e) => {
      mx = (e.clientX / innerWidth) * 2 - 1
      my = (e.clientY / innerHeight) * 2 - 1
    },
    { passive: true },
  )
  addEventListener('pointerdown', (e) => {
    if (!still && Math.hypot(cx - e.clientX, cy - e.clientY) < r) {
      my = -1
      y = 1
      velocity = 1
    }
  })
  addEventListener('scroll', measure, { passive: true })
  addEventListener('resize', refresh)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
    } else wake()
  })
  $('motion').onclick = () => {
    let lite = root.classList.toggle('lite')
    if (lite) localStorage.setItem('lh-lite', '1')
    else localStorage.removeItem('lh-lite')
    refresh()
  }
  $('screen').hidden = !document.fullscreenEnabled
  $('screen').onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {})
  model.addEventListener('webglcontextlost', () => {
    three = null
    loading = true
    refresh()
  })
  refresh()
  return { refresh, measure }
}
