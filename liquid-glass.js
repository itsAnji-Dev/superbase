/* ==========================================================================
   LIQUID GLASS INTERACTIVE SPECULAR & OPTICAL REFRACTION ENGINE
   ========================================================================== */

const GLASS_SELECTOR = [
  '.hud-capsule',
  '.card',
  '.mini-stat-pill',
  '.launch-chip',
  '.optical-scan-card',
  '.primary-open-pill',
  '.auth-glass',
  '.bento-mini',
  '.invest-modal-card',
  '.install-modal-card',
  '.settings-popover-card',
  '.item'
].join(', ');

function injectLiquidRefractionFilter() {
  if (document.getElementById('lg-refract-svg')) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.id = 'lg-refract-svg';
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'fixed';
  svg.style.pointerEvents = 'none';
  svg.innerHTML = `
    <defs>
      <filter id="lg-refract" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="7" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
  `;
  document.body.appendChild(svg);

  // Enable subtle Chromium optical edge-bend when supported
  const isChromium = Boolean(window.chrome) || /Chrome|Chromium|Edg|Brave/.test(navigator.userAgent);
  if (isChromium) {
    document.documentElement.classList.add('has-lg-refract');
  }
}

function bindLiquidGlass() {
  injectLiquidRefractionFilter();

  window.addEventListener('pointermove', (e) => {
    const targets = document.querySelectorAll(GLASS_SELECTOR);
    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      const rect = el.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 120 &&
        e.clientX <= rect.right + 120 &&
        e.clientY >= rect.top - 120 &&
        e.clientY <= rect.bottom + 120
      ) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        el.style.setProperty('--mx', `${x.toFixed(1)}px`);
        el.style.setProperty('--my', `${y.toFixed(1)}px`);
      }
    }
  }, { passive: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindLiquidGlass);
} else {
  bindLiquidGlass();
}
