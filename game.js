import { maps, spawn, clear, move, tick, sight } from './arena.js'
const $ = (id) => document.getElementById(id),
  world = location.hash === '#world',
  local = location.origin === 'http://127.0.0.1:8787'
addEventListener('hashchange', () => location.reload())
const tell = (t) => ($('notice').textContent = t)
if (world) {
  $('menu').hidden = true
  $('back').textContent = '← Classic Task Manager'
  $('back').href = './tasks.html'
}
async function init() {
  const T =
    await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')
  const canvas = $('view'),
    renderer = new T.WebGLRenderer({ canvas, antialias: false }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.035, 120)
  scene.add(camera)
  let scale = 1,
    low = false
  function resize() {
    renderer.setPixelRatio(low ? 0.65 : scale)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)
  $('quality').onclick = () => {
    low = !low
    $('quality').textContent = low ? 'Eco' : 'Auto'
    resize()
  }
  const orange = 0xff4928,
    ice = 0x46efff,
    dark = 0x1a1b34
  const cube = new T.BoxGeometry(),
    materials = new Map()
  function piece(
    parent,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    glow = false,
    geometry = cube,
  ) {
    const key = color + '-' + glow
    if (!materials.has(key))
      materials.set(
        key,
        glow
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({
              color,
              metalness: 0.32,
              roughness: 0.52,
            }),
      )
    const mesh = new T.Mesh(geometry, materials.get(key))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const sky = new T.HemisphereLight(0xffeaff, 0x8078ff, 1.85),
    sun = new T.DirectionalLight(0xffbb82, 3)
  sun.position.set(-9, 8, 4)
  scene.add(sky, sun)
  const disc = piece(
    scene,
    9,
    9,
    -42,
    7,
    7,
    1,
    0xffdb98,
    true,
    new T.CircleGeometry(1, 48),
  )
  const grid = new T.GridHelper(24, 24, 0x9681b6, 0x514564)
  grid.position.y = 0.005
  scene.add(grid)
  piece(scene, 0, -0.2, 0, 25, 0.4, 25, 0x292440)
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4,
      r = 19 + (i % 19),
      h = 4 + 9 * (1 + Math.sin(i * 23))
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    piece(scene, x, h / 2 - 4, z, 3, h, 3, 0x222140)
    piece(scene, x, h - 4, z, 3.03, 0.18, 3.03, i % 2 ? orange : ice, true)
  }
  let arena = new T.Group()
  scene.add(arena)
  function build(n) {
    arena.clear()
    scene.background = new T.Color(n ? 0x659ade : 0xe66c63)
    scene.fog = new T.FogExp2(n ? 0x579bd5 : 0xb85872, 0.035)
    disc.material.color.setHex(n ? 0xc1ffff : 0xffdb98)
    for (const [x, z, w, d] of [
      [-12.25, 0, 0.5, 24],
      [12.25, 0, 0.5, 24],
      [0, -12.25, 25, 0.5],
      [0, 12.25, 25, 0.5],
      ...maps[n],
    ]) {
      const h = Math.max(w, d) > 20 ? 2.4 : 3.3
      piece(arena, x, h / 2, z, w, h, d, dark)
      for (const y of [0.12, h - 0.18])
        piece(arena, x, y, z, w + 0.02, 0.055, d + 0.02, n ? ice : orange, true)
      for (const sign of [-1, 1])
        piece(
          arena,
          x + sign * (w / 2 - 0.14),
          h / 2,
          z,
          0.19,
          h,
          d + 0.08,
          0x64617a,
        )
    }
  }
  const bot = new T.Group()
  scene.add(bot)
  const sphere = new T.SphereGeometry(1, 20, 14)
  piece(bot, 0, 1.3, 0, 0.46, 0.57, 0.36, 0x41364c, false, sphere)
  piece(bot, 0, 1.94, 0, 0.32, 0.35, 0.32, dark, false, sphere)
  piece(bot, 0, 1.94, -0.23, 0.51, 0.105, 0.22, ice, true)
  piece(bot, 0, 1.43, -0.33, 0.36, 0.1, 0.1, orange, true)
  for (const s of [-1, 1]) {
    piece(bot, s * 0.21, 0.52, 0, 0.28, 1, 0.33, dark).rotation.z = s * 0.09
    piece(bot, s * 0.51, 1.49, 0, 0.21, 0.25, 0.26, orange, false, sphere)
    piece(bot, s * 0.54, 1.28, -0.26, 0.21, 0.27, 0.66, dark)
    piece(bot, s * 0.54, 1.3, -0.59, 0.15, 0.11, 0.02, ice, true)
  }
  const gun = new T.Group()
  camera.add(gun)
  gun.position.set(0.16, -0.17, -0.39)
  piece(gun, 0, 0, 0, 0.12, 0.14, 0.46, dark)
  piece(gun, 0, 0.065, -0.01, 0.09, 0.03, 0.36, 0x737186)
  piece(gun, 0, 0.088, 0.06, 0.045, 0.013, 0.08, ice, true)
  piece(gun, 0, 0, -0.28, 0.07, 0.08, 0.18, dark)
  const blast = piece(gun, 0, 0, -0.4, 0.06, 0.06, 0.13, 0xffc641, true, sphere)
  let m,
    playing = false,
    index = 0,
    room = null,
    aim = 0,
    ready = false,
    xpKey = 'relay:guest',
    xp = 0
  const keys = new Set(),
    stick = { x: 0, z: 0 }
  function reset() {
    keys.clear()
    stick.x = stick.z = 0
    $('stick').firstElementChild.style.transform = ''
  }
  addEventListener('blur', reset)
  addEventListener('keydown', (e) => {
    if (!playing) return
    keys.add(e.code)
    if (e.code === 'Space') e.preventDefault()
    if (world && e.code === 'KeyE' && !e.repeat) $('fire').click()
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  function drag(el, fn, end) {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      let x = e.clientX,
        y = e.clientY
      el.onpointermove = (v) => {
        if (v.pointerId === e.pointerId) fn(v.clientX - x, v.clientY - y)
      }
      el.onlostpointercapture = () => {
        el.onpointermove = null
        end()
      }
    }
  }
  drag(
    $('stick'),
    (x, y) => {
      const f = Math.max(34, Math.hypot(x, y))
      stick.x = x / f
      stick.z = -y / f
      $('stick').firstElementChild.style.transform =
        'translate(' + stick.x * 32 + 'px,' + -stick.z * 32 + 'px)'
    },
    reset,
  )
  let last = 0
  drag(
    canvas,
    (x) => {
      aim += (x - last) * 0.005
      last = x
    },
    () => (last = 0),
  )
  if (!world) {
    $('fire').onpointerdown = (e) => {
      $('fire').setPointerCapture(e.pointerId)
      keys.add('Space')
    }
    $('fire').onlostpointercapture = () => keys.delete('Space')
    $('aux').onclick = () => keys.add('KeyR')
  }
  function input() {
    const held = (k) => +keys.has(k)
    return {
      a: aim,
      x: held('KeyD') - held('KeyA') + stick.x,
      z: held('KeyW') - held('KeyS') + stick.z,
      fire: keys.has('Space'),
      reload: keys.has('KeyR'),
    }
  }
  function profile() {
    xp = Number(localStorage.getItem(xpKey)) || 0
    $('profile').textContent =
      (xpKey === 'relay:guest' ? 'Guest' : 'Pilot ' + xpKey.slice(-6)) +
      ' · Level ' +
      (1 + Math.floor(xp / 300)) +
      ' · ' +
      xp +
      ' XP on device'
  }
  function lobby(msg = '') {
    playing = false
    ready = false
    room = null
    reset()
    tell(msg)
    $('hud').hidden = true
    $('menu').hidden = false
    $('stats').textContent = 'GAMING ARENA'
    profile()
    build($('map').selectedIndex)
  }
  function start(net = false) {
    m = {
      map: $('map').selectedIndex,
      players: [spawn(0), spawn(1)],
      bot: !net,
    }
    index = room?.index || 0
    aim = m.players[index].a
    playing = true
    ready = !net
    $('menu').hidden = true
    $('hud').hidden = false
    tell('')
    build(m.map)
  }
  $('map').onchange = () => build($('map').selectedIndex)
  $('start').onclick = () => start()
  $('quit').onclick = () => {
    if (room) post({ ...room, action: 'leave' }).catch(() => {})
    if (world) location.assign('./tasks.html')
    else lobby()
  }

  async function post(data) {
    const res = await fetch('/arena', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) throw Error()
    return res.json()
  }
  async function duel(action) {
    const code = action === 'join' ? prompt('Room code')?.trim() : null
    if (action === 'join' && !code) return
    $('network').hidden = true
    $('start').disabled = true
    let session
    try {
      session = await post({ action, code, map: $('map').selectedIndex })
      room = session
      start(true)
      while (room === session) {
        const state = await post({ ...session, ...input() })
        if (room !== session) return
        keys.delete('KeyR')
        if (!ready && state.ready) build(state.map)
        m = state
        ready = state.ready
        tell(ready ? '' : 'Waiting for player · ' + session.code)
        if (m.winner != null) {
          lobby(m.winner === index ? 'Duel won' : 'Duel lost')
          return
        }
        await new Promise((r) => setTimeout(r, 45))
      }
    } catch {
      if (!session || room === session)
        lobby('Room unavailable or disconnected')
    } finally {
      $('network').hidden = false
      $('start').disabled = false
    }
  }
  let refresh = () => {}
  if (world) {
    const { openSession, saveSection, isDemoMode } =
      await import('./session.js')
    const data = await openSession(true)
    let state = data.tasks ?? { tasks: [] },
      selected = 0,
      busy = false
    const uid = isDemoMode()
      ? 'demo'
      : (await import('./firebase-sync.js')).current()
    const key = 'relay-room:' + uid
    const style = JSON.parse(
      localStorage.getItem(key) || '{"slots":{},"map":0}',
    )
    function persist() {
      localStorage.setItem(key, JSON.stringify(style))
    }
    $('map').selectedIndex = style.map
    start()
    $('tasks').hidden = false
    $('aux').textContent = 'Locate'
    $('quit').textContent = 'Classic'
    const gem = piece(
      scene,
      0,
      1,
      0,
      0.42,
      0.62,
      0.42,
      ice,
      true,
      new T.OctahedronGeometry(),
    )
    function show() {
      const t = state.tasks[selected]
      $('title').textContent = t
        ? selected +
          1 +
          ' / ' +
          state.tasks.length +
          ' · ' +
          t.title +
          (t.done ? ' ✓' : '')
        : 'Add a task to light the beacon'
      for (const id of ['fire', 'place', 'prev', 'next', 'aux'])
        $(id).disabled = !t
      gem.visible = !!t
      if (!t) return
      const locations = [
        [0, -6],
        [8, 2],
        [-8, -2],
        [0, 6],
      ]
      const [x, z] = style.slots['#' + t.id] || locations[selected % 4]
      gem.position.set(x, 1, z)
      gem.material.color.setHex(t.done ? 0x61ff86 : 0xffcb40)
      $('fire').textContent = t.done ? 'Done ✓' : 'Finish'
      $('fire').disabled = !!t.done
    }
    function locate() {
      const p = m.players[0]
      aim = Math.atan2(gem.position.x - p.x, p.z - gem.position.z)
    }
    $('aux').onclick = locate
    for (const [id, d] of [
      ['prev', -1],
      ['next', 1],
    ])
      $(id).onclick = () => {
        if (busy) return
        selected = (selected + d + state.tasks.length) % state.tasks.length
        show()
        locate()
      }
    $('place').onclick = () => {
      const p = m.players[0]
      style.slots['#' + state.tasks[selected].id] = [p.x, p.z]
      persist()
      show()
    }
    $('theme').onclick = () => {
      style.map = 1 - style.map
      style.slots = {}
      if (!confirm('Switch room and reset beacon positions?')) {
        Object.assign(
          style,
          JSON.parse(localStorage.getItem(key) || '{"slots":{},"map":0}'),
        )
        return
      }
      persist()
      location.reload()
    }
    async function save(tasks, sel) {
      if (busy) return
      busy = true
      try {
        const next = { ...state, tasks }
        await saveSection('tasks', next)
        state = next
        selected = sel
        show()
        locate()
      } catch {
        alert('Save failed. Reload to check for changes.')
      } finally {
        busy = false
      }
    }
    $('add').onclick = () => {
      const title = prompt('Task title (150 characters max)')?.trim()
      if (title && title.length <= 150)
        save(
          [
            { title, id: crypto.randomUUID(), priority: 'Normal', done: false },
            ...state.tasks,
          ],
          0,
        )
    }
    function distance() {
      const p = m.players[0]
      return Math.hypot(gem.position.x - p.x, gem.position.z - p.z)
    }
    $('fire').onclick = () => {
      if (distance() < 2 && sight(m.map, m.players[0], gem.position))
        save(
          state.tasks.map((t, i) =>
            i === selected ? { ...t, done: true } : t,
          ),
          selected,
        )
    }
    refresh = (time) => {
      gem.rotation.y = time * 0.001
      gem.position.y = 1.25 + 0.13 * Math.sin(time * 0.002)
      $('stats').textContent =
        state.tasks.filter((t) => t.done).length * 10 + ' Task XP'
      tell(
        !gem.visible
          ? ''
          : distance() < 2
            ? 'Beacon reached · E or Finish'
            : Math.ceil(distance()) + ' m · W A S D or stick',
      )
    }
    show()
    locate()
  } else {
    lobby()
    if (local) {
      $('network').hidden = false
      for (const id of ['join', 'queue', 'create'])
        $(id).onclick = () => duel(id)
      $('back').hidden = true
    } else if (sessionStorage.getItem('lh-demo-tab-v3') !== 'yes') {
      import('./firebase-sync.js')
        .then((f) => f.identify())
        .then(async (uid) => {
          if (!uid) return
          const hash = await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(uid),
          )
          xpKey =
            'relay:' +
            Array.from(new Uint8Array(hash).slice(0, 12), (x) =>
              x.toString(16).padStart(2, '0'),
            ).join('')
          profile()
        })
        .catch(() => {})
    }
    $('start').disabled = false
    $('start').textContent = '▶　 Train against bot'
  }
  let before = 0,
    frames = 0,
    elapsed = 0,
    step = 0
  function frame(time) {
    requestAnimationFrame(frame)
    if (document.hidden || (low && time - before < 32)) return
    const dt = Math.min(0.06, (time - before) / 1000)
    before = time
    if (!low && (elapsed += dt) > 2) {
      const prior = scale
      scale = Math.max(
        0.55,
        Math.min(1.5, scale + (frames < 86 ? -0.15 : frames > 112 ? 0.1 : 0)),
      )
      frames = elapsed = 0
      if (scale !== prior) resize()
    }
    frames++
    bot.visible = gun.visible = !world
    if (!playing) {
      camera.position.set(0, 1.55, 4)
      camera.rotation.set(0, 0.24, 0)
      bot.position.set(0, 0.05 * Math.sin(time * 0.002), 1.35)
      bot.rotation.y = 3.5 + 0.26 * Math.sin(time * 0.0006)
      gun.visible = false
    } else {
      aim += dt * 2.4 * (keys.has('ArrowRight') - keys.has('ArrowLeft'))
      const p = m.players[index],
        q = m.players[1 - index]
      if (world) {
        move(m.map, p, input(), dt)
        refresh(time)
      } else {
        if (!room) {
          step += dt
          while (step >= 0.02) {
            const a = Math.atan2(p.x - q.x, q.z - p.z)
            tick(
              m,
              [
                input(),
                {
                  a,
                  x: Math.sin(time * 0.001) * 0.6,
                  z: Math.hypot(p.x - q.x, p.z - q.z) > 6 ? 0.45 : 0,
                  fire: true,
                },
              ],
              0.02,
            )
            keys.delete('KeyR')
            step -= 0.02
            if (m.winner != null) {
              const gained = 10 * p.score + (m.winner === 0 ? 50 : 0)
              localStorage.setItem(xpKey, xp + gained)
              lobby(
                (m.winner === 0 ? 'Victory' : 'Defeat') +
                  ' · ' +
                  p.score +
                  ' – ' +
                  q.score +
                  ' · +' +
                  gained +
                  ' XP',
              )
              return
            }
          }
        }
        bot.visible = ready
        bot.position.set(q.x, 0, q.z)
        bot.rotation.y = -q.a
        blast.visible = p.flash > 0
        gun.position.z = -0.39 + Math.max(0, p.flash) * 0.45
        gun.rotation.x = p.reload > 0 ? -0.8 : 0
        $('stats').textContent =
          p.hp +
          ' HP　 ' +
          p.score +
          ' : ' +
          q.score +
          '　 ' +
          (p.reload > 0 ? 'Reloading' : p.ammo + ' / 16')
        $('aim').textContent = p.hit > 0 ? '✕' : '＋'
      }
      camera.position.set(p.x, 1.5, p.z)
      camera.rotation.set(0, -aim, 0)
    }
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
}
init().catch((e) => {
  console.error(e)
  tell('Unable to load 3D. Check WebGL and your connection.')
})
