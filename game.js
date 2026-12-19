import { layoutEditor } from './hud-editor.js'
import { configure } from './options.js'
import { perspective } from './perspective.js'
import { maps, radius, spawn, clear, move, sight } from './arena.js'
import { advance, flagBases } from './battle.js'
import { createLobby } from './squad.js'
const $ = (id) => document.getElementById(id),
  world = location.hash === '#world',
  local = location.origin === 'http://127.0.0.1:8787'
addEventListener('hashchange', () => location.reload())
const tell = (t) => ($('notice').textContent = t)
if (world) {
  document.body.classList.add('taskWorld')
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
    renderer.setPixelRatio(
      low
        ? 0.65
        : Math.min(scale, Math.sqrt(2800000 / (innerWidth * innerHeight))),
    )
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
  const { lineup, gun, update, build, drawPlayers } = await foundry(
    renderer,
    scene,
    camera,
    world,
    (i, n) => ($('start').textContent = 'Loading models · ' + i + ' / ' + n),
  )
  const options = configure(renderer, software, (quality) => {
    low = quality === 'eco'
    scale =
      quality === 'high' ? 1.4 : quality === 'mid' ? 1 : software ? 0.75 : 0.94
    resize()
  })
  const editor = world ? null : layoutEditor()
  const pov = perspective(camera, gun)
  let third =
    new URL(location.href).searchParams.get('view') === 'shoulder' ||
    localStorage.getItem('iron:view') === 'shoulder'
  function showView() {
    $('perspective').textContent = third
      ? 'View · Over shoulder'
      : 'View · First person'
  }
  $('perspective').onclick = () => {
    third = !third
    localStorage.setItem('iron:view', third ? 'shoulder' : 'first')
    showView()
  }
  showView()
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

  const heard = []
  function cue(hz, volume = 0.06, duration = 0.09, pan = 0, delay = 0) {
    if (!audio || muted) return
    const at = audio.currentTime + delay
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      stereo = audio.createStereoPanner()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(hz * 0.44, at + duration)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    stereo.pan.value = pan
    osc.connect(gain).connect(stereo).connect(audio.destination)
    osc.start(at)
    osc.stop(at + duration)
  }
  // A boot contact has a short low impact followed by a softer surface scrape.
  let texture
  function contact(volume, pan, duration, cutoff, weight) {
    if (!audio || muted) return
    if (!texture) {
      texture = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
      const samples = texture.getChannelData(0)
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1
    }
    const t = audio.currentTime
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain(),
      stereo = audio.createStereoPanner()
    stereo.pan.value = pan
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(cutoff, t)
    filter.frequency.exponentialRampToValueAtTime(290, t + duration)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    noise.buffer = texture
    noise
      .connect(filter)
      .connect(gain)
      .connect(stereo)
      .connect(audio.destination)
    noise.start(t, Math.random() * 0.22, duration)
    if (weight) cue(99 + Math.random() * 17, volume * weight, 0.126, pan)
  }
  function surround(game, me) {
    for (const [j, q] of game.players.entries()) {
      const last = heard[j]
      if (last && q.alive) {
        const x = q.x - me.x,
          z = q.z - me.z,
          d = Math.hypot(x, z),
          angle = (x * Math.cos(aim) + z * Math.sin(aim)) / (d || 1)
        const pan = Math.max(-1, Math.min(1, angle))
        if (q !== me && q.shot > last.shot)
          sound(false, pan, 0.56 / (1 + d * 0.065), q.slot)
        if (q === me && q.kills > last.kills) {
          cue(1100, 0.08)
          cue(1600, 0.06, 0.14, 0, 0.065)
        } else if (q === me && q.hit > last.hit && q.hit > 0) cue(1350, 0.055)
        if (q === me && q.reload > 0 && last.reload <= 0) {
          cue(560, 0.07)
          cue(950, 0.04, 0.07, 0, 0.24)
          cue(730, 0.065, 0.08, 0, 1.13)
        }
        if (q === me && q.med > last.med && q.med > 0) cue(2100, 0.04, 0.18)
        if (q === me && q.slot !== last.slot) cue(465)
        const speed = Math.hypot(q.vx, q.vz)
        const volume = (q === me ? 0.115 : 0.18) / (1 + d * 0.18)
        const cut = game.map === 1 ? 1100 : 2050
        if (q.land > last.land + 0.1)
          contact(volume * 1.7, pan, 0.29, cut, 0.77)
        if (q.slide > last.slide + 0.1)
          contact(volume * 1.24, pan, 0.67, cut * 1.25, 0.27)
        if (!q.slide && !q.y && speed > 0.18 && last.alive) {
          const stride =
            q.low > 0.5 ? 0.36 : speed < 2 ? 0.55 : 0.74 + 0.2 * (speed - 3)
          last.dist += Math.min(0.42, Math.hypot(q.x - last.x, q.z - last.z))
          if (last.dist >= stride) {
            last.dist -= stride
            contact(
              volume * (q.duck ? 0.36 : 1 + 0.38 * q.sprint),
              pan,
              0.19,
              cut,
              0.46,
            )
          }
        } else last.dist = 0
      }
      heard[j] = {
        shot: q.shot,
        slot: q.slot,
        kills: q.kills,
        med: q.med,
        hit: q.hit,
        reload: q.reload,
        x: q.x,
        z: q.z,
        dist: last?.dist || 0,
        slide: q.slide,
        land: q.land,
        alive: q.alive,
      }
    }
  }
  function sound(hit = false, pan = 0, level = 1, weapon = slot) {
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
        volume.gain.value = 0.32 * level
        node.playbackRate.value = weapon ? 0.86 : 1
        const stereo = audio.createStereoPanner()
        stereo.pan.value = pan
        node.buffer = report
        node.connect(volume).connect(stereo).connect(audio.destination)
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
    club,
    prediction,
    lastShot = 0,
    wasAlive = true
  const keys = new Set(),
    stick = { x: 0, z: 0 }
  let paused = false,
    tipTimer
  addEventListener('keydown', (e) => {
    if (playing && room?.hosted && !$('chatDialog').open && !e.repeat) {
      if (e.code === 'KeyM') $('mic').click()
      if (e.code === 'KeyL') $('speaker').click()
    }
  })
  function pauseGame() {
    if (!playing || world || room) return
    paused = !paused
    $('hud').classList.remove('locked')
    if (paused) document.exitPointerLock?.()
    reset()
    $('pause').textContent = paused ? 'Resume' : 'Pause'
    tell(paused ? 'Paused · Select Resume or press P' : '')
  }
  $('pause').onclick = pauseGame
  $('chatDialog').addEventListener('beforetoggle', reset)
  let reloadUntil = 0,
    jumpUntil = 0
  function reset() {
    reloadUntil = jumpUntil = 0
    keys.clear()
    for (const id of ['leanLeft', 'leanRight'])
      $(id).setAttribute('aria-pressed', 'false')
    scope = false
    $('duck').setAttribute('aria-pressed', 'false')
    releaseStick()
  }
  function releaseStick() {
    stick.x = stick.z = 0
    stick.sprint = false
    $('stick').firstElementChild.style.transform = ''
  }
  addEventListener('blur', reset)
  addEventListener('keydown', (e) => {
    if (
      !playing ||
      $('chatDialog').open ||
      /INPUT|SELECT/.test(e.target.tagName)
    )
      return
    if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyP'].includes(e.code))
      $('controlsTip').hidden = true
    if (e.code === 'KeyP' && !e.repeat) pauseGame()
    if (paused) return
    if (!e.repeat && e.code === 'KeyR') reloadUntil = performance.now() + 155
    if (!e.repeat && e.code === 'Space') jumpUntil = performance.now() + 120
    keys.add(e.code)
    if (e.code === 'KeyX' && !e.repeat) slot = 1 - slot
    if (e.code === 'Digit1' && !e.altKey) slot = 0
    if (e.code === 'Digit2' && !e.altKey) slot = 1
    if (!world && e.code === 'Enter' && !e.repeat && room?.hosted) {
      $('openChat').click()
      return
    }
    if (!world && e.code === 'KeyV' && !e.repeat) $('perspective').click()
    if (e.code === 'AltLeft') e.preventDefault()
    if (e.code === 'Space') e.preventDefault()
    if (
      e.code === 'Escape' &&
      !room &&
      !world &&
      !paused &&
      !document.pointerLockElement
    )
      pauseGame()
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
      const radius = $('stick').getBoundingClientRect().width * 0.4
      const f = Math.max(radius, Math.hypot(x, y))
      stick.sprint = Math.hypot(x, y) > radius * 1.48
      stick.x = x / f
      stick.z = -y / f
      $('stick').firstElementChild.style.transform =
        'translate(' +
        stick.x * radius * 0.75 +
        'px,' +
        -stick.z * radius * 0.75 +
        'px)'
    },
    releaseStick,
  )

  function look(dx, dy) {
    const gain =
      Number($('sens').value) * 0.00055 * (scope ? options.scopeSpeed / 100 : 1)
    aim += dx * gain
    pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * gain))
  }
  let last = 0,
    lastY = 0
  drag(
    canvas,
    (x, y) => {
      if (playing && !paused && !document.pointerLockElement)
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
      if (e.button === 0) keys.add('Fire')
      if (e.button === 2) scope = true
    })
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) keys.delete('Fire')
      if (e.button === 2) scope = false
    })
    document.addEventListener('pointerlockchange', () => {
      reset()
      if (document.pointerLockElement) $('controlsTip').hidden = true
      $('hud').classList.toggle('locked', !!document.pointerLockElement)
    })
    $('duck').onclick = () => {
      const down = !keys.has('KeyC')
      if (down) keys.add('KeyC')
      else keys.delete('KeyC')
      $('duck').setAttribute('aria-pressed', String(down))
    }
    for (const [id, key] of [
      ['leanLeft', 'KeyQ'],
      ['leanRight', 'KeyE'],
    ]) {
      $(id).onclick = () => {
        const on = !keys.has(key)
        keys.delete('KeyQ')
        keys.delete('KeyE')
        if (on) keys.add(key)
        $('leanLeft').setAttribute('aria-pressed', String(keys.has('KeyQ')))
        $('leanRight').setAttribute('aria-pressed', String(keys.has('KeyE')))
      }
    }
    $('switchView').onclick = () => $('perspective').click()
    $('swap').onclick = () => (slot = 1 - slot)
    $('zoom').onclick = () => (scope = !scope)
    $('jump').onclick = () => {
      keys.add('TouchJump')
      setTimeout(() => keys.delete('TouchJump'), 180)
    }

    $('fire').onpointerdown = (e) => {
      $('controlsTip').hidden = true
      $('fire').setPointerCapture(e.pointerId)
      keys.add('Fire')
    }
    $('fire').onlostpointercapture = () => keys.delete('Fire')
    $('aux').onclick = () => {
      reloadUntil = performance.now() + 155
    }
  }
  function input() {
    const held = (k) => +keys.has(k)
    return {
      a: aim,
      pitch,
      slot,
      lean: world ? 0 : held('KeyE') - held('KeyQ'),
      ads: scope,
      walk: keys.has('AltLeft'),
      run: keys.has('ShiftLeft') || keys.has('ShiftRight') || !!stick.sprint,
      duck: keys.has('KeyC'),
      jump:
        performance.now() < jumpUntil ||
        keys.has('Space') ||
        keys.has('TouchJump'),
      x: held('KeyD') - held('KeyA') + stick.x,
      z: held('KeyW') - held('KeyS') + stick.z,
      fire: keys.has('Fire') || keys.has('KeyF'),
      reload: performance.now() < reloadUntil || keys.has('KeyR'),
    }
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
    $('radio').hidden = false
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
    club?.profile()
    document.body.classList.remove('active-match', 'battle')
    $('matchUI').hidden = true
    $('board').hidden = true
    drawPlayers(null)
    build($('map').selectedIndex)
  }
  let before = 0,
    frames = 0,
    elapsed = 0
  function start(net = false) {
    editor?.close()
    if (!world && !muted && window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume()
    }
    pitch = 0
    document.body.classList.add('active-match')
    reset()
    document.activeElement?.blur()
    lastShot = 0
    heard.length = 0
    wasAlive = true
    pov.reset()
    ads = 0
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
    aim = m.players[index]?.a || 0
    paused = false
    $('hud').classList.remove('locked')
    $('pause').hidden = net || world
    $('pause').textContent = 'Pause'
    $('radar').hidden = world
    frames = elapsed = 0
    playing = true
    ready = !net
    $('menu').hidden = true
    $('hud').hidden = false
    tell('')
    build(m.map)
  }

  $('quit').onclick = () => {
    if (world) location.assign('./tasks.html')
    else if (room?.casual) lobby()
    else club.leave()
  }
  let step = 0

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
    club = createLobby({
      local,
      build,
      casual,
      exit: lobby,
      unlock() {
        if (!muted && window.AudioContext) {
          audio ??= new AudioContext()
          audio.resume()
        }
      },
      read() {
        const k = input()
        keys.delete('KeyR')
        return k
      },
      begin(game, seat, net) {
        room = net ? { index: seat, hosted: true } : null
        start(net)
        m = game
        index = seat
        ready = true
        slot = game.players[seat].slot
        aim = game.players[seat].a
        prediction = { ...game.players[seat] }
        lastShot = game.players[seat].shot
        build(game.map)
        document.body.classList.add('battle')
        $('matchUI').hidden = false
        $('count').textContent = ''
        $('pingTeam').textContent = 'On my way'
        $('controlsTip').hidden = false
        clearTimeout(tipTimer)
        tipTimer = setTimeout(() => ($('controlsTip').hidden = true), 5800)
      },
      snapshot(game) {
        m = game
      },
    })
  }

  const radar = $('radar').getContext('2d')
  function plot(p) {
    const px = 60 / radius(m.map)
    radar.clearRect(0, 0, 132, 132)
    radar.fillStyle = '#fff7'
    for (const [x, z, w, d] of maps[m.map])
      radar.fillRect(
        66 + px * (x - w / 2),
        66 + px * (z - d / 2),
        w * px,
        d * px,
      )
    radar.save()
    radar.translate(66 + p.x * px, 66 + p.z * px)
    radar.rotate(aim)
    radar.fillStyle = '#93ffdd'
    radar.beginPath()
    radar.moveTo(0, -7)
    radar.lineTo(-5, 4)
    radar.lineTo(5, 4)
    radar.fill()
    radar.restore()

    function dot(x, z, color, r = 4) {
      radar.fillStyle = color
      radar.beginPath()
      radar.arc(66 + x * px, 66 + z * px, r, 0, 7)
      radar.fill()
    }
    if (m.mode === 'point') dot(...m.zone, '#ffb23899', Math.max(4, px * 2.75))
    if (m.mode === 'flag')
      flagBases(m.map).forEach(([x, z], i) => {
        const c = m.players[m.flags[i]]
        dot(c?.x ?? x, c?.z ?? z, i === p.team ? '#5edfff' : '#ffb233', 6)
      })
    for (const [x, z, t] of m.packs || []) if (t <= 0) dot(x, z, '#78ff98', 2.5)
    if (ready)
      for (const other of m.players)
        if (other !== p && other.alive !== false) {
          if (m.mode && other.team === p.team) dot(other.x, other.z, '#73deff')
          else if (
            other.flash > 0 ||
            (m.elapsed - other.lastShot < 0.55 && other.shot)
          )
            dot(other.x, other.z, '#ff6339')
        }
  }

  function frame(time) {
    requestAnimationFrame(frame)
    if ((playing && paused) || document.hidden || !options.frame(time, playing))
      return
    const dt = Math.min(0.12, (time - before) / 1000)
    before = time
    const target = playing ? options.target : 30
    if (!software && options.graphics === 'auto' && (elapsed += dt) > 2) {
      const prior = scale
      scale = Math.max(
        0.55,
        Math.min(
          1.5,
          scale +
            (frames < target * 1.55 ? -0.15 : frames > target * 1.89 ? 0.1 : 0),
        ),
      )
      frames = elapsed = 0
      if (scale !== prior) resize()
    }
    frames++
    gun.visible = !world
    update(
      dt,
      slot,
      playing && m.players[index].flash > 0,
      playing
        ? Math.max(0, m.players[index].reload / (m.mode ? 1.35 : 1.1))
        : 0,
    )
    ads +=
      ((scope && !(playing && m.players[index].reload > 0) ? 1 : 0) - ads) *
      Math.min(1, dt * 14)
    let body = null
    if (!playing || world) {
      camera.fov = 63
      camera.updateProjectionMatrix()
    }
    if (!playing) {
      lineup(club?.members() || [], time, dt)
      gun.visible = false
    } else {
      aim += dt * 2.4 * (keys.has('ArrowRight') - keys.has('ArrowLeft'))
      const p = m.players[index]
      if (world) {
        move(m.map, p, input(), dt)
        refresh(time)
      } else {
        if (!room) {
          step += dt
          while (step >= 0.025) {
            advance(m, [input()])
            keys.delete('KeyR')
            step -= 0.025
            if (m.winner != null) {
              club.finish(m)
              return
            }
          }
        }
        if (m.mode) {
          if (p.alive && !wasAlive) {
            aim = index % 2 ? Math.PI : 0
            pitch = 0
            scope = false
            pov.reset()
            prediction = { ...p }
          }
          wasAlive = p.alive
          surround(m, p)
          club.hud(m, index)
        }
        plot(p)
        if (m.mode ? p.shot > lastShot : p.ammo < lastAmmo) sound()
        if (m.mode) lastShot = p.shot
        $('aim').style.color = p.hit > 0 ? '#ff9f62' : 'white'
        $('aim').style.opacity = scope && p.hit <= 0 ? '0.25' : '1'
        $('hud').classList.toggle('locked', !!document.pointerLockElement)
        if (p.hp < lastHP) {
          sound(true)
          $('hud').animate([{ boxShadow: 'inset 0 0 130px #ff2600' }, {}], 330)
        }
        lastHP = p.hp
        lastAmmo = p.ammo
        if (!m.mode)
          $('stats').textContent =
            p.hp +
            ' HP　 ' +
            p.score +
            ' : ' +
            m.players[1 - index].score +
            '　 ' +
            (p.reload > 0 ? 'Reloading' : p.ammo + ' / 16')
        $('reloadStage').hidden = !(p.reload > 0)
        if (p.reload > 0)
          $('reloadStage').style.setProperty(
            '--loaded',
            100 - (100 * p.reload) / (m.mode ? 1.35 : 1.1) + '%',
          )
        $('aim').textContent = p.hit > 0 ? '✕' : '＋'
      }

      let view = p
      if (room?.hosted && p.alive) {
        const k = input()
        move(m.map, prediction, k, Math.min(0.06, dt))
        const easing = 1 - Math.exp(-dt * 10)
        const target = { ...p }
        move(m.map, target, k, Math.min(0.135, 0.028 + club.latency / 1000))
        for (const axis of ['x', 'z', 'y'])
          prediction[axis] += (target[axis] - prediction[axis]) * easing
        if (
          !clear(m.map, prediction.x, prediction.z, 0.35) ||
          Math.hypot(prediction.x - p.x, prediction.z - p.z) > 1.65
        )
          prediction = { ...p }
        view = prediction
      }
      if (world) {
        camera.position.set(view.x, view.y + 1.5, view.z)
        camera.rotation.set(pitch, -aim, 0, 'YXZ')
      } else {
        body = pov.follow(m, p, view, dt, {
          motion: options.motion / 100,
          aim,
          pitch,
          ads,
          slot,
          third: third && ready,
          fov: Number($('fov').value),
        })
        $('aim').style.top = body ? '42%' : '50%'
        drawPlayers(ready ? m : null, index, time, dt, body)
      }
    }
    renderer.autoClear = true
    gun.visible = false
    renderer.render(scene, camera)
    if (!body && playing && !world && m.players[index].alive !== false) {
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
