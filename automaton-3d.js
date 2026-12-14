/* ==========================================================================
   AUTOMATON 3D STAGE — Layered Terrane Canyon Backdrop + Sculpted Head
   ========================================================================== */

export const ENV_CONFIG = {
  terrane: {
    id: 'terrane',
    key: 'terrane',
    label: 'Terrane • Dusk',
    name: 'Terrane • Dusk',
    title: 'Terrane • Dusk',
    icon: '🌄',
    stageClass: 'mode-dusk',
    sky: ['#0c0d14', '#261b22', '#6e3d2c', '#c97a47', '#eeb476'],
    haze: 'rgba(238, 180, 118, 0.24)',
    ridgeColors: ['#3d2724', '#332120', '#291b1c', '#201518', '#171014'],
    rimColor: 'rgba(248, 196, 134, 0.42)',
    riverTop: 'rgba(245, 194, 138, 0.55)',
    riverBot: 'rgba(138, 86, 66, 0.38)',
    grassColor: '#6f6b46',
    grassTip: '#b8a872',
    rain: false,
    dust: true
  },
  rain: {
    id: 'rain',
    key: 'rain',
    label: 'Afternoon • Rain',
    name: 'Afternoon • Rain',
    title: 'Afternoon • Rain',
    icon: '☁️',
    stageClass: '',
    sky: ['#090b10', '#121620', '#1c2230', '#293244', '#384459'],
    haze: 'rgba(148, 163, 184, 0.14)',
    ridgeColors: ['#1e2533', '#191f2b', '#141923', '#10141c', '#0b0e14'],
    rimColor: 'rgba(186, 230, 253, 0.24)',
    riverTop: 'rgba(148, 163, 184, 0.32)',
    riverBot: 'rgba(30, 41, 59, 0.45)',
    grassColor: '#334155',
    grassTip: '#64748b',
    rain: true,
    dust: false
  },
  noir: {
    id: 'noir',
    key: 'noir',
    label: 'Obsidian • Noir',
    name: 'Obsidian • Noir',
    title: 'Obsidian • Noir',
    icon: '🌑',
    stageClass: 'mode-noir',
    sky: ['#050508', '#0d0b16', '#1e1533', '#3b2363', '#6d3fa8'],
    haze: 'rgba(167, 139, 250, 0.2)',
    ridgeColors: ['#1c142e', '#161024', '#110c1c', '#0c0914', '#08060d'],
    rimColor: 'rgba(196, 181, 253, 0.34)',
    riverTop: 'rgba(196, 181, 253, 0.42)',
    riverBot: 'rgba(49, 27, 84, 0.42)',
    grassColor: '#2e2447',
    grassTip: '#7c65b8',
    rain: false,
    dust: true
  },
  dusk: {
    id: 'dusk',
    key: 'dusk',
    label: 'Golden • Dusk',
    name: 'Golden • Dusk',
    title: 'Golden • Dusk',
    icon: '🌅',
    stageClass: 'mode-dusk',
    sky: ['#120d14', '#2e1c24', '#7c3f2c', '#d4824a', '#f2bd7e'],
    haze: 'rgba(242, 189, 126, 0.26)',
    ridgeColors: ['#422925', '#362220', '#2b1b1c', '#211518', '#171014'],
    rimColor: 'rgba(253, 210, 150, 0.45)',
    riverTop: 'rgba(250, 204, 148, 0.56)',
    riverBot: 'rgba(145, 90, 68, 0.38)',
    grassColor: '#787148',
    grassTip: '#c4b278',
    rain: false,
    dust: true
  }
};

const MODE_LIST = [ENV_CONFIG.terrane, ENV_CONFIG.rain, ENV_CONFIG.noir, ENV_CONFIG.dusk];

let initialized = false;
let currentModeIdx = 0;

function seededNoise(x, seed) {
  return (
    Math.sin(x * 0.0055 + seed) * 0.52 +
    Math.sin(x * 0.013 + seed * 2.1) * 0.28 +
    Math.cos(x * 0.029 + seed * 0.7) * 0.14 +
    Math.sin(x * 0.065 + seed * 3.4) * 0.06
  );
}

export function setAutomatonMode(modeIdOrIndex) {
  if (typeof modeIdOrIndex === 'number') {
    currentModeIdx = ((modeIdOrIndex % MODE_LIST.length) + MODE_LIST.length) % MODE_LIST.length;
  } else if (typeof modeIdOrIndex === 'string') {
    const idx = MODE_LIST.findIndex(m => m.id === modeIdOrIndex);
    if (idx !== -1) currentModeIdx = idx;
  }
  const mode = MODE_LIST[currentModeIdx];

  const stage = document.querySelector('.automaton-stage');
  if (stage) {
    stage.classList.remove('mode-noir', 'mode-dusk');
    if (mode.stageClass) stage.classList.add(mode.stageClass);
  }

  const envBtn = document.getElementById('env-btn') || document.querySelector('.env-pill, [data-env-toggle]');
  if (envBtn) {
    const labelSpan = envBtn.querySelector('span') || envBtn;
    labelSpan.textContent = `${mode.icon} ${mode.label} ⌄`;
  }

  window.dispatchEvent(new CustomEvent('hub:mode-changed', { detail: mode }));
  return mode;
}

export const setAutomatonEnv = setAutomatonMode;

export function cycleAutomatonMode() {
  return setAutomatonMode(currentModeIdx + 1);
}

export function initAutomatonStage() {
  if (initialized) return;
  const canvas = document.getElementById('automaton-canvas');
  if (!canvas) return;
  initialized = true;

  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, dpr = 1;
  let targetAzimuth = 10;
  let currentAzimuth = 10;
  let targetPitch = 0;
  let currentPitch = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartAz = 10;

  const particles = Array.from({ length: 95 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.3 + Math.random() * 0.7,
    speed: 0.15 + Math.random() * 0.45,
    size: 0.8 + Math.random() * 1.8
  }));

  const grassTufts = Array.from({ length: 78 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = 0.14 + Math.random() * 0.38;
    return {
      u: 0.5 + side * spread,
      v: 0.74 + Math.random() * 0.25,
      blades: 3 + Math.floor(Math.random() * 4),
      height: 12 + Math.random() * 20,
      phase: Math.random() * Math.PI * 2
    };
  });

  const stones = Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      u: 0.5 + side * (0.12 + Math.random() * 0.38),
      v: 0.75 + Math.random() * 0.23,
      rx: 3 + Math.random() * 7,
      ry: 1.8 + Math.random() * 3.5,
      rot: (Math.random() - 0.5) * 0.4
    };
  });

  const ticksEl = document.getElementById('azimuth-ticks') || document.querySelector('.azimuth-ticks');
  if (ticksEl && !ticksEl.children.length) {
    for (let i = 0; i < 19; i++) {
      const sp = document.createElement('span');
      if (i === 9) sp.className = 'mid';
      ticksEl.appendChild(sp);
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  window.addEventListener('pointermove', (e) => {
    if (isDragging) {
      const dx = e.clientX - dragStartX;
      targetAzimuth = Math.max(-45, Math.min(45, Math.round(dragStartAz + dx * 0.35)));
      return;
    }
    const nx = (e.clientX / Math.max(1, width) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, height) - 0.5) * 2;
    targetAzimuth = nx * 24;
    targetPitch = ny * 12;
  }, { passive: true });

  const reticle = document.getElementById('scan-reticle') || document.querySelector('.scan-reticle');
  if (reticle) {
    reticle.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartAz = currentAzimuth;
    });
  }
  window.addEventListener('pointerup', () => { isDragging = false; });

  const envBtn = document.getElementById('env-btn') || document.querySelector('.env-pill, [data-env-toggle]');
  if (envBtn && !envBtn.dataset.boundTerrane) {
    envBtn.dataset.boundTerrane = '1';
    envBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      cycleAutomatonMode();
    }, true);
  }
  setAutomatonMode(0);

  function updateHUD() {
    const azEl = document.getElementById('azimuth-val') || document.querySelector('.azimuth-val');
    if (azEl) {
      const deg = Math.round(currentAzimuth);
      azEl.textContent = `${deg >= 0 ? '+' : ''}${deg}°`;
    }
    if (ticksEl && ticksEl.children.length) {
      const activeIdx = Math.round(((currentAzimuth + 45) / 90) * (ticksEl.children.length - 1));
      Array.from(ticksEl.children).forEach((bar, idx) => {
        const dist = Math.abs(idx - activeIdx);
        bar.style.height = dist === 0 ? '15px' : dist === 1 ? '11px' : '7px';
        bar.style.background = dist === 0 ? '#ff3b30' : 'rgba(255,255,255,0.28)';
      });
    }
  }

  function drawTerraneBackdrop(now, px, py, mode) {
    const horizonY = height * 0.62 + py * 0.35;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + height * 0.14);
    skyGrad.addColorStop(0.0, mode.sky[0]);
    skyGrad.addColorStop(0.32, mode.sky[1]);
    skyGrad.addColorStop(0.62, mode.sky[2]);
    skyGrad.addColorStop(0.84, mode.sky[3]);
    skyGrad.addColorStop(1.0, mode.sky[4]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    const sunX = width * 0.5 - px * 0.45;
    const sunGlow = ctx.createRadialGradient(sunX, horizonY, 10, sunX, horizonY, width * 0.58);
    sunGlow.addColorStop(0, mode.haze);
    sunGlow.addColorStop(0.55, 'rgba(255, 210, 160, 0.06)');
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, width, height);

    const layerCount = mode.ridgeColors.length;
    for (let l = 0; l < layerCount; l++) {
      const depth = (l + 1) / layerCount;
      const baseY = horizonY - 18 + Math.pow(depth, 1.35) * (height * 0.26) + py * (0.25 + depth * 0.55);
      const parallaxX = -px * (0.35 + depth * 1.15);
      const amp = 26 + depth * 44;
      const canyonDip = Math.max(0.25, 1 - depth * 0.55);

      ctx.beginPath();
      ctx.moveTo(-40, height + 20);

      const step = 18;
      const ridgePts = [];
      for (let x = -40; x <= width + 40; x += step) {
        const nx = (x - width * 0.5) / (width * 0.5);
        const valley = 1 - Math.exp(-(nx * nx) / 0.14) * (0.58 * canyonDip);
        const n = seededNoise(x + parallaxX, l * 4.7 + 1.3);
        const y = baseY - (Math.abs(n) * amp + 14 * depth) * valley;
        ridgePts.push({ x, y });
        ctx.lineTo(x, y);
      }

      ctx.lineTo(width + 40, height + 20);
      ctx.closePath();

      ctx.fillStyle = mode.ridgeColors[l];
      ctx.fill();

      ctx.strokeStyle = mode.rimColor;
      ctx.lineWidth = 1 + depth * 0.7;
      ctx.beginPath();
      for (let i = 0; i < ridgePts.length; i++) {
        if (i === 0) ctx.moveTo(ridgePts[i].x, ridgePts[i].y);
        else ctx.lineTo(ridgePts[i].x, ridgePts[i].y);
      }
      ctx.stroke();

      if (l < layerCount - 1) {
        const mistGrad = ctx.createLinearGradient(0, baseY - 24, 0, baseY + 34);
        mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
        mistGrad.addColorStop(0.5, mode.haze);
        mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, baseY - 24, width, 58);
      }
    }

    const floorTop = horizonY + height * 0.13 + py * 0.85;
    const floorGrad = ctx.createLinearGradient(0, floorTop, 0, height);
    floorGrad.addColorStop(0, mode.ridgeColors[3]);
    floorGrad.addColorStop(1, '#07070a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorTop, width, height - floorTop);

    const riverStartX = width * 0.5 - px * 0.55;
    const riverEndX = width * 0.48 - px * 1.45;
    const riverGrad = ctx.createLinearGradient(0, floorTop, 0, height);
    riverGrad.addColorStop(0, mode.riverTop);
    riverGrad.addColorStop(1, mode.riverBot);

    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(riverStartX - 18, floorTop);
    ctx.bezierCurveTo(
      riverStartX + 75, floorTop + (height - floorTop) * 0.34,
      riverEndX - 110, floorTop + (height - floorTop) * 0.68,
      riverEndX - 95, height
    );
    ctx.lineTo(riverEndX + 115, height);
    ctx.bezierCurveTo(
      riverEndX + 90, floorTop + (height - floorTop) * 0.68,
      riverStartX + 105, floorTop + (height - floorTop) * 0.34,
      riverStartX + 18, floorTop
    );
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 14, 18, 0.72)';
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      const sx = s.u * width - px * (0.9 + (s.v - 0.7) * 1.6);
      const sy = s.v * height + py * 0.85;
      if (sy < floorTop + 8) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(s.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const wind = Math.sin(now * 0.0018) * 4.5;
    for (let i = 0; i < grassTufts.length; i++) {
      const g = grassTufts[i];
      const gx = g.u * width - px * (0.95 + (g.v - 0.7) * 1.7);
      const gy = g.v * height + py * 0.85;
      if (gy < floorTop + 10) continue;

      for (let b = 0; b < g.blades; b++) {
        const spread = (b - (g.blades - 1) / 2) * 3.2;
        const sway = wind + Math.sin(now * 0.0024 + g.phase + b) * 2.4;
        const grad = ctx.createLinearGradient(gx, gy, gx + spread + sway, gy - g.height);
        grad.addColorStop(0, mode.grassColor);
        grad.addColorStop(1, mode.grassTip);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(gx + spread * 0.35, gy);
        ctx.quadraticCurveTo(gx + spread * 0.7, gy - g.height * 0.55, gx + spread + sway, gy - g.height);
        ctx.stroke();
      }
    }
  }

  function drawAutomatonCharacter(now, px, py, mode) {
    const cx = width * 0.5 + px * 0.32;
    const cy = height * 0.49 + Math.sin(now * 0.0016) * 5 + py * 0.25;
    const scale = Math.min(width, height) / 860;
    const rBase = Math.max(115, 168 * scale);

    ctx.save();
    ctx.translate(cx, cy);

    const backHalo = ctx.createRadialGradient(0, 10, rBase * 0.2, 0, 10, rBase * 1.65);
    backHalo.addColorStop(0, mode.haze);
    backHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = backHalo;
    ctx.beginPath();
    ctx.arc(0, 10, rBase * 1.65, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      const ry = rBase * (0.98 + i * 0.13);
      const rx = rBase * (1.15 + i * 0.22);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.14 - i * 0.022})`;
      ctx.lineWidth = 2.2 - i * 0.25;
      ctx.beginPath();
      ctx.ellipse(0, ry, rx, rx * 0.17, 0, 0, Math.PI);
      ctx.stroke();
    }

    const headGrad = ctx.createRadialGradient(-rBase * 0.22, -rBase * 0.2, 10, 0, 0, rBase * 0.92);
    headGrad.addColorStop(0, '#2c313d');
    headGrad.addColorStop(0.55, '#12151c');
    headGrad.addColorStop(1, '#07080c');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(0, rBase * 0.14, rBase * 0.66, rBase * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = mode.rimColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const visorShift = (currentAzimuth / 45) * (rBase * 0.18);
    const visorGlow = ctx.createRadialGradient(visorShift, rBase * 0.12, 2, visorShift, rBase * 0.12, rBase * 0.42);
    visorGlow.addColorStop(0, 'rgba(255, 68, 58, 0.75)');
    visorGlow.addColorStop(0.5, 'rgba(255, 59, 48, 0.22)');
    visorGlow.addColorStop(1, 'rgba(255, 59, 48, 0)');
    ctx.fillStyle = visorGlow;
    ctx.beginPath();
    ctx.arc(visorShift, rBase * 0.12, rBase * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff453a';
    ctx.beginPath();
    ctx.roundRect(visorShift - rBase * 0.22, rBase * 0.09, rBase * 0.44, 4.5, 3);
    ctx.fill();

    const crownLayers = 9;
    for (let i = crownLayers; i >= 0; i--) {
      const t = i / crownLayers;
      const discY = -rBase * 0.14 - (1 - t) * (rBase * 0.44);
      const discRx = rBase * (0.22 + t * 1.42);
      const discRy = discRx * (0.11 + (1 - t) * 0.04);

      const discGrad = ctx.createLinearGradient(-discRx, discY, discRx, discY);
      discGrad.addColorStop(0, '#0a0c10');
      discGrad.addColorStop(0.35, '#252a36');
      discGrad.addColorStop(0.65, '#151821');
      discGrad.addColorStop(1, '#08090d');

      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.ellipse(visorShift * 0.25, discY, discRx, discRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = i === crownLayers ? mode.rimColor : 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = i === crownLayers ? 1.4 : 0.9;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawAtmosphereParticles(now, mode) {
    if (mode.rain) {
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speed * 0.032;
        p.x -= p.speed * 0.004;
        if (p.y > 1) { p.y = -0.05; p.x = Math.random(); }
        if (p.x < 0) p.x += 1;
        const rx = p.x * width;
        const ry = p.y * height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + 18 * p.z);
        ctx.stroke();
      }
    } else if (mode.dust) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += Math.sin(now * 0.0005 + i) * 0.00035 + 0.0002 * p.speed;
        p.y -= 0.00025 * p.speed;
        if (p.x > 1) p.x -= 1;
        if (p.y < 0) p.y += 1;
        ctx.fillStyle = `rgba(255, 232, 198, ${0.14 * p.z})`;
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.size * p.z, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function frame(now) {
    if (!document.body.contains(canvas)) return;
    requestAnimationFrame(frame);

    currentAzimuth += (targetAzimuth - currentAzimuth) * 0.08;
    currentPitch += (targetPitch - currentPitch) * 0.08;
    updateHUD();

    const mode = MODE_LIST[currentModeIdx];
    const px = currentAzimuth * 2.1;
    const py = currentPitch * 1.4;

    ctx.clearRect(0, 0, width, height);
    drawTerraneBackdrop(now, px, py, mode);
    drawAutomatonCharacter(now, px, py, mode);
    drawAtmosphereParticles(now, mode);
  }

  requestAnimationFrame(frame);
}

export const initAutomaton = initAutomatonStage;
export const mountAutomaton = initAutomatonStage;
export default initAutomatonStage;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAutomatonStage);
} else {
  initAutomatonStage();
}
