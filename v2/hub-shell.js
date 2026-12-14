/* ==========================================================================
   HUB SHELL — 100% Full-Span Neon Loader, Nav Capsule & Settings Popover
   ========================================================================== */

let deferredInstallPrompt = null

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferredInstallPrompt = e
})

// Full-Viewport 100% Neon Light Loading Beam & MicroSlats Curtain
export function playNeonLoader() {
  const existing = document.getElementById('neon-boot-overlay')
  if (existing) existing.remove()

  const overlay = document.createElement('div')
  overlay.id = 'neon-boot-overlay'
  overlay.className = 'neon-boot-overlay'
  overlay.setAttribute('aria-hidden', 'true')
  overlay.innerHTML = `
    <div class="neon-top-track">
      <div class="neon-top-fill"></div>
    </div>
    <div class="neon-sweep-beam"></div>
    <div class="micro-slats-grid">
      <span></span><span></span><span></span><span></span>
      <span></span><span></span><span></span><span></span>
    </div>
  `
  document.body.appendChild(overlay)

  const fill = overlay.querySelector('.neon-top-fill')
  requestAnimationFrame(() => {
    if (fill) fill.style.width = '55%'
    setTimeout(() => {
      if (fill) fill.style.width = '100%'
    }, 150)
  })

  setTimeout(() => {
    overlay.classList.add('is-done')
    setTimeout(() => overlay.remove(), 380)
  }, 560)
}

function clearTransitionState() {
  document.body.classList.remove('is-zoom-leaving')
  document.body.style.opacity = ''
  document.body.style.filter = ''
  document.body.style.pointerEvents = ''
}

window.addEventListener('pageshow', clearTransitionState)
window.addEventListener('popstate', clearTransitionState)

export function navigateWithNeon(url) {
  if (!url) return
  document.body.classList.add('is-zoom-leaving')

  const overlay = document.createElement('div')
  overlay.className = 'neon-boot-overlay'
  overlay.innerHTML = `
    <div class="neon-top-track">
      <div class="neon-top-fill" style="width:0%"></div>
    </div>
  `
  document.body.appendChild(overlay)
  requestAnimationFrame(() => {
    const fill = overlay.querySelector('.neon-top-fill')
    if (fill) fill.style.width = '100%'
  })

  setTimeout(() => {
    window.location.href = url
  }, 190)
}

function normalizeNavTabs() {
  const currentFile = location.pathname.split('/').pop() || 'index.html'

  document.querySelectorAll('nav.hud-capsule').forEach((nav) => {
    // Ensure Assets link exists right after Investments
    if (!nav.querySelector('a[href$="assets.html"]')) {
      const investLink = nav.querySelector('a[href$="invest.html"]')
      const assetsLink = document.createElement('a')
      assetsLink.className = 'hud-pill-btn'
      assetsLink.href = './assets.html'
      assetsLink.textContent = 'Assets'
      if (investLink && investLink.nextSibling) {
        nav.insertBefore(assetsLink, investLink.nextSibling)
      } else {
        nav.appendChild(assetsLink)
      }
    }

    // Highlight active tab cleanly
    nav.querySelectorAll('a.hud-pill-btn').forEach((a) => {
      const targetFile =
        (a.getAttribute('href') || '').split('/').pop() || 'index.html'
      a.classList.toggle('active', targetFile === currentFile)
    })
  })
}

function initTabNavigation() {
  clearTransitionState()

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]')
    if (!link) return
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      link.target === '_blank'
    )
      return

    const href = link.getAttribute('href')
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:')
    )
      return

    const targetUrl = new URL(link.href, window.location.href)
    if (targetUrl.origin !== window.location.origin) return
    if (targetUrl.pathname === window.location.pathname && !targetUrl.search)
      return

    e.preventDefault()
    navigateWithNeon(targetUrl.href)
  })
}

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
        <span>Command Settings</span>
        <span class="settings-sync-chip"><span class="sync-dot"></span> Synced</span>
      </div>
      <div class="settings-pop-list">
        <button type="button" class="settings-row-btn" data-action="home">
          <span>🏠</span><span>Overview Stage</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="install">
          <span>📲</span><span>Install App</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="refresh">
          <span>🔄</span><span>Check for Updates</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="signout">
          <span>🚪</span><span>Sign Out</span>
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
      navigateWithNeon('./index.html')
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
      navigateWithNeon('./index.html')
    }
  })
}

function bootHubShell() {
  if (sessionStorage.getItem('lh-demo-tab-v3') === 'yes') {
    const badge = document.createElement('a')
    badge.textContent = 'DEMO · LOCAL'
    badge.href = './index.html'
    badge.className = 'demo-label'
    document.body.append(badge)
  }
  if (
    !localStorage.getItem('lh-lite') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    playNeonLoader()
  normalizeNavTabs()
  initTabNavigation()
  initSettingsPopover()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHubShell)
} else {
  bootHubShell()
}
