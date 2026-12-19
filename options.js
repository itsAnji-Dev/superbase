const $ = (id) => document.getElementById(id)
export function configure(renderer, software, quality) {
  const mobile = matchMedia('(pointer:coarse)').matches
  const defaults = {
    graphics: 'auto',
    limit: '60',
    meter: false,
    shadows: !mobile,
    motion: 80,
    layout: 'classic',
    touchSize: 100,
    opacity: 90,
    scopeSpeed: 48,
  }
  const state = { ...defaults }
  try {
    Object.assign(
      state,
      JSON.parse(localStorage.getItem('iron:display') || '{}'),
    )
  } catch {}
  function apply() {
    quality(state.graphics)
    renderer.shadowMap.enabled =
      state.graphics !== 'eco' && !software && state.shadows
    $('meterText').hidden = !state.meter
    document.body.classList.toggle('claw', state.layout === 'claw')
    document.body.style.setProperty('--control-scale', state.touchSize / 100)
    document.body.style.setProperty('--control-opacity', state.opacity / 100)
    $('quality').textContent = state.graphics
  }
  function fill() {
    for (const k in defaults) {
      const control = $(k),
        check = control.type === 'checkbox'
      if (check) control.checked = state[k]
      else control.value = state[k]
      control.oninput = () => {
        state[k] = check ? control.checked : control.value
        localStorage.setItem('iron:display', JSON.stringify(state))
        apply()
      }
    }
    apply()
  }
  $('quality').onclick = () => {
    $('graphics').value = state.graphics === 'eco' ? 'auto' : 'eco'
    $('graphics').oninput()
  }
  $('restoreDefaults').onclick = () => {
    Object.assign(state, defaults)
    localStorage.removeItem('iron:display')
    fill()
  }
  $('expand').hidden = !document.fullscreenEnabled
  $('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('expand').textContent = 'Fullscreen unavailable'
    }
  }
  document.addEventListener('fullscreenchange', () => {
    $('expand').textContent = document.fullscreenElement
      ? 'Exit full screen'
      : 'Full screen'
  })
  fill()
  let next = 0,
    frames = 0,
    stamp = 0
  return {
    get graphics() {
      return state.graphics
    },
    get target() {
      return Math.min(+state.limit || 60, 60)
    },
    get motion() {
      return state.motion
    },
    get scopeSpeed() {
      return state.scopeSpeed
    },
    frame(t, playing) {
      const cap = Math.min(
        +state.limit || Infinity,
        state.graphics === 'eco' ? 30 : !playing && mobile ? 30 : Infinity,
      )
      if (t + 1 < next) return false
      const period = 1000 / cap
      next = Math.max(next + period, t + period * 0.55)
      frames++
      if (t - stamp > 700) {
        if (state.meter)
          $('meterText').textContent =
            Math.round((frames * 1000) / (t - stamp)) + ' FPS'
        stamp = t
        frames = 0
      }
      return true
    },
  }
}
