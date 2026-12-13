import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

/* --- 1. NEON REVEAL OPENING CURTAIN --- */
let neonTimers = [];

export function hideNeonReveal(immediate = false) {
  neonTimers.forEach(clearTimeout);
  neonTimers = [];
  const overlay = document.getElementById('neon-reveal');
  if (!overlay) return;
  if (immediate) {
    overlay.hidden = true;
    overlay.classList.remove('is-active', 'is-fading');
    return;
  }
  overlay.classList.add('is-fading');
  neonTimers.push(setTimeout(() => {
    overlay.hidden = true;
    overlay.classList.remove('is-active', 'is-fading');
  }, 820));
}

export function playNeonReveal(titleText) {
  neonTimers.forEach(clearTimeout);
  neonTimers = [];
  const overlay = document.getElementById('neon-reveal');
  const wordmark = document.getElementById('neon-wordmark');
  if (!overlay) return;

  if (wordmark) wordmark.textContent = (titleText || 'MY HUB').toUpperCase();
  overlay.classList.remove('is-active', 'is-fading');
  overlay.hidden = false;
  void overlay.offsetWidth;
  overlay.classList.add('is-active');

  overlay.onclick = () => hideNeonReveal(false);
  neonTimers.push(setTimeout(() => hideNeonReveal(false), 1850));
}

/* --- 2. LANDING 3D PORTAL --- */
let landingRaf = null;

export function stopLandingPortal() {
  if (landingRaf) {
    cancelAnimationFrame(landingRaf);
    landingRaf = null;
  }
}

export function initLandingPortal(canvasId = 'bg3d') {
  stopLandingPortal();
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 6.2;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const hubGroup = new THREE.Group();
    hubGroup.position.x = window.innerWidth > 860 ? -1.35 : 0;
    scene.add(hubGroup);

    const coreMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.9, flatShading: true })
    );
    hubGroup.add(coreMesh);

    const wireMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.52, 1),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true, transparent: true, opacity: 0.28 })
    );
    hubGroup.add(wireMesh);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.014, 16, 100),
      new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.7 })
    );
    ring1.rotation.set(Math.PI / 3, 0.2, 0);
    hubGroup.add(ring1);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const light1 = new THREE.PointLight(0x38bdf8, 20, 20);
    light1.position.set(4, 4, 5);
    scene.add(light1);

    let mouseX = 0, mouseY = 0;
    window.addEventListener('pointermove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 0.9;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 0.9;
    }, { passive: true });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      hubGroup.position.x = window.innerWidth > 860 ? -1.35 : 0;
    });

    const clock = new THREE.Clock();
    function animate() {
      landingRaf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      coreMesh.rotation.y = t * 0.25;
      wireMesh.rotation.y = -t * 0.16;
      ring1.rotation.z = t * 0.35;
      hubGroup.position.y = Math.sin(t * 1.4) * 0.12;
      hubGroup.rotation.y += (mouseX - hubGroup.rotation.y) * 0.05;
      hubGroup.rotation.x += (mouseY - hubGroup.rotation.x) * 0.05;
      renderer.render(scene, camera);
    }
    animate();
  } catch (err) {
    console.warn('Landing 3D skipped:', err);
  }
}

/* --- 3. DASHBOARD 3D AUTOMATON STAGE --- */
export const ENV_CONFIG = {
  rain: { label: 'Afternoon • Rain', visor: 0xff3b30, rim1: 0xdbeafe, rim2: 0x64748b, rain: true },
  noir: { label: 'Midnight • Clear', visor: 0x38bdf8, rim1: 0x38bdf8, rim2: 0x1e293b, rain: false },
  dusk: { label: 'Solar • Dusk',     visor: 0xf2a900, rim1: 0xfde68a, rim2: 0x78350f, rain: true }
};

let stageRaf = null;
let currentEnv = 'rain';

export function cycleEnvironment() {
  const order = ['rain', 'noir', 'dusk'];
  currentEnv = order[(order.indexOf(currentEnv) + 1) % order.length];
  return currentEnv;
}

export function getEnvironment() {
  return currentEnv;
}

export function stopAutomatonStage() {
  if (stageRaf) {
    cancelAnimationFrame(stageRaf);
    stageRaf = null;
  }
}

export function startAutomatonStage() {
  stopAutomatonStage();
  const canvas = document.getElementById('automaton-canvas');
  const scanCanvas = document.getElementById('scan-canvas');
  const reticle = document.getElementById('scan-reticle');
  if (!canvas) return;

  let manualScanYaw = 0;
  let isDraggingScan = false;
  let lastScanDragX = 0;

  if (reticle) {
    reticle.onpointerdown = (e) => {
      isDraggingScan = true;
      lastScanDragX = e.clientX;
    };
  }
  window.addEventListener('pointerup', () => { isDraggingScan = false; });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.15, 5.4);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x12151c, metalness: 0.88, roughness: 0.18 });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x262c38, metalness: 0.82, roughness: 0.32 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, metalness: 0.65, roughness: 0.35, side: THREE.DoubleSide });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x161920, metalness: 0.2, roughness: 0.78 });
  const visorMat = new THREE.MeshBasicMaterial({ color: ENV_CONFIG[currentEnv].visor });

  const characterRoot = new THREE.Group();
  characterRoot.position.y = -0.18;
  scene.add(characterRoot);

  // Pleated Collar
  const collarGroup = new THREE.Group();
  collarGroup.position.y = -1.25;
  characterRoot.add(collarGroup);

  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const radius = 0.72 + Math.pow(t, 1.35) * 0.62;
    const pleat = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.055, 12, 64), collarMat);
    pleat.rotation.x = Math.PI / 2;
    pleat.scale.set(1.12, 0.86, 1);
    pleat.position.y = -0.55 + i * 0.075;
    collarGroup.add(pleat);
  }

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.08;
  characterRoot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 32), lacquerMat);
  cranium.scale.set(0.92, 1.08, 1.02);
  headGroup.add(cranium);

  const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.71, 0.24, 32, 1, false, -1.2, 2.4), gunmetalMat);
  brow.position.set(0, 0.18, 0.05);
  headGroup.add(brow);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.36, 0.68, 24), lacquerMat);
  jaw.position.set(0, -0.34, 0.08);
  jaw.scale.set(0.95, 1, 1.05);
  headGroup.add(jaw);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.22), visorMat);
  visor.position.set(0, 0.02, 0.62);
  headGroup.add(visor);

  const visorGlow = new THREE.PointLight(ENV_CONFIG[currentEnv].visor, 3.5, 2.5);
  visorGlow.position.set(0, 0.02, 0.95);
  headGroup.add(visorGlow);

  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 28), gunmetalMat);
    earOuter.rotation.z = Math.PI / 2;
    earOuter.position.set(side * 0.66, 0.02, -0.02);
    headGroup.add(earOuter);

    const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 12, 28), lacquerMat);
    earRing.rotation.y = Math.PI / 2;
    earRing.position.set(side * 0.73, 0.02, -0.02);
    headGroup.add(earRing);
  });

  // Conical Kasa Hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.66, -0.02);
  hatGroup.rotation.x = 0.08;
  headGroup.add(hatGroup);

  hatGroup.add(new THREE.Mesh(new THREE.ConeGeometry(2.35, 0.68, 72, 1, true), hatMat));

  for (let r = 1; r <= 7; r++) {
    const frac = r / 7.3;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.35 * frac, 0.012, 8, 72), gunmetalMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.34 - 0.68 * frac;
    hatGroup.add(rib);
  }

  // Rain Streaks
  const rainCount = 320;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 11;
    const y = (Math.random() - 0.5) * 8;
    const z = (Math.random() - 0.5) * 7;
    const len = 0.22 + Math.random() * 0.18;
    rainPositions[i * 6] = x;
    rainPositions[i * 6 + 1] = y;
    rainPositions[i * 6 + 2] = z;
    rainPositions[i * 6 + 3] = x - 0.03;
    rainPositions[i * 6 + 4] = y - len;
    rainPositions[i * 6 + 5] = z;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.26 })
  );
  rainLines.visible = ENV_CONFIG[currentEnv].rain;
  scene.add(rainLines);

  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const rimLight1 = new THREE.DirectionalLight(ENV_CONFIG[currentEnv].rim1, 2.8);
  rimLight1.position.set(3.5, 4.5, 3);
  scene.add(rimLight1);
  const rimLight2 = new THREE.DirectionalLight(ENV_CONFIG[currentEnv].rim2, 1.8);
  rimLight2.position.set(-4, 2, -2);
  scene.add(rimLight2);

  let targetYaw = 0, targetPitch = 0;
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetYaw = nx * 0.52;
    targetPitch = ny * 0.26;
    if (isDraggingScan) {
      manualScanYaw += (e.clientX - lastScanDragX) * 0.015;
      lastScanDragX = e.clientX;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const scanCtx = scanCanvas ? scanCanvas.getContext('2d') : null;
  function drawWireframeHead(angleRad) {
    if (!scanCtx) return;
    const w = 96, h = 96;
    scanCtx.clearRect(0, 0, w, h);

    scanCtx.strokeStyle = 'rgba(255,255,255,0.35)';
    scanCtx.lineWidth = 1.2;
    const b = 8, p = 8;
    scanCtx.beginPath();
    scanCtx.moveTo(p, p + b); scanCtx.lineTo(p, p); scanCtx.lineTo(p + b, p);
    scanCtx.moveTo(w - p - b, p); scanCtx.lineTo(w - p, p); scanCtx.lineTo(w - p, p + b);
    scanCtx.moveTo(p, h - p - b); scanCtx.lineTo(p, h - p); scanCtx.lineTo(p + b, h - p);
    scanCtx.moveTo(w - p - b, h - p); scanCtx.lineTo(w - p, h - p); scanCtx.lineTo(w - p, h - p - b);
    scanCtx.stroke();

    const cx = w / 2, cy = h / 2 + 2;
    const slices = 13;
    for (let i = 0; i < slices; i++) {
      const t = (i / (slices - 1)) * 2 - 1;
      const y = cy + t * 28;
      const taper = t > 0 ? (1 - t * 0.42) : Math.sqrt(Math.max(0.05, 1 - t * t));
      const rx = 22 * taper;
      const ry = 4.2 * taper;
      const shiftX = Math.sin(angleRad) * (1 - Math.abs(t) * 0.4) * 7;

      scanCtx.strokeStyle = i === 5 ? 'rgba(255, 59, 48, 0.9)' : 'rgba(186, 230, 253, 0.42)';
      scanCtx.lineWidth = i === 5 ? 1.6 : 1;
      scanCtx.beginPath();
      scanCtx.ellipse(cx + shiftX, y, Math.max(2, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      scanCtx.stroke();
    }
  }

  const azEl = document.getElementById('azimuth-readout');
  const clock = new THREE.Clock();

  function animate() {
    stageRaf = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const cfg = ENV_CONFIG[currentEnv];
    visorMat.color.setHex(cfg.visor);
    visorGlow.color.setHex(cfg.visor);
    rimLight1.color.setHex(cfg.rim1);
    rimLight2.color.setHex(cfg.rim2);
    rainLines.visible = cfg.rain;

    const combinedYaw = targetYaw + manualScanYaw;
    headGroup.rotation.y += (combinedYaw - headGroup.rotation.y) * 0.08;
    headGroup.rotation.x += (targetPitch - headGroup.rotation.x) * 0.08;
    headGroup.position.y = 0.08 + Math.sin(t * 1.6) * 0.025;
    collarGroup.rotation.y = headGroup.rotation.y * 0.25;

    const deg = Math.round((headGroup.rotation.y * 180) / Math.PI);
    if (azEl) azEl.textContent = (deg >= 0 ? `+${deg}°` : `${deg}°`);

    if (rainLines.visible) {
      const pos = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        pos[i * 6 + 1] -= 0.16;
        pos[i * 6 + 4] -= 0.16;
        if (pos[i * 6 + 1] < -4) {
          pos[i * 6 + 1] = 4;
          pos[i * 6 + 4] = 3.72;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    drawWireframeHead(headGroup.rotation.y + t * 0.6);
    renderer.render(scene, camera);
  }

  animate();
}
