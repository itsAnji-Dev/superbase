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
export function scene(moduleId = null) {
  let w,
    h,
    cx,
    cy,
    r,
    scale,
    raf,
    then = 0,
    t = 0,
    three,
    loading = false,
    quality = 1.18,
    scroll = 0,
    target = 0,
    velocity = 0,
    x = 0,
    y = 0,
    mx = 0,
    my = 0,
    still = false,
    last = 0,
    slow = 0,
    samples = 0,
    cheap = 0,
    active = -1,
    stops = [],
    maxScroll = 1,
    links = [],
    sunAngle = -1,
    lastShade = -1
  const sky = $('sky'),
    ink = $('ink'),
    fx = $('sparks'),
    world = $('world'),
    model = $('model')

  // Decorative layers are painted once, then moved by the compositor.
  const halo = document.createElement('div')
  halo.className = 'sun-dial'
  world.insertBefore(halo, model)
  const flare = document.createElement('div')
  flare.className = 'flare'
  world.append(flare)
  Array.from({ length: 12 }, (_, i) => {
    const leaf = document.createElement('span')
    leaf.className = 'leaf'
    leaf.style.cssText =
      'left:' +
      ((i * 37) % 97) +
      '%;animation-delay:-' +
      i * 2.7 +
      's;animation-duration:' +
      (10 + (i % 6) * 2) +
      's'
    world.append(leaf)
    return leaf
  })
  const sparks = Array.from({ length: 60 }, () => [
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
    cx = w * (phone ? 0.5 : moduleId ? 0.77 : home ? 0.705 : 0.302)
    cy = phone ? (moduleId ? 153 : home ? 242 : 166) : h * 0.414
    r = phone
      ? Math.min(w * 0.324, moduleId ? 99 : home ? 152 : 115)
      : Math.min(w * (moduleId ? 0.153 : 0.177), h * 0.278)
    scale = r / 158
    Object.assign(halo.style, {
      left: cx - r * 1.175 + 'px',
      top: cy - r * 1.175 + 'px',
      width: 2.35 * r + 'px',
      height: 2.35 * r + 'px',
    })
    Object.assign(flare.style, {
      left: cx - r + 'px',
      top: cy - r * 0.8 + 'px',
      width: 2 * r + 'px',
      height: 2 * r + 'px',
    })
    for (let canvas of [sky, ink, fx])
      fit(canvas, w, h, Math.min(devicePixelRatio, canvas === fx ? 1 : 1.6))
    paint(w, h, cx, cy, r)
    paintDust()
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
    if (!model.hidden) three.size(w, h, quality, cx, cy, r)
    measure()
    wake()
  }
  const meter = $('scrollmeter')
  function measure() {
    stops = [...document.querySelectorAll('#welcome,#overview,.chapter')].map(
      (el) => el.getBoundingClientRect().top + scrollY,
    )
    links = [...document.querySelectorAll('#chapters a')]
    maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    active = -1
    track()
  }
  function track() {
    const pos = Math.max(0, scrollY),
      top = pos + Math.min(h * 0.22, pos * 0.4 + 85)
    let n = 0
    for (let i = 1; i < stops.length; i++) {
      if (top < stops[i]) {
        n =
          i -
          1 +
          Math.max(
            0,
            (top - stops[i - 1]) / Math.max(1, stops[i] - stops[i - 1]),
          )
        break
      }
      n = i
    }
    velocity = Math.min(1, Math.abs(pos - last) / 85)
    last = pos
    target = moduleId ? (pos / maxScroll) * 0.86 : pos < 1 ? 0 : n
    meter.value = pos / maxScroll
    const index = Math.floor(n + 0.07)
    if (index !== active) {
      active = index
      links.forEach((a, i) =>
        a.setAttribute('aria-current', String(i === index)),
      )
    }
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
    // Adjust resolution over rolling windows without discarding any input frames.
    if (!still && three && dt > 0) {
      slow += dt > 24 ? 1 : 0
      if (++samples >= 100) {
        cheap = slow < 3 ? cheap + 1 : 0
        const next = slow > 15 ? 0.88 : cheap >= 3 ? 1.18 : quality
        if (next !== quality) {
          quality = next
          three.size(w, h, quality, cx, cy, r)
          cheap = 0
        }
        samples = slow = 0
      }
    }
    if (!still) t += dt * 0.001
    x += (mx - x) * (1 - Math.exp(-dt / 105))
    y += (my - y) * (1 - Math.exp(-dt / 105))
    scroll = still
      ? target
      : scroll + (target - scroll) * (1 - Math.exp(-dt / 82))
    velocity *= Math.exp(-dt / 110)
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
    const hue = moduleId
      ? {
          tasks: 0,
          money: 16,
          assets: 27,
          invest: -28,
          portfolio: -53,
          collections: -12,
        }[moduleId] || 0
      : [0, 0, 15, 35, -30, -58, 176, 201, -17, 10, 0][Math.round(target)] || 0
    if (hue !== sunAngle) {
      sunAngle = hue
      sky.style.setProperty('--hue', hue + 'deg')
    }
    const shade = Math.round(phase * 40)
    if (shade !== lastShade) {
      lastShade = shade
      world.style.setProperty('--shade', String(shade / 40))
    }
    if (!model.hidden)
      three.draw(
        t,
        cx + dx,
        cy + dy,
        r * zoom * 1.13,
        a,
        b,
        scroll +
          (moduleId
            ? {
                tasks: 0.2,
                money: -0.24,
                invest: 0.56,
                assets: -0.54,
                collections: 0.34,
                portfolio: -0.16,
              }[moduleId] || 0
            : 0),
        velocity,
      )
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
    if (!still) wake()
  }
  function paintDust() {
    const c = fx.getContext('2d')
    c.clearRect(0, 0, w, h)
    for (let [u, v, p, q] of sparks) {
      let size = 1 + p * p * p * 6,
        px = u * w,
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
      if (e.target.closest('button,a,input,dialog,.card,select')) return
      flare.animate(
        [
          { transform: 'scale(.25)', opacity: 0 },
          { transform: 'scale(.55)', opacity: 0.9, offset: 0.25 },
          { transform: 'scale(1.45)', opacity: 0 },
        ],
        { duration: 760, easing: 'ease-out' },
      )
      my = -1
      y = 1
      velocity = 1
    }
  })
  addEventListener('scroll', track, { passive: true })
  new ResizeObserver(measure).observe($('home'))
  let resizeTimer
  addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(refresh, 120)
  })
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
