/* ==========================================================================
   HUB SHELL — Unified Settings Popover, Zoom Page Transitions & Scroll Nav
   ========================================================================== */

const PAGES = [
  { key: 'overview',    label: 'Overview',    href: './index.html' },
  { key: 'tasks',       label: 'Tasks',       href: './tasks.html' },
  { key: 'money',       label: 'Money',       href: './money.html' },
  { key: 'investments', label: 'Investments', href: './invest.html' },
  { key: 'collections', label: 'Collections', href: './collections.html' },
  { key: 'portfolio',   label: 'Portfolio',   href: './portfolio.html' }
];

let isTransitioning = false;

function createTransitionVeil() {
  let veil = document.getElementById('hub-zoom-veil');
  if (veil) return veil;

  veil = document.createElement('div');
  veil.id = 'hub-zoom-veil';
  veil.className = 'hub-zoom-veil';
  veil.innerHTML = `
    <div class="hub-zoom-lens">
      <div class="hub-zoom-kicker">SWITCHING WORKSPACE</div>
      <div class="hub-zoom-title" id="hub-zoom-title">OVERVIEW</div>
      <div class="hub-zoom-bar"><span></span></div>
    </div>
  `;
  document.body.appendChild(veil);
  return veil;
}

export function navigateWithZoom(href, label = '') {
  if (isTransitioning || !href) return;
  const targetUrl = new URL(href, location.href);
  if (targetUrl.pathname === location.pathname && !targetUrl.hash) return;

  isTransitioning = true;
  const veil = createTransitionVeil();
  const titleEl = document.getElementById('hub-zoom-title');

  const matched = PAGES.find(p => targetUrl.pathname.endsWith(p.href.replace('./', '')));
  if (titleEl) {
    titleEl.textContent = (label || matched?.label || 'WORKSPACE').toUpperCase();
  }

  // Prefetch destination HTML in background while zoom animation runs
  fetch(targetUrl.href, { credentials: 'same-origin' }).catch(() => {});

  document.body.classList.add('is-zoom-leaving');
  veil.classList.add('is-active');

  setTimeout(() => {
    location.href = targetUrl.href;
  }, 360);
}

function bindZoomNavigation() {
  document.body.classList.add('is-zoom-arriving');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.remove('is-zoom-arriving');
    });
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:')) return;

    const url = new URL(rawHref, location.href);
    if (url.origin !== location.origin) return;
    if (!url.pathname.endsWith('.html') && !url.pathname.endsWith('/')) return;

    e.preventDefault();
    const cleanLabel = link.textContent.replace(/[↗←→]/g, '').replace(/\(\d+\)/g, '').trim();
    navigateWithZoom(url.href, cleanLabel);
  });
}

function mountSettingsHub() {
  const nav = document.getElementById('nav');
  if (!nav) return;

  const rightBox = nav.querySelector('.header-right');
  if (!rightBox || rightBox.querySelector('#home-settings-wrap') || rightBox.dataset.settingsConsolidated === '1') return;

  const existingBtns = Array.from(rightBox.querySelectorAll('button'));
  const syncBadge = rightBox.querySelector('.hud-pill-btn:not(button), [id*="sync"], .sync-pill') || rightBox.firstElementChild;
  const syncText = syncBadge ? syncBadge.textContent.trim() : 'Cloud synced';

  const hiddenBin = document.createElement('div');
  hiddenBin.hidden = true;
  existingBtns.forEach(btn => hiddenBin.appendChild(btn));

  rightBox.innerHTML = '';
  rightBox.dataset.settingsConsolidated = '1';
  rightBox.appendChild(hiddenBin);

  const settingsWrap = document.createElement('div');
  settingsWrap.className = 'settings-hub-wrap';
  settingsWrap.innerHTML = `
    <div class="hud-capsule">
      <button type="button" class="hud-pill-btn settings-trigger-btn" id="hub-settings-btn" aria-expanded="false">
        <span class="sync-dot"></span>
        <span>Settings ⚙</span>
      </button>
    </div>
    <div class="settings-popover-card" id="hub-settings-popover" hidden>
      <div class="settings-pop-head">
        <span>Workspace Settings</span>
        <span class="settings-sync-chip"><i class="sync-dot"></i> ${syncText || 'Cloud synced'}</span>
      </div>
      <div class="settings-pop-list" id="hub-settings-actions"></div>
    </div>
  `;
  rightBox.appendChild(settingsWrap);

  const actionsContainer = settingsWrap.querySelector('#hub-settings-actions');

  existingBtns.forEach(origBtn => {
    const label = origBtn.textContent.trim();
    if (!label) return;
    const rowBtn = document.createElement('button');
    rowBtn.type = 'button';
    rowBtn.className = 'settings-row-btn';

    let icon = '•';
    if (/install/i.test(label)) icon = '📲';
    else if (/hide|show|₹/i.test(label)) icon = '👁️';
    else if (/exit|out/i.test(label)) icon = '🚪';

    rowBtn.innerHTML = `<span class="s-ico">${icon}</span><span class="s-lbl">${label}</span>`;
    rowBtn.addEventListener('click', () => {
      origBtn.click();
      setTimeout(() => {
        rowBtn.querySelector('.s-lbl').textContent = origBtn.textContent.trim();
      }, 60);
    });
    actionsContainer.appendChild(rowBtn);
  });

  const triggerBtn = settingsWrap.querySelector('#hub-settings-btn');
  const popover = settingsWrap.querySelector('#hub-settings-popover');

  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = popover.hidden;
    popover.hidden = !opening;
    triggerBtn.setAttribute('aria-expanded', String(opening));
  });

  document.addEventListener('click', (e) => {
    if (!settingsWrap.contains(e.target)) {
      popover.hidden = true;
      triggerBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

function mountScrollSectionSwitcher() {
  const stage = document.querySelector('.automaton-stage');
  if (!stage || document.querySelector('.scroll-section-dock')) return;

  let activeIdx = 0;
  let scrollAccum = 0;
  let launchCooldown = false;

  const dock = document.createElement('div');
  dock.className = 'scroll-section-dock';
  dock.innerHTML = `
    <div class="scroll-dock-hint">SCROLL OR CLICK TO SWITCH SECTION</div>
    <div class="hud-capsule scroll-dock-pills">
      ${PAGES.map((p, i) => `
        <button type="button" class="hud-pill-btn ${i === 0 ? 'active' : ''}" data-sec-idx="${i}" data-href="${p.href}">
          ${p.label}
        </button>
      `).join('')}
    </div>
    <div class="scroll-progress-track"><div class="scroll-progress-fill" id="scroll-sec-fill"></div></div>
  `;
  stage.appendChild(dock);

  const pillBtns = Array.from(dock.querySelectorAll('[data-sec-idx]'));
  const fillEl = dock.querySelector('#scroll-sec-fill');

  function highlightTab(idx) {
    activeIdx = ((idx % PAGES.length) + PAGES.length) % PAGES.length;
    pillBtns.forEach((btn, i) => btn.classList.toggle('active', i === activeIdx));
  }

  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.secIdx);
      highlightTab(idx);
      if (idx !== 0) {
        navigateWithZoom(btn.dataset.href, PAGES[idx].label);
      }
    });
  });

  window.addEventListener('wheel', (e) => {
    const pop1 = document.getElementById('hub-settings-popover');
    const pop2 = document.getElementById('home-settings-popover');
    if ((pop1 && !pop1.hidden) || (pop2 && !pop2.hidden) || isTransitioning || launchCooldown) return;
    if (Math.abs(e.deltaY) < 8) return;

    scrollAccum += e.deltaY;
    const pct = Math.min(100, Math.abs(scrollAccum) / 3.2);
    if (fillEl) fillEl.style.width = `${pct}%`;

    if (Math.abs(scrollAccum) >= 320) {
      const dir = scrollAccum > 0 ? 1 : -1;
      scrollAccum = 0;
      if (fillEl) fillEl.style.width = '0%';

      const nextIdx = activeIdx + dir;
      if (nextIdx >= 1 && nextIdx < PAGES.length) {
        highlightTab(nextIdx);
        launchCooldown = true;
        setTimeout(() => { launchCooldown = false; }, 700);
        navigateWithZoom(PAGES[nextIdx].href, PAGES[nextIdx].label);
      } else {
        highlightTab(0);
      }
    }
  }, { passive: true });
}

function initHubShell() {
  bindZoomNavigation();
  mountSettingsHub();
  mountScrollSectionSwitcher();

  const nav = document.getElementById('nav');
  if (nav) {
    const obs = new MutationObserver(() => mountSettingsHub());
    obs.observe(nav, { childList: true, subtree: true });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHubShell);
} else {
  initHubShell();
}
