/* ==========================================================================
   AUTOMATON 3D STAGE — True 3D Perspective Hills, Clouds, Stars, Meteoroids
   & 3D Head-Tracking Hat Character
   ========================================================================== */

export const ENV_CONFIG = {
  dusk: {
    id: 'dusk',
    key: 'dusk',
    label: 'Golden • Dusk',
    icon: '🌄',
    sky: ['#090b12', '#191624', '#4b2a2b', '#a85a3a', '#e6a165'],
    sunGlow: 'rgba(246, 186, 118, 0.30)',
    cloudTop: 'rgba(62, 46, 58, 0.55)',
    cloudBottom: 'rgba(244, 178, 114, 0.42)',
    hillFills: ['#342327', '#2b1c22', '#22161c', '#1a1117', '#130c12', '#0d090e'],
    hillRims: [
      'rgba(246, 188, 124, 0.36)',
      'rgba(232, 166, 108, 0.28)',
      'rgba(210, 144, 96, 0.22)',
      'rgba(180, 120, 86, 0.16)',
      'rgba(140, 95, 75, 0.12)',
      'rgba(110, 78, 65, 0.08)'
    ],
    fogColor: 'rgba(235, 174, 112, 0.13)',
    groundTop: '#110c11',
    groundBot: '#060508',
    starAlpha: 0.55,
    meteorRate: 0.45,
    weather: 'dust'
  },
  starfall: {
    id: 'starfall',
    key: 'starfall',
    label: 'Starfall • Night',
    icon: '🌌',
    sky: ['#030408', '#080b18', '#111830', '#1d284a', '#2e3e6b'],
    sunGlow: 'rgba(147, 197, 253, 0.22)',
    cloudTop: 'rgba(24, 34, 62, 0.52)',
    cloudBottom: 'rgba(147, 197, 253, 0.26)',
    hillFills: ['#1a233b', '#151c30', '#101626', '#0c101d', '#080b14', '#05070d'],
    hillRims: [
      'rgba(186, 230, 253, 0.34)',
      'rgba(147, 197, 253, 0.26)',
      'rgba(125, 211, 252, 0.20)',
      'rgba(96, 165, 250, 0.14)',
      'rgba(79, 125, 210, 0.10)',
      'rgba(60, 95, 170, 0.07)'
    ],
    fogColor: 'rgba(147, 197, 253, 0.11)',
    groundTop: '#080b14',
    groundBot: '#030408',
    starAlpha: 0.95,
    meteorRate: 0.95,
    weather: 'fireflies'
  },
  rain: {
    id: 'rain',
    key: 'rain',
    label: 'Monsoon • Rain',
    icon: '🌧️',
    sky: ['#06080c', '#0d121a', '#161f2b', '#222e3f', '#2f3e52'],
    sunGlow: 'rgba(148, 163, 184, 0.16)',
    cloudTop: 'rgba(22, 30, 42, 0.72)',
    cloudBottom: 'rgba(125, 145, 170, 0.28)',
    hillFills: ['#1c2533', '#171f2b', '#121822', '#0e131b', '#0a0d14', '#07090e'],
    hillRims: [
      'rgba(186, 230, 253, 0.24)',
      'rgba(148, 163, 184, 0.18)',
      'rgba(120, 138, 160, 0.14)',
      'rgba(100, 116, 139, 0.10)',
      'rgba(80, 95, 115, 0.08)',
      'rgba(60, 72, 90, 0.06)'
    ],
    fogColor: 'rgba(148, 163, 184, 0.12)',
    groundTop: '#0a0e14',
    groundBot: '#05070a',
    starAlpha: 0.12,
    meteorRate: 0.05,
    weather: 'rain'
  },
  snow: {
    id: 'snow',
    key: 'snow',
    label: 'Alpine • Snow',
    icon: '❄️',
    sky: ['#080c14', '#131c2b', '#223147', '#384c69', '#576f91'],
    sunGlow: 'rgba(224, 242, 254, 0.26)',
    cloudTop: 'rgba(42, 56, 78, 0.56)',
    cloudBottom: 'rgba(224, 242, 254, 0.36)',
    hillFills: ['#28364a', '#212d3f', '#1a2433', '#141b27', '#0e131c', '#090c12'],
    hillRims: [
      'rgba(240, 249, 255, 0.48)',
      'rgba(224, 242, 254, 0.36)',
      'rgba(186, 230, 253, 0.26)',
      'rgba(147, 197, 253, 0.18)',
      'rgba(125, 175, 225, 0.12)',
      'rgba(100, 145, 195, 0.08)'
    ],
    fogColor: 'rgba(224, 242, 254, 0.14)',
    groundTop: '#0e131c',
    groundBot: '#06080d',
    starAlpha: 0.65,
    meteorRate: 0.35,
    weather: 'snow'
  },
  sakura: {
    id: 'sakura',
    key: 'sakura',
    label: 'Sakura • Mist',
    icon: '🌸',
    sky: ['#0b0812', '#1c1329', '#3b2147', '#6e3768', '#b56389'],
    sunGlow: 'rgba(251, 207, 232, 0.28)',
    cloudTop: 'rgba(54, 32, 66, 0.56)',
    cloudBottom: 'rgba(249, 168, 212, 0.36)',
    hillFills: ['#2d1b36', '#24162c', '#1c1123', '#150c1a', '#0f0813', '#09050c'],
    hillRims: [
      'rgba(251, 207, 232, 0.38)',
      'rgba(244, 114, 182, 0.26)',
      'rgba(216, 180, 254, 0.20)',
      'rgba(192, 132, 252, 0.14)',
      'rgba(160, 105, 215, 0.10)',
      'rgba(130, 85, 175, 0.07)'
    ],
    fogColor: 'rgba(249, 168, 212, 0.13)',
    groundTop: '#100914',
    groundBot: '#060408',
    starAlpha: 0.60,
    meteorRate: 0.5,
    weather: 'sakura'
  }
};

const MODE_LIST = [
  ENV_CONFIG.dusk,
  ENV_CONFIG.starfall,
  ENV_CONFIG.rain,
  ENV_CONFIG.snow,
  ENV_CONFIG.sakura
];

let initialized = false;
let currentModeIdx = 0;

function hillHeight(x, seed) {
  return (
    Math.sin(x * 0.0042 + seed) * 0.52 +
    Math.sin(x * 0.0105 + seed * 1.9) * 0.27 +
    Math.cos(x * 0.024 + seed * 0.8) * 0.14 +
    Math.sin(x * 0.052 + seed * 3.1) * 0.07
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

  const envBtn = document.getElementById('env-btn');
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
  const canvas = document.getElementById('automaton-canvas');
  if (!canvas || initialized) return;
  initialized = true;

  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, dpr = 1;

  // Smoothly damped 3D interaction state
  let targetNormX = 0;
  let targetNormY = 0;
  let smoothNormX = 0;
  let smoothNormY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartNormX = 0;

  // 3D Starfield (world space dome)
  const stars = Array.from({ length: 130 }, () => ({
    wx: (Math.random() - 0.5) * 3800,
    wy: 80 + Math.random() * 1150,
    wz: 1500 + Math.random() * 900,
    size: 0.7 + Math.random() * 1.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0015 + Math.random() * 0.003
  }));

  // 3D Volumetric Clouds (multi-puff clusters at varied Z depths)
  const clouds = Array.from({ length: 11 }, (_, i) => {
    const puffs = Array.from({ length: 5 }, (__, p) => ({
      dx: (p - 2) * (36 + Math.random() * 18),
      dy: (Math.random() - 0.35) * 24,
      rx: 52 + Math.random() * 38,
      ry: 22 + Math.random() * 16
    }));
    return {
      wx: -1400 + i * 280 + (Math.random() - 0.5) * 140,
      wy: 170 + Math.random() * 230,
      wz: 780 + (i % 4) * 210,
      drift: 0.06 + Math.random() * 0.09,
      puffs
    };
  });

  // Shooting Meteoroids
  let meteors = [];
  let lastMeteorSpawn = 0;

  // 3D Weather Particles (rain, snow, dust, fireflies, petals)
  const particles = Array.from({ length: 85 }, () => ({
    wx: (Math.random() - 0.5) * 900,
    wy: -180 + Math.random() * 480,
    wz: 90 + Math.random() * 480,
    speed: 0.4 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    size: 1.1 + Math.random() * 2.1
  }));

  // Build Optical Scan ticks
  const ticksEl = document.getElementById('azimuth-ticks');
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
      targetNormX = Math.max(-1, Math.min(1, dragStartNormX + dx / 220));
      return;
    }
    targetNormX = Math.max(-1, Math.min(1, (e.clientX / Math.max(1, width) - 0.5) * 2));
    targetNormY = Math.max(-1, Math.min(1, (e.clientY / Math.max(1, height) - 0.5) * 2));
  }, { passive: true });

  const reticle = document.getElementById('scan-reticle');
  if (reticle) {
    reticle.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartNormX = smoothNormX;
    });
  }
  window.addEventListener('pointerup', () => { isDragging = false; });

  const envBtn = document.getElementById('env-btn');
  if (envBtn && !envBtn.dataset.boundWeather) {
    envBtn.dataset.boundWeather = '1';
    envBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      cycleAutomatonMode();
    }, true);
  }
  setAutomatonMode(0);

  // True 3D Perspective Projection (Camera Yaw & Pitch)
  const FOV = 540;
  function project3D(wx, wy, wz, camYaw, camPitch) {
    const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
    const rx = wx * cosY - wz * sinY;
    const rz = wx * sinY + wz * cosY;

    const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
    const ry = wy * cosP - rz * sinP;
    const fz = wy * sinP + rz * cosP;

    const safeZ = Math.max(35, fz);
    const scale = FOV / safeZ;
    return {
      x: width * 0.5 + rx * scale,
      y: height * 0.54 - ry * scale,
      scale,
      z: fz
    };
  }

  function updateHUD() {
    const azEl = document.getElementById('azimuth-val');
    const deg = Math.round(smoothNormX * 30);
    if (azEl) {
      azEl.textContent = `${deg > 0 ? '+' : ''}${deg}°`;
    }
    if (ticksEl && ticksEl.children.length) {
      const activeIdx = Math.round(((smoothNormX + 1) / 2) * (ticksEl.children.length - 1));
      Array.from(ticksEl.children).forEach((bar, idx) => {
        const dist = Math.abs(idx - activeIdx);
        bar.style.height = dist === 0 ? '15px' : dist === 1 ? '11px' : '7px';
        bar.style.background = dist === 0 ? '#ff3b30' : 'rgba(255,255,255,0.28)';
      });
    }
  }

  function spawnMeteor() {
    const fromLeft = Math.random() > 0.35;
    meteors.push({
      wx: (fromLeft ? -950 : 950) + (Math.random() - 0.5) * 600,
      wy: 420 + Math.random() * 340,
      wz: 1250 + Math.random() * 500,
      vx: (fromLeft ? 1 : -1) * (11 + Math.random() * 7),
      vy: -(5.5 + Math.random() * 4),
      life: 1,
      decay: 0.016 + Math.random() * 0.01,
      len: 85 + Math.random() * 65
    });
  }

  function draw3DEnvironment(now, camYaw, camPitch, mode) {
    // 1. Sky Dome Gradient (tilts subtly with camera pitch)
    const horizonProj = project3D(0, -10, 900, camYaw, camPitch);
    const horizonY = Math.max(height * 0.35, Math.min(height * 0.78, horizonProj.y));

    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + height * 0.16);
    skyGrad.addColorStop(0.0, mode.sky[0]);
    skyGrad.addColorStop(0.32, mode.sky[1]);
    skyGrad.addColorStop(0.62, mode.sky[2]);
    skyGrad.addColorStop(0.84, mode.sky[3]);
    skyGrad.addColorStop(1.0, mode.sky[4]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Horizon Atmospheric Bloom
    const sunProj = project3D(0, 15, 1100, camYaw, camPitch);
    const bloom = ctx.createRadialGradient(sunProj.x, horizonY, 10, sunProj.x, horizonY, width * 0.6);
    bloom.addColorStop(0, mode.sunGlow);
    bloom.addColorStop(0.6, 'rgba(255, 220, 180, 0.04)');
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);

    // 2. 3D Twinkling Starfield
    if (mode.starAlpha > 0.05) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const p = project3D(s.wx, s.wy, s.wz, camYaw, camPitch);
        if (p.y > horizonY - 12 || p.x < -20 || p.x > width + 20) continue;
        const twinkle = 0.45 + 0.55 * Math.sin(now * s.speed + s.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${mode.starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Shooting Meteoroids in Upper Sky
    if (now - lastMeteorSpawn > 2400 && Math.random() < mode.meteorRate * 0.04) {
      lastMeteorSpawn = now;
      spawnMeteor();
    }
    meteors = meteors.filter(m => {
      m.wx += m.vx;
      m.wy += m.vy;
      m.life -= m.decay;
      if (m.life <= 0) return false;

      const head = project3D(m.wx, m.wy, m.wz, camYaw, camPitch);
      const tail = project3D(m.wx - m.vx * (m.len / 12), m.wy - m.vy * (m.len / 12), m.wz, camYaw, camPitch);

      const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.7, `rgba(253, 224, 171, ${0.45 * m.life})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${0.95 * m.life})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${m.life})`;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });

    // 4. Volumetric 3D Drifting Clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.wx += c.drift;
      if (c.wx > 1650) c.wx = -1650;

      const center = project3D(c.wx, c.wy, c.wz, camYaw, camPitch);
      if (center.x < -300 || center.x > width + 300) continue;

      for (let p = 0; p < c.puffs.length; p++) {
        const pf = c.puffs[p];
        const px = center.x + pf.dx * center.scale * 1.6;
        const py = center.y + pf.dy * center.scale * 1.4;
        const rx = pf.rx * center.scale * 1.85;
        const ry = pf.ry * center.scale * 1.65;

        const cGrad = ctx.createLinearGradient(px, py - ry, px, py + ry);
        cGrad.addColorStop(0, mode.cloudTop);
        cGrad.addColorStop(1, mode.cloudBottom);

        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Layered 3D Rolling Hills & Mountain Ridges (True Z-Depth)
    const hillDepths = [880, 680, 500, 350, 230, 145];
    for (let l = 0; l < hillDepths.length; l++) {
      const wz = hillDepths[l];
      const baseWy = -24 - l * 15;
      const amp = 68 - l * 5;
      const worldHalfSpan = wz * 1.45;
      const steps = 48;

      ctx.beginPath();
      ctx.moveTo(-40, height + 30);

      const crestPts = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const wx = -worldHalfSpan + t * (worldHalfSpan * 2);
        const valleyDip = 1 - Math.exp(-(wx * wx) / (wz * wz * 0.22)) * 0.42;
        const wy = baseWy + (Math.abs(hillHeight(wx, l * 3.9 + 0.7)) * amp + 10) * valleyDip;
        const proj = project3D(wx, wy, wz, camYaw, camPitch);
        crestPts.push(proj);
        ctx.lineTo(proj.x, proj.y);
      }

      ctx.lineTo(width + 40, height + 30);
      ctx.closePath();

      ctx.fillStyle = mode.hillFills[l];
      ctx.fill();

      // Sunlit / Moonlit Ridge Rim Highlight
      ctx.strokeStyle = mode.hillRims[l];
      ctx.lineWidth = 1.25 - l * 0.1;
      ctx.beginPath();
      for (let i = 0; i < crestPts.length; i++) {
        if (i === 0) ctx.moveTo(crestPts[i].x, crestPts[i].y);
        else ctx.lineTo(crestPts[i].x, crestPts[i].y);
      }
      ctx.stroke();

      // Subtle atmospheric valley mist between distant ridges
      if (l < 4 && crestPts.length) {
        const midY = crestPts[Math.floor(crestPts.length / 2)].y;
        const fog = ctx.createLinearGradient(0, midY - 18, 0, midY + 42);
        fog.addColorStop(0, 'rgba(0,0,0,0)');
        fog.addColorStop(0.5, mode.fogColor);
        fog.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, midY - 18, width, 60);
      }
    }

    // 6. Smooth Grounded Foreground Valley Floor (No jerky sliding elements)
    const groundEdge = project3D(0, -102, 145, camYaw, camPitch);
    const groundY = Math.max(height * 0.68, Math.min(height * 0.88, groundEdge.y));
    const groundGrad = ctx.createLinearGradient(0, groundY - 10, 0, height);
    groundGrad.addColorStop(0, mode.groundTop);
    groundGrad.addColorStop(1, mode.groundBot);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY - 10, width, height - groundY + 10);
  }

  // Helper to transform a 3D point on the Character into World Space & Project
  function projectCharPoint(lx, ly, lz, headYaw, headPitch, headRoll, charWorldY, charWorldZ, camYaw, camPitch) {
    // 1. Pitch (nodding up/down toward mouse)
    const cosP = Math.cos(headPitch), sinP = Math.sin(headPitch);
    const y1 = ly * cosP - lz * sinP;
    const z1 = ly * sinP + lz * cosP;

    // 2. Yaw (turning left/right toward mouse)
    const cosY = Math.cos(headYaw), sinY = Math.sin(headYaw);
    const x2 = lx * cosY + z1 * sinY;
    const z2 = -lx * sinY + z1 * cosY;

    // 3. Subtle Roll
    const cosR = Math.cos(headRoll), sinR = Math.sin(headRoll);
    const x3 = x2 * cosR - y1 * sinR;
    const y3 = x2 * sinR + y1 * cosR;

    return project3D(x3, y3 + charWorldY, z2 + charWorldZ, camYaw, camPitch);
  }

  function draw3DHatCharacter(now, camYaw, camPitch, mode) {
    // Character actively looks & tilts toward cursor in 3D space
    const headYaw = smoothNormX * 0.56;     // ±32° horizontal look
    const headPitch = -smoothNormY * 0.34;  // ±19.5° vertical tilt
    const headRoll = smoothNormX * 0.08;
    const hoverY = Math.sin(now * 0.0014) * 3.5 - 6;
    const charZ = 210;

    const proj = (lx, ly, lz) =>
      projectCharPoint(lx, ly, lz, headYaw, headPitch, headRoll, hoverY, charZ, camYaw, camPitch);

    // 1. Ambient Halo Behind Character
    const centerP = proj(0, 0, 0);
    const halo = ctx.createRadialGradient(centerP.x, centerP.y, 12, centerP.x, centerP.y, 185 * centerP.scale);
    halo.addColorStop(0, mode.sunGlow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(centerP.x, centerP.y, 185 * centerP.scale, 0, Math.PI * 2);
    ctx.fill();

    // 2. Lower 3D Gyroscopic Rings (counter-tilted in 3D space)
    for (let r = 0; r < 4; r++) {
      const ringY = -48 - r * 11;
      const ringRad = 66 + r * 13;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 - r * 0.026})`;
      ctx.lineWidth = 1.6 - r * 0.22;
      ctx.beginPath();
      for (let s = 0; s <= 36; s++) {
        const ang = (s / 36) * Math.PI * 2;
        const p = projectCharPoint(
          Math.cos(ang) * ringRad,
          ringY,
          Math.sin(ang) * ringRad,
          headYaw * 0.35,
          headPitch * 0.45,
          -headRoll * 0.5,
          hoverY,
          charZ,
          camYaw,
          camPitch
        );
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 3. Sculpted 3D Head & Armored Cowl
    const headCenter = proj(0, -8, 0);
    const headRx = 42 * headCenter.scale;
    const headRy = 48 * headCenter.scale;

    const headGrad = ctx.createRadialGradient(
      headCenter.x - headRx * 0.25 + smoothNormX * 14,
      headCenter.y - headRy * 0.25 + smoothNormY * 10,
      6,
      headCenter.x,
      headCenter.y,
      headRy * 1.15
    );
    headGrad.addColorStop(0, '#323846');
    headGrad.addColorStop(0.52, '#141821');
    headGrad.addColorStop(1, '#07090e');

    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(headCenter.x, headCenter.y, headRx, headRy, headRoll, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mode.hillRims[0];
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // 4. 3D Curved Crimson Optical Visor (wraps around the front surface of the head)
    const visorArcPts = [];
    for (let s = -8; s <= 8; s++) {
      const a = (s / 8) * 0.46; // horizontal wrap angle on head sphere
      const vx = Math.sin(a) * 41;
      const vz = -Math.cos(a) * 41;
      visorArcPts.push(proj(vx, -6, vz));
    }

    const midVisor = visorArcPts[Math.floor(visorArcPts.length / 2)];
    const vGlow = ctx.createRadialGradient(midVisor.x, midVisor.y, 2, midVisor.x, midVisor.y, 46 * midVisor.scale);
    vGlow.addColorStop(0, 'rgba(255, 69, 58, 0.78)');
    vGlow.addColorStop(0.55, 'rgba(255, 59, 48, 0.20)');
    vGlow.addColorStop(1, 'rgba(255, 59, 48, 0)');
    ctx.fillStyle = vGlow;
    ctx.beginPath();
    ctx.arc(midVisor.x, midVisor.y, 46 * midVisor.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff453a';
    ctx.lineWidth = 3.2 * midVisor.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < visorArcPts.length; i++) {
      if (i === 0) ctx.moveTo(visorArcPts[i].x, visorArcPts[i].y);
      else ctx.lineTo(visorArcPts[i].x, visorArcPts[i].y);
    }
    ctx.stroke();

    // 5. True 3D Layered Conical Hat ("Ash Veil" Kasa — 10 3D Projected Rings)
    const layers = 10;
    for (let i = layers; i >= 0; i--) {
      const t = i / layers; // 1 = wide outer brim, 0 = top apex
      const localY = 12 + (1 - t) * 32;
      const radius = 12 + t * 98;

      ctx.beginPath();
      let minX = Infinity, maxX = -Infinity, avgY = 0;
      const segs = 44;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const p = proj(Math.cos(theta) * radius, localY, Math.sin(theta) * radius);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        avgY += p.y;
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      avgY /= (segs + 1);

      const discGrad = ctx.createLinearGradient(minX, avgY, maxX, avgY);
      discGrad.addColorStop(0.0, '#090b10');
      discGrad.addColorStop(0.35, '#262c38');
      discGrad.addColorStop(0.68, '#141821');
      discGrad.addColorStop(1.0, '#07090d');

      ctx.fillStyle = discGrad;
      ctx.fill();

      ctx.strokeStyle = i === layers ? mode.hillRims[0] : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = i === layers ? 1.45 : 0.85;
      ctx.stroke();
    }
  }

  function draw3DWeather(now, camYaw, camPitch, mode) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (mode.weather === 'rain') {
        p.wy -= p.speed * 7.5;
        p.wx -= p.speed * 1.1;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 900; }
        const top = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        const bot = project3D(p.wx - 2.5, p.wy - 14, p.wz, camYaw, camPitch);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bot.x, bot.y);
        ctx.stroke();
      } else if (mode.weather === 'snow') {
        p.wy -= p.speed * 1.1;
        p.wx += Math.sin(now * 0.0012 + p.phase) * 0.55;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 900; }
        const pt = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.58)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.size * pt.scale * 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode.weather === 'sakura') {
        p.wy -= p.speed * 0.9;
        p.wx += Math.sin(now * 0.0015 + p.phase) * 0.85 + 0.35;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 900; }
        const pt = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(now * 0.002 + p.phase);
        ctx.fillStyle = 'rgba(251, 207, 232, 0.52)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * pt.scale * 1.5, p.size * pt.scale * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Gentle golden dust / fireflies
        p.wx += Math.sin(now * 0.0006 + p.phase) * 0.25;
        p.wy += Math.cos(now * 0.0008 + p.phase) * 0.18;
        const pt = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        const alpha = mode.weather === 'fireflies'
          ? 0.25 + 0.45 * Math.sin(now * 0.003 + p.phase)
          : 0.18;
        ctx.fillStyle = mode.weather === 'fireflies'
          ? `rgba(147, 197, 253, ${Math.max(0.05, alpha)})`
          : `rgba(255, 224, 182, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.size * pt.scale * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function frame(now) {
    if (!document.body.contains(canvas)) return;
    requestAnimationFrame(frame);

    // Calm, weighty 3D damping (never moves too fast)
    smoothNormX += (targetNormX - smoothNormX) * 0.045;
    smoothNormY += (targetNormY - smoothNormY) * 0.045;
    updateHUD();

    const mode = MODE_LIST[currentModeIdx];
    const camYaw = smoothNormX * 0.20;
    const camPitch = -smoothNormY * 0.13;

    ctx.clearRect(0, 0, width, height);
    draw3DEnvironment(now, camYaw, camPitch, mode);
    draw3DHatCharacter(now, camYaw, camPitch, mode);
    draw3DWeather(now, camYaw, camPitch, mode);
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
