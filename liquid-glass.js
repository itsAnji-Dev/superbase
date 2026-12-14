/* ==========================================================================
   LIQUID GLASS INTERACTIVE SPECULAR & REFRACTION ENGINE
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
  '.item'
].join(', ');

function bindLiquidGlass() {
  window.addEventListener('pointermove', (e) => {
    const targets = document.querySelectorAll(GLASS_SELECTOR);
    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      const rect = el.getBoundingClientRect();
      // Only update surfaces near or under the cursor for smooth 60fps performance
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
