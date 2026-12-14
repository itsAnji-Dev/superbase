/* ==========================================================================
   HUB SHELL — Frosted Tab Transitions, Back-Button Recovery, Nav & Settings
   ========================================================================== */

let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function clearTransitionState() {
  document.body.classList.remove('is-zoom-leaving', 'is-zoom-arriving');
  document.body.style.opacity = '';
  document.body.style.filter = '';
  document.body.style.transform = '';
  document.body.style.pointerEvents = '';

  const veil = document.querySelector('.hub-zoom-veil');
  if (veil) {
    veil.classList.remove('is-active');
  }
}

// Immediately clear any frozen transition classes when returning via Browser Back/Forward
window.addEventListener('pageshow', clearTransitionState);
window.addEventListener('popstate', clearTransitionState);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') clearTransitionState();
});

function ensureBlurVeil() {
  let veil = document.querySelector('.hub-zoom-veil');
  if (!veil) {
    veil = document.createElement('div');
    veil.className = 'hub-zoom-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
  }
  return veil;
}

export function navigateWithBlur(url) {
  if (!url) return;
  const veil = ensureBlurVeil();
  document.body.classList.add('is-zoom-leaving');
  veil.classList.add('is-active');

  setTimeout(() => {
    window.location.href = url;
  }, 210);
}

function initAssetsNavTab() {
  document.querySelectorAll('nav.hud-capsule').forEach((nav) => {
    if (nav.querySelector('a[href$="assets.html"]')) return;

    const investLink = nav.querySelector('a[href$="invest.html"]');
    const assetsLink = document.createElement('a');
    assetsLink.className = 'hud-pill-btn';
    assetsLink.href = './assets.html';
    assetsLink.textContent = 'Assets';

    if (location.pathname.endsWith('/assets.html')) {
      assetsLink.classList.add('active');
    }

    if (investLink && investLink.nextSibling) {
      nav.insertBefore(assetsLink, investLink.nextSibling);
    } else {
      nav.appendChild(assetsLink);
    }
  });
}

function initTabNavigation() {
  clearTransitionState();

  // Gentle frosted blur arrival on page load (no black screen)
  document.body.classList.add('is-zoom-arriving');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.remove('is-zoom-arriving');
    });
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank') return;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    const targetUrl = new URL(link.href, window.location.href);
    if (targetUrl.origin !== window.location.origin) return;
    if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;

    e.preventDefault();
    navigateWithBlur(targetUrl.href);
  });
}

function initGlassSpotlight() {
  document.addEventListener('pointermove', (e) => {
    const target = e.target.closest('.card, .mini-stat-pill, .launch-chip, .optical-scan-card');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    target.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, { passive: true });
}

function initSettingsPopover() {
  const trigger = document.getElementById('settings-trigger');
  const wrap = trigger?.closest('.settings-hub-wrap');
  if (!trigger || !wrap) return;

  let popover = wrap.querySelector('.settings-popover-card');
  if (!popover) {
    popover = document.createElement('div');
    popover.className = 'settings-popover-card';
    popover.hidden = true;
    popover.innerHTML = `
      <div class="settings-pop-head">
        <span>Command Settings</span>
        <span class="settings-sync-chip"><span class="sync-dot"></span> Active</span>
      </div>
      <div class="settings-pop-list">
        <button type="button" class="settings-row-btn" data-action="home">
          <span class="s-ico">🏠</span><span>Overview Stage</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="install">
          <span class="s-ico">📲</span><span>Install App</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="refresh">
          <span class="s-ico">🔄</span><span>Refresh Cache</span>
        </button>
        <button type="button" class="settings-row-btn" data-action="signout">
          <span class="s-ico">🚪</span><span>Account / Sign Out</span>
        </button>
      </div>
    `;
    wrap.appendChild(popover);
  }

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    popover.hidden = !popover.hidden;
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) popover.hidden = true;
  });

  popover.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    popover.hidden = true;

    if (action === 'home') {
      navigateWithBlur('./index.html');
    } else if (action === 'install') {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
      } else {
        const modal = document.getElementById('install-modal');
        if (modal) modal.hidden = false;
      }
    } else if (action === 'refresh') {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      window.location.reload();
    } else if (action === 'signout') {
      try {
        const fb = await import('./firebase-sync.js');
        if (typeof fb.signOutUser === 'function') await fb.signOutUser();
      } catch (_) {}
      navigateWithBlur('./index.html');
    }
  });
}

function bootHubShell() {
  initAssetsNavTab();
  initTabNavigation();
  initGlassSpotlight();
  initSettingsPopover();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHubShell);
} else {
  bootHubShell();
}
