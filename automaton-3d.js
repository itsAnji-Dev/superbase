/* ==========================================================================
   AUTOMATON 3D STAGE — Cyber-Samurai Warrior + 3D World & Weather
   ========================================================================== */

export const ENV_CONFIG = {
  dusk: {
    id: 'dusk',
    key: 'dusk',
    label: 'Golden • Dusk',
    icon: '🌄',
    sky: ['#090b12', '#191624', '#4b2a2b', '#a85a3a', '#e6a165'],
    sunGlow: 'rgba(246, 186, 118, 0.30)',
    cloudColor: [244, 186, 134],
    hillFills: ['#342327', '#2b1c22', '#22161c', '#1a1117', '#130c12', '#0d090e'],
    hillRims: [
      'rgba(246, 188, 124, 0.36)',
      'rgba(232, 166, 108, 0.28)',
      'rgba(210, 144, 96, 0.22)',
      'rgba(180, 120, 86, 0.16)',
      'rgba(140, 95, 75, 0.12)',
      'rgba(110, 78, 65, 0.08)'
    ],
    rimLight: 'rgba(255, 206, 152, 0.54)',
    fogColor: 'rgba(235, 174, 112, 0.12)',
    groundTop: '#110c11',
    groundBot: '#060508',
    starAlpha: 0.55,
    meteorRate: 0.45,
    droplets: false,
    weather: 'dust'
  },
  rain: {
    id: 'rain',
    key: 'rain',
    label: 'Afternoon • Rain',
    icon: '🌧️',
    sky: ['#0b0e14', '#161d28', '#253142', '#3a495e', '#52647d'],
    sunGlow: 'rgba(186, 210, 235, 0.22)',
    cloudColor: [185, 202, 224],
    hillFills: ['#222c3b', '#1c2533', '#161e2a', '#111721', '#0c1118', '#080b10'],
    hillRims: [
      'rgba(203, 224, 245, 0.32)',
      'rgba(165, 188, 214, 0.24)',
      'rgba(135, 158, 184, 0.18)',
      'rgba(110, 130, 155, 0.13)',
      'rgba(85, 102, 125, 0.09)',
      'rgba(65, 78, 96, 0.06)'
    ],
    rimLight: 'rgba(215, 232, 248, 0.50)',
    fogColor: 'rgba(180, 200, 222, 0.14)',
    groundTop: '#0d121a',
    groundBot: '#06080c',
    starAlpha: 0.08,
    meteorRate: 0.02,
    droplets: true,
    weather: 'rain'
  },
  starfall: {
    id: 'starfall',
    key: 'starfall',
    label: 'Starfall • Night',
    icon: '🌌',
    sky: ['#030408', '#080b18', '#111830', '#1d284a', '#2e3e6b'],
    sunGlow: 'rgba(147, 197, 253, 0.22)',
    cloudColor: [147, 197, 253],
    hillFills: ['#1a233b', '#151c30', '#101626', '#0c101d', '#080b14', '#05070d'],
    hillRims: [
      'rgba(186, 230, 253, 0.34)',
      'rgba(147, 197, 253, 0.26)',
      'rgba(125, 211, 252, 0.20)',
      'rgba(96, 165, 250, 0.14)',
      'rgba(79, 125, 210, 0.10)',
      'rgba(60, 95, 170, 0.07)'
    ],
    rimLight: 'rgba(186, 230, 253, 0.46)',
    fogColor: 'rgba(147, 197, 253, 0.10)',
    groundTop: '#080b14',
    groundBot: '#030408',
    starAlpha: 0.95,
    meteorRate: 0.95,
    droplets: false,
    weather: 'fireflies'
  },
  snow: {
    id: 'snow',
    key: 'snow',
    label: 'Alpine • Snow',
    icon: '❄️',
    sky: ['#080c14', '#131c2b', '#223147', '#384c69', '#576f91'],
    sunGlow: 'rgba(224, 242, 254, 0.26)',
    cloudColor: [224, 242, 254],
    hillFills: ['#28364a', '#212d3f', '#1a2433', '#141b27', '#0e131c', '#090c12'],
    hillRims: [
      'rgba(240, 249, 255, 0.48)',
      'rgba(224, 242, 254, 0.36)',
      'rgba(186, 230, 253, 0.26)',
      'rgba(147, 197, 253, 0.18)',
      'rgba(125, 175, 225, 0.12)',
      'rgba(100, 145, 195, 0.08)'
    ],
    rimLight: 'rgba(240, 249, 255, 0.54)',
    fogColor: 'rgba(224, 242, 254, 0.13)',
    groundTop: '#0e131c',
    groundBot: '#06080d',
    starAlpha: 0.65,
    meteorRate: 0.35,
    droplets: false,
    weather: 'snow'
  },
  sakura: {
    id: 'sakura',
    key: 'sakura',
    label: 'Sakura • Mist',
    icon: '🌸',
    sky: ['#0b0812', '#1c1329', '#3b2147', '#6e3768', '#b56389'],
    sunGlow: 'rgba(251, 207, 232, 0.28)',
    cloudColor: [249, 185, 218],
    hillFills: ['#2d1b36', '#24162c', '#1c1123', '#150c1a', '#0f0813', '#09050c'],
    hillRims: [
      'rgba(251, 207, 232, 0.38)',
      'rgba(244, 114, 182, 0.26)',
      'rgba(216, 180, 254, 0.20)',
      'rgba(192, 132, 252, 0.14)',
      'rgba(160, 105, 215, 0.10)',
      'rgba(130, 85, 175, 0.07)'
    ],
    rimLight: 'rgba(251, 207, 232, 0.50)',
    fogColor: 'rgba(249, 168, 212, 0.12)',
    groundTop: '#100914',
    groundBot: '#060408',
    starAlpha: 0.60,
    meteorRate: 0.50,
    droplets: true,
    weather: 'sakura'
  }
};

const MODE_LIST = [
  ENV_CONFIG.dusk,
  ENV_CONFIG.rain,
  ENV_CONFIG.starfall,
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

  const scanTitle = document.querySelector('.scan-title');
  if (scanTitle) {
    scanTitle.textContent = mode.label.replace(' • ', ' ').toUpperCase();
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

  let targetNormX = 0;
  let targetNormY = 0;
  let smoothNormX = 0;
  let smoothNormY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartNormX = 0;

  // 3D Starfield
  const stars = Array.from({ length: 135 }, () => ({
    wx: (Math.random() - 0.5) * 3800,
    wy: 80 + Math.random() * 1150,
    wz: 1500 + Math.random() * 900,
    size: 0.7 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0015 + Math.random() * 0.003
  }));

  // Soft Atmospheric 3D Cloud Banks
  const clouds = Array.from({ length: 9 }, (_, i) => ({
    wx: -1350 + i * 330 + (Math.random() - 0.5) * 140,
    wy: 185 + Math.random() * 210,
    wz: 820 + (i % 3) * 230,
    rx: 210 + Math.random() * 120,
    ry: 46 + Math.random() * 24,
    drift: 0.05 + Math.random() * 0.07
  }));

  let meteors = [];
  let lastMeteorSpawn = 0;

  const particles = Array.from({ length: 95 }, () => ({
    wx: (Math.random() - 0.5) * 850,
    wy: -180 + Math.random() * 480,
    wz: 110 + Math.random() * 460,
    speed: 0.45 + Math.random() * 0.85,
    phase: Math.random() * Math.PI * 2,
    size: 1.0 + Math.random() * 2.0
  }));

  const brimDroplets = Array.from({ length: 14 }, (_, i) => ({
    angle: -1.1 + (i / 13) * 2.2,
    len: 3.5 + (i * 5) % 7,
    phase: i * 0.85
  }));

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

  // ========================================================================
  // TRUE 3D PERSPECTIVE CAMERA (+X = Right, +Y = Up, +Z = Forward into scene)
  // ========================================================================
  const FOV = 560;
  function project3D(wx, wy, wz, camYaw, camPitch) {
    const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
    const rx = wx * cosY - wz * sinY;
    const rz = wx * sinY + wz * cosY;

    const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
    const ry = wy * cosP - rz * sinP;
    const fz = wy * sinP + rz * cosP;

    const safeZ = Math.max(60, fz);
    const scale = FOV / safeZ;
    return {
      x: width * 0.5 + rx * scale,
      y: height * 0.52 - ry * scale,
      scale,
      z: fz
    };
  }

  function updateHUD() {
    const azEl = document.getElementById('azimuth-val');
    const deg = Math.round(smoothNormX * 32);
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
    if (reticle) {
      const svg = reticle.querySelector('svg');
      if (svg) {
        svg.style.transform = `perspective(180px) rotateY(${smoothNormX * 26}deg) rotateX(${-smoothNormY * 18}deg)`;
      }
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
    const horizonProj = project3D(0, -10, 900, camYaw, camPitch);
    const horizonY = Math.max(height * 0.34, Math.min(height * 0.78, horizonProj.y));

    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + height * 0.16);
    skyGrad.addColorStop(0.0, mode.sky[0]);
    skyGrad.addColorStop(0.32, mode.sky[1]);
    skyGrad.addColorStop(0.62, mode.sky[2]);
    skyGrad.addColorStop(0.84, mode.sky[3]);
    skyGrad.addColorStop(1.0, mode.sky[4]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    const sunProj = project3D(0, 15, 1100, camYaw, camPitch);
    const bloom = ctx.createRadialGradient(sunProj.x, horizonY, 10, sunProj.x, horizonY, width * 0.6);
    bloom.addColorStop(0, mode.sunGlow);
    bloom.addColorStop(0.6, 'rgba(255, 220, 180, 0.04)');
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);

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

    const [cr, cg, cb] = mode.cloudColor;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.wx += c.drift;
      if (c.wx > 1650) c.wx = -1650;

      const center = project3D(c.wx, c.wy, c.wz, camYaw, camPitch);
      if (center.x < -380 || center.x > width + 380) continue;

      const rx = c.rx * center.scale * 1.45;
      const ry = c.ry * center.scale * 1.35;

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.scale(1, ry / Math.max(1, rx));
      const mist = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      mist.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.16)`);
      mist.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, 0.06)`);
      mist.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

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

      ctx.strokeStyle = mode.hillRims[l];
      ctx.lineWidth = 1.25 - l * 0.1;
      ctx.beginPath();
      for (let i = 0; i < crestPts.length; i++) {
        if (i === 0) ctx.moveTo(crestPts[i].x, crestPts[i].y);
        else ctx.lineTo(crestPts[i].x, crestPts[i].y);
      }
      ctx.stroke();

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

    const groundEdge = project3D(0, -102, 145, camYaw, camPitch);
    const groundY = Math.max(height * 0.68, Math.min(height * 0.88, groundEdge.y));
    const groundGrad = ctx.createLinearGradient(0, groundY - 10, 0, height);
    groundGrad.addColorStop(0, mode.groundTop);
    groundGrad.addColorStop(1, mode.groundBot);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY - 10, width, height - groundY + 10);
  }

  // ========================================================================
  // EXACT 3D CHARACTER POINT TRANSFORM
  // Local Space: +X = Right, +Y = Up, -Z = Front (facing viewer)
  // ========================================================================
  function projectCharPoint(lx, ly, lz, yaw, pitch, roll, pivotY, charZ, camYaw, camPitch) {
    // 1. Pitch around X-axis: pitch > 0 tilts front (-Z) UP (+Y)
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const y1 = ly * cosP - lz * sinP;
    const z1 = ly * sinP + lz * cosP;

    // 2. Yaw around Y-axis: yaw > 0 turns front (-Z) RIGHT (+X)
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const x2 = lx * cosY - z1 * sinY;
    const z2 = lx * sinY + z1 * cosY;

    // 3. Subtle Roll around Z-axis
    const cosR = Math.cos(roll), sinR = Math.sin(roll);
    const x3 = x2 * cosR - y1 * sinR;
    const y3 = x2 * sinR + y1 * cosR;

    return project3D(x3, y3 + pivotY, z2 + charZ, camYaw, camPitch);
  }

  function fillPoly(pts, fillStyle, strokeStyle = null, lineWidth = 1) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  // ========================================================================
  // SCULPTED CYBER-SAMURAI WARRIOR (Proper 3D Depth-Sorted Hat + Armored Body)
  // ========================================================================
  function drawCyberSamuraiWarrior(now, camYaw, camPitch, mode) {
    // Mouse tracking:
    // smoothNormX > 0 (right) => headYaw > 0 (looks right)
    // smoothNormY < 0 (up)    => headPitch > 0 (tilts up)
    // Downward pitch capped at -0.11 so front brim rests right at the brow, never hiding eyes.
    const headYaw = smoothNormX * 0.56;
    const headPitch = Math.max(-0.11, Math.min(0.36, -smoothNormY * 0.24));
    const headRoll = -smoothNormX * 0.05;

    // Torso follows with natural human shoulder inertia
    const bodyYaw = headYaw * 0.34;
    const bodyPitch = headPitch * 0.14;
    const bodyRoll = headRoll * 0.32;

    const breatheY = Math.sin(now * 0.0016) * 1.8 + 14;
    const charZ = 285;

    const pHead = (lx, ly, lz) =>
      projectCharPoint(lx, ly, lz, headYaw, headPitch, headRoll, breatheY, charZ, camYaw, camPitch);

    const pBody = (lx, ly, lz) =>
      projectCharPoint(lx, ly, lz, bodyYaw, bodyPitch, bodyRoll, breatheY, charZ, camYaw, camPitch);

    // 1. Atmospheric Backlight Halo behind Silhouette
    const haloCenter = pHead(0, -10, 25);
    const haloRad = 225 * haloCenter.scale;
    const haloGrad = ctx.createRadialGradient(haloCenter.x, haloCenter.y, 16, haloCenter.x, haloCenter.y, haloRad);
    haloGrad.addColorStop(0, mode.sunGlow);
    haloGrad.addColorStop(0.65, 'rgba(255,255,255,0.03)');
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(haloCenter.x, haloCenter.y, haloRad, 0, Math.PI * 2);
    ctx.fill();

    // ====================================================================
    // 2. PRE-COMPUTE HAT GEOMETRY & SPLIT BACK vs FRONT BY 3D DEPTH (Z)
    //    Back half is drawn BEFORE head/body so tilting up NEVER covers face!
    // ====================================================================
    const hatApexY = 74;
    const hatBrimY = 25;
    const hatRadius = 118;
    const radialSegments = 48;

    const apexPt = pHead(0, hatApexY, 0);
    const headPivotCenter = pHead(0, 24, 0);
    const brimPts = [];
    for (let i = 0; i <= radialSegments; i++) {
      const theta = (i / radialSegments) * Math.PI * 2;
      const bx = Math.sin(theta) * hatRadius;
      const bz = -Math.cos(theta) * hatRadius;
      brimPts.push({
        theta,
        pt: pHead(bx, hatBrimY, bz)
      });
    }

    const backWedges = [];
    const frontWedges = [];
    for (let i = 0; i < radialSegments; i++) {
      const b0 = brimPts[i];
      const b1 = brimPts[i + 1];
      const avgZ = (b0.pt.z + b1.pt.z + apexPt.z) / 3;
      const item = { i, b0, b1, avgZ };
      if (avgZ > headPivotCenter.z) backWedges.push(item);
      else frontWedges.push(item);
    }
    backWedges.sort((a, b) => b.avgZ - a.avgZ);
    frontWedges.sort((a, b) => b.avgZ - a.avgZ);

    const drawHatWedge = (w) => {
      const { i, b0, b1 } = w;
      const lightAngle = b0.theta - headYaw * 1.1 + 0.45;
      const spec = Math.pow(Math.max(0, Math.cos(lightAngle)), 2.2);
      const isHighlightRib = i % 2 === 0;

      const baseLum = isHighlightRib ? Math.round(22 + spec * 34) : Math.round(11 + spec * 16);
      const ribGrad = ctx.createLinearGradient(apexPt.x, apexPt.y, b0.pt.x, b0.pt.y);
      ribGrad.addColorStop(0, `rgb(${baseLum + 10}, ${baseLum + 13}, ${baseLum + 20})`);
      ribGrad.addColorStop(0.65, `rgb(${baseLum}, ${baseLum + 2}, ${baseLum + 7})`);
      ribGrad.addColorStop(1, '#080a0f');

      fillPoly(
        [apexPt, b0.pt, b1.pt],
        ribGrad,
        isHighlightRib ? `rgba(255, 255, 255, ${0.07 + spec * 0.20})` : 'rgba(0, 0, 0, 0.42)',
        0.7
      );
    };

    // 2A. Draw BACK Half of Hat (Behind Head & Shoulders)
    for (const w of backWedges) drawHatWedge(w);

    // Back inner brim underside (visible behind neck when tilting up)
    const backBrimArc = brimPts.filter(b => b.pt.z >= headPivotCenter.z);
    if (backBrimArc.length > 2) {
      fillPoly(
        [headPivotCenter, ...backBrimArc.map(b => b.pt)],
        '#050609',
        'rgba(255, 255, 255, 0.08)',
        0.8
      );
    }

    // ====================================================================
    // 3. SCULPTED CYBER-SAMURAI WARRIOR UPPER BODY (Shoulders, Pauldrons, Chest)
    // ====================================================================
    // 3a. Upper Arms / Sleeves (Behind Torso & Pauldrons)
    for (const s of [-1, 1]) {
      const armPoly = [
        pBody(s * 88, -78, 12),
        pBody(s * 124, -92, 6),
        pBody(s * 136, -195, -6),
        pBody(s * 96, -195, -14)
      ];
      const armGrad = ctx.createLinearGradient(armPoly[0].x, armPoly[0].y, armPoly[1].x, armPoly[1].y);
      armGrad.addColorStop(0, '#090b10');
      armGrad.addColorStop(0.5, '#151a24');
      armGrad.addColorStop(1, '#07090d');
      fillPoly(armPoly, armGrad, 'rgba(255, 255, 255, 0.12)', 0.9);
    }

    // 3b. Broad Trapezius & Sculpted Torso Base (Tapered Athletic Silhouette)
    const torsoBase = [
      pBody(-32, -56, 8),     // left neck base
      pBody(32, -56, 8),      // right neck base
      pBody(96, -78, -4),     // right shoulder
      pBody(104, -124, -18),  // right lat
      pBody(84, -195, -24),   // right waist
      pBody(-84, -195, -24),  // left waist
      pBody(-104, -124, -18), // left lat
      pBody(-96, -78, -4)     // left shoulder
    ];
    const torsoTopPt = pBody(0, -56, -20);
    const torsoBotPt = pBody(0, -195, -24);
    const torsoGrad = ctx.createLinearGradient(torsoTopPt.x, torsoTopPt.y, torsoBotPt.x, torsoBotPt.y);
    torsoGrad.addColorStop(0, '#171c26');
    torsoGrad.addColorStop(0.45, '#0d1017');
    torsoGrad.addColorStop(1, '#06080c');
    fillPoly(torsoBase, torsoGrad, 'rgba(255, 255, 255, 0.15)', 1.1);

    // 3c. Articulated Armored Neck Column & Cervical Rings
    const neckPoly = [
      pHead(-22, -40, -12),
      pHead(22, -40, -12),
      pBody(26, -64, -18),
      pBody(-26, -64, -18)
    ];
    fillPoly(neckPoly, '#0b0e14', 'rgba(255, 255, 255, 0.14)', 0.9);

    for (let r = 0; r < 3; r++) {
      const t = (r + 1) / 4;
      const ringY = -42 - t * 20;
      const ringL = pBody(-22 - t * 3, ringY, -16);
      const ringM = pBody(0, ringY - 2, -23);
      const ringR = pBody(22 + t * 3, ringY, -16);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(ringL.x, ringL.y);
      ctx.quadraticCurveTo(ringM.x, ringM.y, ringR.x, ringR.y);
      ctx.stroke();
    }

    // 3d. Tailored High Samurai Collar (Eri) framing the Neck
    for (const s of [-1, 1]) {
      const collarLapel = [
        pBody(s * 26, -50, -8),
        pBody(s * 46, -54, -22),
        pBody(s * 34, -84, -36),
        pBody(s * 8, -94, -38),
        pBody(s * 18, -64, -22)
      ];
      const lapelGrad = ctx.createLinearGradient(collarLapel[1].x, collarLapel[1].y, collarLapel[3].x, collarLapel[3].y);
      lapelGrad.addColorStop(0, '#2a3140');
      lapelGrad.addColorStop(1, '#0c0f15');
      fillPoly(collarLapel, lapelGrad, mode.rimLight, 1.0);
    }

    // 3e. Sculpted Samurai Pectoral Armor Plates (Do-Maru Cuirass)
    for (const s of [-1, 1]) {
      const pecPlate = [
        pBody(s * 6, -86, -38),
        pBody(s * 44, -76, -32),
        pBody(s * 82, -88, -18),
        pBody(s * 76, -132, -26),
        pBody(s * 12, -136, -42)
      ];
      const pg = ctx.createLinearGradient(pecPlate[1].x, pecPlate[1].y, pecPlate[3].x, pecPlate[3].y);
      pg.addColorStop(0, '#262d3b');
      pg.addColorStop(0.55, '#11151e');
      pg.addColorStop(1, '#090b10');
      fillPoly(pecPlate, pg, 'rgba(255, 255, 255, 0.22)', 1.05);

      // Brushed metallic trim along upper chest edge
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pecPlate[0].x, pecPlate[0].y);
      ctx.lineTo(pecPlate[1].x, pecPlate[1].y);
      ctx.lineTo(pecPlate[2].x, pecPlate[2].y);
      ctx.stroke();
    }

    // Central Sternum Reactor Crest (Subtle Crimson Power Core)
    const coreTop = pBody(0, -96, -42);
    const coreBot = pBody(0, -124, -44);
    const coreMid = pBody(0, -110, -45);
    const coreGlow = ctx.createRadialGradient(coreMid.x, coreMid.y, 1, coreMid.x, coreMid.y, 24 * coreMid.scale);
    coreGlow.addColorStop(0, 'rgba(255, 59, 48, 0.55)');
    coreGlow.addColorStop(1, 'rgba(255, 59, 48, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(coreMid.x, coreMid.y, 24 * coreMid.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 2.2 * coreMid.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(coreTop.x, coreTop.y);
    ctx.lineTo(coreBot.x, coreBot.y);
    ctx.stroke();

    // 3f. Layered Horizontal Abdominal Armor Lames (Kusazuri / Tassets)
    for (let row = 0; row < 3; row++) {
      const yTop = -138 - row * 18;
      const yBot = yTop - 15;
      const wTop = 74 - row * 3;
      const wBot = 71 - row * 3;
      const lamePoly = [
        pBody(-wTop, yTop, -26),
        pBody(0, yTop - 3, -41),
        pBody(wTop, yTop, -26),
        pBody(wBot, yBot, -25),
        pBody(0, yBot - 3, -40),
        pBody(-wBot, yBot, -25)
      ];
      fillPoly(
        lamePoly,
        row % 2 === 0 ? '#11151f' : '#0c0f17',
        'rgba(255, 255, 255, 0.16)',
        0.95
      );
    }

    // 3g. Segmented 4-Plate Samurai Shoulder Pauldrons (Sode)
    for (const s of [-1, 1]) {
      for (let p = 0; p < 4; p++) {
        const pyTop = -72 - p * 14;
        const pyBot = pyTop - 13;
        const pxIn = s * (74 + p * 4);
        const pxOut = s * (114 + p * 5);
        const pauldronPlate = [
          pBody(pxIn, pyTop, -18),
          pBody(pxOut, pyTop - 6, -6),
          pBody(pxOut + s * 3, pyBot - 6, -6),
          pBody(pxIn, pyBot, -19)
        ];
        const sodeGrad = ctx.createLinearGradient(
          pauldronPlate[0].x, pauldronPlate[0].y,
          pauldronPlate[1].x, pauldronPlate[1].y
        );
        sodeGrad.addColorStop(0, '#28303e');
        sodeGrad.addColorStop(0.6, '#121620');
        sodeGrad.addColorStop(1, '#090b10');

        fillPoly(
          pauldronPlate,
          sodeGrad,
          p === 0 ? mode.rimLight : 'rgba(255, 255, 255, 0.22)',
          p === 0 ? 1.25 : 0.9
        );
      }
    }

    // ====================================================================
    // 4. SCULPTED CYBER-SAMURAI HELMET & FACEPLATE (Seated Inside Hat)
    // ====================================================================
    // 4a. Brushed Chrome Ear / Temple Turbine Pods
    const sides = [-1, 1];
    sides.sort((a, b) => pHead(b * 52, -2, -4).z - pHead(a * 52, -2, -4).z);

    for (const s of sides) {
      const podOuter = pHead(s * 52, -2, -2);
      const podInner = pHead(s * 42, -2, -4);
      const podRx = 13 * podOuter.scale;
      const podRy = 18 * podOuter.scale;

      ctx.fillStyle = '#11151d';
      ctx.beginPath();
      ctx.ellipse(podInner.x, podInner.y, podRx * 1.05, podRy * 1.08, headRoll, 0, Math.PI * 2);
      ctx.fill();

      const chromeGrad = ctx.createLinearGradient(
        podOuter.x - podRx, podOuter.y - podRy,
        podOuter.x + podRx, podOuter.y + podRy
      );
      chromeGrad.addColorStop(0, '#e2e8f0');
      chromeGrad.addColorStop(0.45, '#64748b');
      chromeGrad.addColorStop(1, '#1e293b');

      ctx.fillStyle = chromeGrad;
      ctx.beginPath();
      ctx.ellipse(podOuter.x, podOuter.y, podRx * 0.85, podRy * 0.88, headRoll, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 4b. Main Glossy Obsidian Lacquer Helmet & Angular Jaw Shell
    const jawPoly = [
      pHead(-44, 22, -14),
      pHead(44, 22, -14),
      pHead(46, -12, -22),
      pHead(33, -42, -34),
      pHead(13, -58, -43),
      pHead(-13, -58, -43),
      pHead(-33, -42, -34),
      pHead(-46, -12, -22)
    ];

    const hTop = pHead(0, 32, -20);
    const hBot = pHead(0, -60, -42);
    const shellGrad = ctx.createLinearGradient(hTop.x - 38, hTop.y, hBot.x + 38, hBot.y);
    shellGrad.addColorStop(0, '#2a303d');
    shellGrad.addColorStop(0.35, '#12161f');
    shellGrad.addColorStop(0.75, '#090b10');
    shellGrad.addColorStop(1, '#1a202c');

    fillPoly(jawPoly, shellGrad, 'rgba(255, 255, 255, 0.22)', 1.15);

    // Subtle lacquer armor panel seam lines on cheeks & mandible
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 0.95;
    for (const s of [-1, 1]) {
      const p1 = pHead(s * 36, -16, -30);
      const p2 = pHead(s * 21, -34, -41);
      const p3 = pHead(s * 15, -52, -44);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
    }

    // 4c. Brushed Metallic Silver Cheekbone Guards
    for (const s of [-1, 1]) {
      const cheekGuard = [
        pHead(s * 47, -2, -22),
        pHead(s * 23, -10, -44),
        pHead(s * 19, -20, -45),
        pHead(s * 41, -16, -30)
      ];
      const cg = ctx.createLinearGradient(cheekGuard[0].x, cheekGuard[0].y, cheekGuard[1].x, cheekGuard[1].y);
      cg.addColorStop(0, '#cbd5e1');
      cg.addColorStop(0.5, '#64748b');
      cg.addColorStop(1, '#e2e8f0');
      fillPoly(cheekGuard, cg, 'rgba(255, 255, 255, 0.45)', 0.9);
    }

    // 4d. Angular Samurai Brow Plate
    const browPlate = [
      pHead(-43, 22, -18),
      pHead(0, 28, -32),
      pHead(43, 22, -18),
      pHead(33, 3, -41),
      pHead(0, -2, -48),
      pHead(-33, 3, -41)
    ];
    const browGrad = ctx.createLinearGradient(hTop.x, hTop.y, hTop.x, hTop.y + 32 * hTop.scale);
    browGrad.addColorStop(0, '#333b4a');
    browGrad.addColorStop(1, '#0c0f15');
    fillPoly(browPlate, browGrad, 'rgba(255, 255, 255, 0.24)', 1);

    // 4e. Dark Recessed Nasal / Mouth Guard Bridge
    const mouthPlate = [
      pHead(-22, -6, -45),
      pHead(22, -6, -45),
      pHead(17, -24, -46),
      pHead(-17, -24, -46)
    ];
    fillPoly(mouthPlate, '#080a0f', 'rgba(255, 255, 255, 0.18)', 0.9);

    // 4f. GLOWING CYBER-SAMURAI EYES (Cursor-Tracking Crimson Lenses)
    const pulse = 0.88 + 0.12 * Math.sin(now * 0.004);
    for (const s of [-1, 1]) {
      const socket = [
        pHead(s * 8.5, 4.5, -45.5),
        pHead(s * 26.5, 9.5, -41.5),
        pHead(s * 28.5, 2.5, -40.5),
        pHead(s * 11.5, -0.5, -45.5)
      ];
      fillPoly(socket, '#040508', 'rgba(255, 255, 255, 0.28)', 0.85);

      const gazeShiftX = smoothNormX * 1.5;
      const gazeShiftY = -smoothNormY * 0.8;
      const eyeCenter = pHead(
        s * 18 + gazeShiftX,
        4.0 + gazeShiftY,
        -44.0
      );

      // Crimson optical glow halo
      const eyeGlow = ctx.createRadialGradient(
        eyeCenter.x, eyeCenter.y, 1,
        eyeCenter.x, eyeCenter.y, 26 * eyeCenter.scale
      );
      eyeGlow.addColorStop(0, `rgba(255, 59, 48, ${0.95 * pulse})`);
      eyeGlow.addColorStop(0.45, `rgba(255, 45, 35, ${0.35 * pulse})`);
      eyeGlow.addColorStop(1, 'rgba(255, 45, 35, 0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(eyeCenter.x, eyeCenter.y, 26 * eyeCenter.scale, 0, Math.PI * 2);
      ctx.fill();

      // Sharp angular glowing eye lens
      const eyeLens = [
        pHead(s * 11 + gazeShiftX, 3.6 + gazeShiftY, -45.8),
        pHead(s * 24 + gazeShiftX, 7.2 + gazeShiftY, -42.8),
        pHead(s * 25 + gazeShiftX, 2.6 + gazeShiftY, -42.4),
        pHead(s * 13 + gazeShiftX, 0.8 + gazeShiftY, -45.6)
      ];
      fillPoly(eyeLens, '#ff3b30', '#ffb4ae', 0.85);

      // Hot bright specular pupil core
      ctx.fillStyle = '#ffe5e2';
      ctx.beginPath();
      ctx.arc(eyeCenter.x, eyeCenter.y, 2.1 * eyeCenter.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4g. Sculpted Metallic Chrome Chin Guard
    const chinGuard = [
      pHead(-12, -44, -44),
      pHead(12, -44, -44),
      pHead(9, -59, -44),
      pHead(-9, -59, -44)
    ];
    const chinGrad = ctx.createLinearGradient(chinGuard[0].x, chinGuard[0].y, chinGuard[2].x, chinGuard[2].y);
    chinGrad.addColorStop(0, '#94a3b8');
    chinGrad.addColorStop(0.5, '#e2e8f0');
    chinGrad.addColorStop(1, '#475569');
    fillPoly(chinGuard, chinGrad, 'rgba(255,255,255,0.45)', 0.9);

    // ====================================================================
    // 5. FRONT HALF OF KASA HAT (Attached Snugly Over Upper Cranium)
    // ====================================================================
    // Inner headband collar securing hat directly onto the helmet crown
    const crownBand = [
      pHead(-42, 23, -16),
      pHead(0, 29, -30),
      pHead(42, 23, -16),
      pHead(38, 28, -14),
      pHead(0, 34, -26),
      pHead(-38, 28, -14)
    ];
    fillPoly(crownBand, '#0c0f16', 'rgba(255, 255, 255, 0.25)', 0.9);

    // Front inner brim shadow (only between head crown and front brim edge)
    const frontBrimArc = brimPts.filter(b => b.pt.z <= headPivotCenter.z);
    if (frontBrimArc.length > 2) {
      fillPoly(
        [headPivotCenter, ...frontBrimArc.map(b => b.pt)],
        '#06070a',
        null
      );
    }

    // Front Conical Hat Wedges (Depth-Sorted Back-to-Front)
    for (const w of frontWedges) drawHatWedge(w);

    // Crisp Full Outer Brim Rim Highlight
    ctx.strokeStyle = mode.rimLight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= radialSegments; i++) {
      const p = brimPts[i].pt;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Hanging Water Droplets on Front Brim
    if (mode.droplets) {
      for (const d of brimDroplets) {
        const bx = Math.sin(d.angle) * hatRadius;
        const bz = -Math.cos(d.angle) * hatRadius;
        const edgePt = pHead(bx, hatBrimY, bz);
        const dripOsc = Math.sin(now * 0.003 + d.phase) * 1.3;
        const dropLen = (d.len + dripOsc) * edgePt.scale;

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.46)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(edgePt.x, edgePt.y);
        ctx.lineTo(edgePt.x, edgePt.y + dropLen);
        ctx.stroke();

        ctx.fillStyle = 'rgba(240, 249, 255, 0.80)';
        ctx.beginPath();
        ctx.arc(edgePt.x, edgePt.y + dropLen, 1.35 * edgePt.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw3DWeather(now, camYaw, camPitch, mode) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (mode.weather === 'rain') {
        p.wy -= p.speed * 8.2;
        p.wx -= p.speed * 0.9;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 850; }
        const top = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        const bot = project3D(p.wx - 2.0, p.wy - 16, p.wz, camYaw, camPitch);
        ctx.strokeStyle = 'rgba(215, 230, 248, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bot.x, bot.y);
        ctx.stroke();
      } else if (mode.weather === 'snow') {
        p.wy -= p.speed * 1.1;
        p.wx += Math.sin(now * 0.0012 + p.phase) * 0.55;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 850; }
        const pt = project3D(p.wx, p.wy, p.wz, camYaw, camPitch);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.58)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.size * pt.scale * 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode.weather === 'sakura') {
        p.wy -= p.speed * 0.9;
        p.wx += Math.sin(now * 0.0015 + p.phase) * 0.85 + 0.35;
        if (p.wy < -190) { p.wy = 300; p.wx = (Math.random() - 0.5) * 850; }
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

    smoothNormX += (targetNormX - smoothNormX) * 0.055;
    smoothNormY += (targetNormY - smoothNormY) * 0.055;
    updateHUD();

    const mode = MODE_LIST[currentModeIdx];
    const camYaw = smoothNormX * 0.14;
    const camPitch = -smoothNormY * 0.09;

    ctx.clearRect(0, 0, width, height);
    draw3DEnvironment(now, camYaw, camPitch, mode);
    drawCyberSamuraiWarrior(now, camYaw, camPitch, mode);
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
