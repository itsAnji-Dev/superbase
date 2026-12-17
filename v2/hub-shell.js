import { scene } from './valley.js'
let deferredInstallPrompt = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferredInstallPrompt = e
})
function initSettingsPopover() {
  const trigger = document.getElementById('settings-trigger')
  const wrap = trigger?.closest('.settings-hub-wrap')
  if (!trigger || !wrap) return

  let popover = wrap.querySelector('.settings-popover-card')
  if (!popover) {
    popover = document.createElement('div')
    popover.className = 'settings-popover-card'
    popover.hidden = true
    popover.innerHTML = `
      <div class="settings-pop-head">
        <span>LifeHub</span>
        
      </div>
      <div class="settings-pop-list">
        <button type="button" class="settings-row-btn" data-action="home">
          <span></span><span>Overview</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="install">
          <span></span><span>Install App</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="refresh">
          <span></span><span>Check for Updates</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="signout">
          <span></span><span>Sign Out</span>
        </button>
      </div>
    `
    wrap.appendChild(popover)
  }

  trigger.addEventListener('click', (e) => {
    e.stopPropagation()
    popover.hidden = !popover.hidden
  })

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) popover.hidden = true
  })

  popover.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]')
    if (!btn) return
    const action = btn.getAttribute('data-action')
    popover.hidden = true

    if (action === 'home') {
      location.assign('./index.html')
    } else if (action === 'install') {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt()
        await deferredInstallPrompt.userChoice
        deferredInstallPrompt = null
      } else {
        const modal = document.getElementById('install-modal')
        if (modal) modal.hidden = false
        else
          alert(
            'Use the browser menu to install LifeHub or add it to your Home Screen.',
          )
      }
    } else if (action === 'refresh') {
      await navigator.serviceWorker
        ?.getRegistration()
        .then((reg) => reg?.update())
        .catch(() => {})
      window.location.reload()
    } else if (action === 'signout') {
      try {
        const fb = await import('./session.js')
        if (typeof fb.signOutUser === 'function') await fb.signOutUser()
      } catch (_) {
        return alert('Could not sign out. Retry.')
      }
      location.assign('./index.html')
    }
  })
}

const paths = [
  'M4 12l5 5L20 6',
  'M3 6h18v13H3zM15 11h6v4h-6zM5 6l12-4v4',
  'M3 18L10 11l4 4 7-10M15 5h6v6',
  'M12 2L2 8v9l10 5 10-5V8zM2 8l10 5 10-5M12 13v9',
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3',
  'M2 13l10-8 10 8zM6 16l4 2m8-2-4 2',
  'M4 6h16l2 13-6-4H8l-6 4zM6 11h5M8.5 8.5v5M16 10h2M15 12h2',
]
const page = document.body.dataset.space
const nav = document.querySelector('nav.hud-capsule')
const tags = [
  'tasks',
  'money',
  'invest',
  'assets',
  'collections',
  'portfolio',
  'immersive',
  'game',
]
const labels = [
  'Tasks',
  'Money',
  'Investments',
  'Assets',
  'Collections',
  'Portfolio',
  'Studio',
  'Arena',
]
for (const [i, k] of tags.entries()) {
  const link = document.createElement('a')
  link.href = './' + k + '.html'
  link.title = labels[i]
  link.setAttribute('aria-label', labels[i])
  link.innerHTML =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[i] +
    '"/></svg><span>' +
    labels[i] +
    '</span>'
  if (page === k) link.setAttribute('aria-current', 'page')
  nav.append(link)
}
const header = document.querySelector('.floating-header')
document.body.append(nav)
if (sessionStorage.getItem('lh-demo-tab-v3') === 'yes') {
  const badge = document.createElement('span')
  badge.className = 'demo-label'
  badge.textContent = 'DEMO · LOCAL'
  header.querySelector('.brand').after(badge)
}
const root = document.documentElement
root.classList.toggle('lite', !!localStorage.getItem('lh-lite'))
root.classList.toggle(
  'light',
  !!localStorage.getItem('lh-light') && page !== 'immersive',
)
initSettingsPopover()
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const pop = document.querySelector('.settings-popover-card')
    if (pop && !pop.hidden) {
      pop.hidden = true
      document.getElementById('settings-trigger').focus()
    }
  }
})
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
const screen = document.getElementById('screen')
screen.hidden = !document.fullscreenEnabled
if (page !== 'immersive') {
  document.body.insertAdjacentHTML(
    'afterbegin',
    '<div id="world" aria-hidden="true"><canvas id="sky"></canvas><canvas id="model"></canvas><canvas id="ink"></canvas><canvas id="sparks"></canvas></div><progress id="scrollmeter" aria-label="Page progress" max="1" value="0"></progress>',
  )
  scene(page)
} else {
  const motion = document.getElementById('motion')
  const update = () => {
    const off = root.classList.contains('lite')
    motion.textContent = off ? '▶' : 'Ⅱ'
    motion.setAttribute(
      'aria-label',
      off ? 'Resume animation' : 'Pause animation',
    )
  }
  motion.disabled = matchMedia('(prefers-reduced-motion: reduce)').matches
  motion.onclick = () => {
    if (root.classList.toggle('lite')) localStorage.setItem('lh-lite', '1')
    else localStorage.removeItem('lh-lite')
    update()
    window.dispatchEvent(new Event('studio-motion'))
  }
  update()
  screen.onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : root.requestFullscreen().catch(() => {})
}
