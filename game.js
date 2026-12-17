import { maps, pursuit, spawn, clear, move, tick, sight } from './arena.js'
// Set to the reviewed HTTPS service origin and allow it in game.html after provisioning.
const matchOrigin = ''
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
  const T = await import('./three-local.js')
  const canvas = $('view'),
    renderer = new T.WebGLRenderer({ canvas, antialias: false }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.035, 120)
  scene.add(camera)
  const gl = renderer.getContext(),
    provider = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    provider &&
    /SwiftShader|llvmpipe|basic render/i.test(
      gl.getParameter(provider.UNMASKED_RENDERER_WEBGL),
    )
  let scale = software ? 0.75 : 1,
    low = localStorage.getItem('ironQuality') === 'eco'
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
    localStorage.setItem('ironQuality', low ? 'eco' : 'auto')
    renderer.shadowMap.enabled = !low && !software
    $('quality').textContent = low ? 'Eco' : 'Auto'
    resize()
  }

  $('quality').textContent = low ? 'Eco' : 'Auto'
  const { foundry } = await import('./foundry.js')
  const { bot, gun, animate, update, build } = await foundry(
    renderer,
    scene,
    camera,
    world,
    (i, n) => ($('start').textContent = 'Loading models · ' + i + ' / ' + n),
  )
  const viewModel = new T.Scene(),
    weaponCamera = new T.PerspectiveCamera(52, camera.aspect, 0.015, 4)
  viewModel.add(weaponCamera)
  weaponCamera.add(gun)
  viewModel.add(new T.HemisphereLight(0xfff4e7, 0x9aadc0, 1.8))
  const fill = new T.DirectionalLight(0xffd5a0, 3)
  fill.position.set(-1, 2, 0)
  viewModel.add(fill)
  renderer.shadowMap.enabled = !low && !software
  let pitch = 0,
    scope = false,
    slot = 0,
    ads = 0,
    audio,
    muted = localStorage.getItem('ironMuted') === 'yes',
    lastAmmo = 16,
    lastHP = 100
  $('sound').textContent = muted ? 'Audio off' : 'Audio on'
  $('sound').onclick = () => {
    muted = !muted
    localStorage.setItem('ironMuted', muted ? 'yes' : 'no')
    $('sound').textContent = muted ? 'Audio off' : 'Audio on'
  }
  $('sens').value = localStorage.getItem('ironSens') || 5
  $('sens').oninput = () => localStorage.setItem('ironSens', $('sens').value)
  let report
  if (!world)
    fetch('./report.ogg')
      .then((r) => r.arrayBuffer())
      .then((b) => (report = b))
      .catch(() => {})
  function sound(hit = false) {
    if (!audio || muted) return
    if (!hit && report) {
      if (report instanceof ArrayBuffer) {
        const raw = report
        report = null
        audio
          .decodeAudioData(raw)
          .then((b) => (report = b))
          .catch(() => {})
      } else {
        const node = audio.createBufferSource(),
          volume = audio.createGain()
        volume.gain.value = 0.32
        node.buffer = report
        node.connect(volume).connect(audio.destination)
        node.start()
        return
      }
    }
    const buf = audio.createBuffer(
        1,
        Math.floor(audio.sampleRate * 0.23),
        audio.sampleRate,
      ),
      samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * Math.exp((-i / samples.length) * 6)
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter()
    filter.frequency.value = hit ? 3300 : 1100
    filter.type = hit ? 'bandpass' : 'lowpass'
    noise.buffer = buf
    noise.connect(filter).connect(audio.destination)
    noise.start()
  }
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
  let paused = false
  function pauseGame() {
    if (!playing || world || room) return
    paused = !paused
    $('hud').classList.remove('locked')
    if (paused) document.exitPointerLock?.()
    reset()
    $('pause').textContent = paused ? 'Resume' : 'Pause'
    tell(paused ? 'Paused · Press P to resume' : '')
  }
  $('pause').onclick = pauseGame
  function reset() {
    keys.clear()
    scope = false
    stick.x = stick.z = 0
    $('stick').firstElementChild.style.transform = ''
  }
  addEventListener('blur', reset)
  addEventListener('keydown', (e) => {
    if (!playing) return
    if (e.code === 'KeyP' && !e.repeat) pauseGame()
    if (paused) return
    keys.add(e.code)
    if (e.code === 'KeyQ' && !e.repeat) slot = 1 - slot
    if (e.code === 'Space') e.preventDefault()
    if (world && e.code === 'KeyE' && !e.repeat) $('fire').click()
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  function drag(el, fn, end) {
    el.onpointerdown = (e) => {
      if (document.pointerLockElement) return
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

  function look(dx, dy) {
    const gain = Number($('sens').value) * 0.00055 * (scope ? 0.48 : 1)
    aim += dx * gain
    pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * gain))
  }
  let last = 0,
    lastY = 0
  drag(
    canvas,
    (x, y) => {
      if (!document.pointerLockElement)
        look((x - last) * 1.6, (y - lastY) * 1.6)
      last = x
      lastY = y
    },
    () => {
      last = lastY = 0
    },
  )
  $('combat').hidden = world
  if (!world) {
    canvas.oncontextmenu = (e) => e.preventDefault()
    document.addEventListener('mousemove', (e) => {
      if (playing && document.pointerLockElement === canvas)
        look(e.movementX, e.movementY)
    })
    canvas.addEventListener('mousedown', (e) => {
      if (
        !playing ||
        !ready ||
        paused ||
        e.sourceCapabilities?.firesTouchEvents
      )
        return
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.()?.catch(() => {})
        return
      }
      if (e.button === 0) keys.add('Space')
      if (e.button === 2) scope = true
    })
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) keys.delete('Space')
      if (e.button === 2) scope = false
    })
    document.addEventListener('pointerlockchange', () => {
      reset()
      $('hud').classList.toggle('locked', !!document.pointerLockElement)
    })
    $('swap').onclick = () => (slot = 1 - slot)
    $('zoom').onclick = () => (scope = !scope)
    $('jump').onclick = () => {
      keys.add('KeyF')
      setTimeout(() => keys.delete('KeyF'), 180)
    }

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
      pitch,
      slot,
      run: keys.has('ShiftLeft'),
      duck: keys.has('KeyC'),
      jump: keys.has('KeyF'),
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
  let closeLink
  async function casual(mode) {
    const code =
      mode === 'join'
        ? prompt('Enter the 12-character room code')?.trim().toLowerCase()
        : null
    if (mode === 'join' && !/^[a-f0-9]{12}$/.test(code || '')) {
      if (code) tell('Check the 12-character code')
      return
    }
    const session = (room = { casual: true, index: mode === 'join' ? 1 : 0 })
    start(true)
    tell('Contacting free lobby…')
    const stop = (msg) => {
      if (session === room) lobby(msg)
    }
    try {
      const { connect } = await import('./link.js')
      if (session !== room) return
      closeLink = connect(
        mode,
        code,
        m.map,
        () => {
          const k = input()
          keys.delete('KeyR')
          return k
        },
        (state, side) => {
          if (session !== room) return
          if (!ready) {
            index = side
            aim = state.players[side].a
            ready = true
            $('copy').hidden = true
            tell('')
            build(state.map)
          }
          m = state
        },
        (msg, invite) => {
          tell(msg)
          if (invite) {
            $('copy').hidden = false
            $('copy').value = invite
            $('copy').onclick = () => $('copy').select()
          }
        },
        stop,
      )
    } catch {
      stop('Could not start the online lobby.')
    }
  }
  addEventListener('pagehide', () => closeLink?.())
  function lobby(msg = '') {
    closeLink?.()
    closeLink = null
    $('copy').hidden = true
    playing = false
    document.exitPointerLock?.()
    pitch = 0
    scope = false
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
    if (!world && !muted && window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume()
    }
    pitch = 0
    waypoint = null
    step = 0
    slot = 0
    lastAmmo = 16
    lastHP = 100
    m = {
      map: $('map').selectedIndex,
      players: [spawn(0), spawn(1)],
      bot: !net,
    }
    index = room?.index || 0
    aim = m.players[index].a
    paused = false
    $('hud').classList.remove('locked')
    $('pause').hidden = net || world
    $('pause').textContent = 'Pause'
    $('radar').hidden = world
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
    if (room && !room.casual) post({ ...room, action: 'leave' }).catch(() => {})
    if (world) location.assign('./tasks.html')
    else lobby()
  }

  async function post(data) {
    const res = await fetch(matchOrigin + '/arena', {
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
      const identity = local
        ? undefined
        : await (await import('./firebase-sync.js')).arenaIdentity()
      if (!local && !identity) throw Error()
      session = await post({
        action,
        code,
        map: $('map').selectedIndex,
        identity,
      })
      room = session
      start(true)
      while (room === session) {
        let state
        for (let attempt = 0; attempt < 3; attempt++) {
          if (room !== session) return
          try {
            state = await post({ ...session, ...input() })
            break
          } catch (error) {
            if (attempt === 2) throw error
            tell('Reconnecting…')
            await new Promise((r) => setTimeout(r, 460))
          }
        }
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
  let waypoint,
    nextRoute = 0,
    step = 0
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

    const gem = new T.Mesh(
      new T.OctahedronGeometry(0.34),
      new T.MeshBasicMaterial(),
    )
    scene.add(gem)
    const other = new T.InstancedMesh(
      gem.geometry,
      new T.MeshBasicMaterial({ color: 0x68eafa }),
      48,
    )
    other.frustumCulled = false
    scene.add(other)
    $('edit').onclick = () => {
      const t = state.tasks[selected]
      if (!t || busy) return
      const title = prompt('Edit task', t.title)?.trim()
      if (title && title.length <= 150)
        save(
          state.tasks.map((r, i) => (i === selected ? { ...r, title } : r)),
          selected,
        )
    }
    function show() {
      other.count = 0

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
      for (const id of ['edit', 'fire', 'place', 'prev', 'next', 'aux'])
        $(id).disabled = !t
      $('fire').hidden = !t
      gem.visible = !!t
      if (!t) return
      const locations = [
        [0, -6],
        [8, 2],
        [-8, -2],
        [0, 6],
      ]
      for (let u = -10; u <= 10; u += 3)
        for (let v = -10; v <= 10; v += 3)
          if (clear(m.map, u, v, 1)) locations.push([u, v])
      const pos = (r, i) =>
        style.slots['#' + r.id] || locations[i % locations.length]
      state.tasks.slice(0, 48).forEach((r, i) => {
        if (i !== selected && !r.done) {
          const [u, v] = pos(r, i)
          other.setMatrixAt(
            other.count++,
            new T.Matrix4().makeScale(0.65, 0.65, 0.65).setPosition(u, 1.35, v),
          )
        }
      })
      other.instanceMatrix.needsUpdate = true
      const [x, z] = pos(t, selected)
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
    {
      $('casual').hidden = !!(local || matchOrigin)
      $('network').hidden = false
      for (const id of ['join', 'queue', 'create'])
        $(id).onclick = () => (local || matchOrigin ? duel(id) : casual(id))
      $('back').hidden = local
    }
    if (!local && sessionStorage.getItem('lh-demo-tab-v3') !== 'yes') {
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
  const radar = $('radar').getContext('2d')
  function plot(p, q) {
    radar.clearRect(0, 0, 132, 132)
    radar.fillStyle = '#fff7'
    for (const [x, z, w, d] of maps[m.map])
      radar.fillRect(66 + 5 * (x - w / 2), 66 + 5 * (z - d / 2), w * 5, d * 5)
    radar.save()
    radar.translate(66 + p.x * 5, 66 + p.z * 5)
    radar.rotate(aim)
    radar.fillStyle = '#93ffdd'
    radar.beginPath()
    radar.moveTo(0, -7)
    radar.lineTo(-5, 4)
    radar.lineTo(5, 4)
    radar.fill()
    radar.restore()
    if (ready && q.flash > 0) {
      radar.fillStyle = '#ff7344'
      radar.beginPath()
      radar.arc(66 + 5 * q.x, 66 + 5 * q.z, 5, 0, 7)
      radar.fill()
    }
  }
  let before = 0,
    frames = 0,
    elapsed = 0
  function frame(time) {
    requestAnimationFrame(frame)
    if ((playing && paused) || document.hidden || (low && time - before < 32))
      return
    const dt = Math.min(0.12, (time - before) / 1000)
    before = time
    if (!software && !low && (elapsed += dt) > 2) {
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
    update(
      dt,
      slot,
      playing && m.players[index].flash > 0,
      playing ? Math.max(0, m.players[index].reload / 1.1) : 0,
    )
    ads += ((scope ? 1 : 0) - ads) * Math.min(1, dt * 14)
    camera.fov = 68 - 24 * ads
    camera.updateProjectionMatrix()
    if (!playing) {
      animate('Idle')
      camera.position.set(0, 1.33, innerWidth > 720 ? 3.39 : 3.95)
      camera.rotation.set(0, innerWidth > 720 ? 0.32 : 0.16, 0)
      bot.position.set(0, 0, 1.82)
      bot.rotation.y = -0.62 + 0.16 * Math.sin(time * 0.0006)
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
            const visible = sight(m.map, q, p)
            if (!visible && (!waypoint || time >= nextRoute)) {
              waypoint = pursuit(m.map, q, p)
              nextRoute = time + 260
            }
            const target = visible ? p : waypoint
            const a = Math.atan2(target.x - q.x, q.z - target.z)
            tick(
              m,
              [
                input(),
                {
                  a,
                  x: visible ? Math.sin(time * 0.001) * 0.54 : 0,
                  z: !visible
                    ? 0.8
                    : Math.hypot(p.x - q.x, p.z - q.z) > 6
                      ? 0.45
                      : 0,
                  fire: visible,
                  pitch: Math.atan2(
                    p.y - q.y - (p.duck ? 0.6 : 0),
                    Math.hypot(p.x - q.x, p.z - q.z),
                  ),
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
        plot(p, q)
        bot.visible = ready
        if (Math.hypot(q.x - bot.position.x, q.z - bot.position.z) > 0.001)
          bot.userData.moved = time
        bot.position.set(q.x, q.y, q.z)
        bot.rotation.y = Math.PI - q.a
        animate(
          q.y
            ? 'Jump'
            : q.duck
              ? 'Duck'
              : q.flash > 0 || time - bot.userData.moved > 170
                ? 'Idle_Shoot'
                : 'Run_Gun',
        )
        const kick = Math.max(0, p.flash),
          reload = Math.sin((Math.max(0, p.reload) * Math.PI) / 1.1)
        const walking = Math.min(1, Math.hypot(input().x, input().z))
        gun.position.set(
          Math.min(0.072, camera.aspect * 0.064) * (1 - ads) +
            0.003 * (1 - ads) * walking * Math.sin(time * 0.009),
          -0.139 +
            (slot ? 0.0064 : 0.0143) * ads -
            0.004 * (1 - ads) * walking * Math.cos(time * 0.018) -
            0.06 * reload,
          -0.315 + 0.028 * ads + 0.19 * kick,
        )
        gun.rotation.set(
          0.32 * kick - 0.32 * reload,
          0.045 * (1 - ads),
          0.04 * (1 - ads) - 0.7 * reload,
        )
        if (p.ammo < lastAmmo) sound()
        $('aim').style.opacity = scope && p.hit <= 0 ? '0.25' : '1'
        $('hud').classList.toggle('locked', !!document.pointerLockElement)
        if (p.hp < lastHP) {
          sound(true)
          $('hud').animate([{ boxShadow: 'inset 0 0 130px #ff2600' }, {}], 330)
        }
        lastHP = p.hp
        lastAmmo = p.ammo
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
      camera.position.set(p.x, p.y + (p.duck ? 1 : 1.5), p.z)
      camera.rotation.set(pitch, -aim, 0, 'YXZ')
    }
    renderer.autoClear = true
    gun.visible = false
    renderer.render(scene, camera)
    if (playing && !world) {
      renderer.autoClear = false
      renderer.clearDepth()
      gun.visible = true
      viewModel.environment = scene.environment
      weaponCamera.fov = Math.max(52, Math.min(86, 65 / camera.aspect))
      weaponCamera.aspect = camera.aspect
      weaponCamera.updateProjectionMatrix()
      renderer.render(viewModel, weaponCamera)
    }
  }
  requestAnimationFrame(frame)
}
init().catch((e) => {
  console.error(e)
  tell('Unable to load 3D. Check WebGL and your connection.')
})
