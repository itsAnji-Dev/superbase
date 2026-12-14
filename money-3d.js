/* ==========================================================================
   3D GOLD & OBSIDIAN VAULT GYROSCOPE — Three.js WebGL Stage for Money Tab
   ========================================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// Procedural studio reflection texture so metallic gold & obsidian gleam realistically
function createStudioEnvTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0.0, '#1e2433');
  base.addColorStop(0.45, '#090b10');
  base.addColorStop(0.55, '#17130c');
  base.addColorStop(1.0, '#050608');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 256);

  // Warm gold & cool rim softbox light strips for crisp metallic reflections
  const strips = [
    { x: 60,  y: 28,  w: 150, h: 24, color: 'rgba(255, 232, 178, 0.92)' },
    { x: 310, y: 42,  w: 140, h: 18, color: 'rgba(245, 185, 66, 0.85)' },
    { x: 140, y: 185, w: 220, h: 20, color: 'rgba(186, 230, 253, 0.55)' },
    { x: 20,  y: 115, w: 90,  h: 40, color: 'rgba(253, 224, 138, 0.65)' }
  ];

  for (const s of strips) {
    ctx.save();
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture(stops) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let booted = false;

export function initMoney3D() {
  const canvas = document.getElementById('money-3d-canvas');
  if (!canvas || booted) return;
  booted = true;

  // 1. WebGL Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#06070b');
  scene.environment = createStudioEnvTexture();

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    100
  );
  camera.position.set(0, 0.06, 3.65);

  // 3. Cinematic Key, Rim & Core Lighting
  const ambientLight = new THREE.AmbientLight(0x1e2536, 0.65);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.8);
  keyLight.position.set(-3.2, 2.4, 3.2);
  scene.add(keyLight);

  const emeraldRimLight = new THREE.DirectionalLight(0x34d399, 1.15);
  emeraldRimLight.position.set(3.4, -1.8, -2.2);
  scene.add(emeraldRimLight);

  const corePointLight = new THREE.PointLight(0xf5b942, 2.4, 5.5);
  corePointLight.position.set(0, 0, 0.4);
  scene.add(corePointLight);

  // 4. Deep-Space Starfield
  const starCount = 2200;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#d1fae5'),
    new THREE.Color('#e2e8f0')
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 14 + Math.random() * 34;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const col = palette[i % palette.length];
    const b = 0.4 + Math.random() * 0.6;
    starColors[i * 3] = col.r * b;
    starColors[i * 3 + 1] = col.g * b;
    starColors[i * 3 + 2] = col.b * b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starTex = createRadialGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(254,243,199,0.6)'],
    [1, 'rgba(255,255,255,0)']
  ]);

  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.13,
      map: starTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(starField);

  // 5. Warm Gold & Emerald Cosmic Aura behind the Vault
  const auraGroup = new THREE.Group();
  const goldNebulaTex = createRadialGlowTexture([
    [0, 'rgba(245, 185, 66, 0.16)'],
    [0.45, 'rgba(180, 120, 30, 0.06)'],
    [1, 'rgba(6, 7, 11, 0)']
  ]);
  const emeraldNebulaTex = createRadialGlowTexture([
    [0, 'rgba(52, 211, 153, 0.12)'],
    [0.5, 'rgba(16, 185, 129, 0.04)'],
    [1, 'rgba(6, 7, 11, 0)']
  ]);

  const centerAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: goldNebulaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  centerAura.position.set(0, 0, -2.8);
  centerAura.scale.set(6.8, 5.4, 1);
  auraGroup.add(centerAura);

  const sideAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: emeraldNebulaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  sideAura.position.set(2.4, -1.1, -4.5);
  sideAura.scale.set(7.5, 5.8, 1);
  auraGroup.add(sideAura);

  scene.add(auraGroup);

  // 6. Main 3D Vault Gyroscope Assembly
  const vaultRoot = new THREE.Group();
  scene.add(vaultRoot);

  // Metallic Materials
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.94,
    roughness: 0.16,
    envMapIntensity: 1.4
  });

  const champagneMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a3,
    metalness: 0.92,
    roughness: 0.2,
    envMapIntensity: 1.3
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x111521,
    metalness: 0.88,
    roughness: 0.18,
    flatShading: true,
    envMapIntensity: 1.25
  });

  // 6A. Sculpted Faceted Obsidian Crystal Core + Golden Wireframe Cage
  const coreGroup = new THREE.Group();
  vaultRoot.add(coreGroup);

  const crystalGeo = new THREE.IcosahedronGeometry(0.54, 1);
  const crystalMesh = new THREE.Mesh(crystalGeo, obsidianMat);
  coreGroup.add(crystalMesh);

  const cageGeo = new THREE.IcosahedronGeometry(0.565, 1);
  const cageMat = new THREE.MeshBasicMaterial({
    color: 0xf5b942,
    wireframe: true,
    transparent: true,
    opacity: 0.22
  });
  const cageMesh = new THREE.Mesh(cageGeo, cageMat);
  coreGroup.add(cageMesh);

  // 6B. Inner Precision 24K Gold Ring + 24 Radial Studs
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.x = THREE.MathUtils.degToRad(58);
  innerRingGroup.rotation.y = THREE.MathUtils.degToRad(-24);
  vaultRoot.add(innerRingGroup);

  const innerTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.022, 24, 128),
    goldMat
  );
  innerRingGroup.add(innerTorus);

  const studGeo = new THREE.BoxGeometry(0.014, 0.045, 0.026);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, champagneMat);
    stud.position.set(Math.cos(angle) * 0.84, Math.sin(angle) * 0.84, 0);
    stud.rotation.z = angle + Math.PI / 2;
    innerRingGroup.add(stud);
  }

  // 6C. Middle Brushed Obsidian & Gold Gimbal Ring
  const midRingGroup = new THREE.Group();
  midRingGroup.rotation.x = THREE.MathUtils.degToRad(-42);
  midRingGroup.rotation.z = THREE.MathUtils.degToRad(34);
  vaultRoot.add(midRingGroup);

  const midTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.028, 24, 140),
    obsidianMat
  );
  midRingGroup.add(midTorus);

  const midTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.088, 0.007, 16, 140),
    goldMat
  );
  midRingGroup.add(midTrim);

  // Four cardinal gold nodes on middle gimbal
  const nodeGeo = new THREE.SphereGeometry(0.036, 16, 16);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeo, champagneMat);
    node.position.set(Math.cos(a) * 1.06, Math.sin(a) * 1.06, 0);
    midRingGroup.add(node);
  }

  // 6D. Outer Fine Orbital Ring + Orbiting Emerald & Gold Light Beacons
  const outerRingGroup = new THREE.Group();
  outerRingGroup.rotation.x = THREE.MathUtils.degToRad(72);
  outerRingGroup.rotation.y = THREE.MathUtils.degToRad(18);
  vaultRoot.add(outerRingGroup);

  const outerTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.011, 16, 160),
    champagneMat
  );
  outerRingGroup.add(outerTorus);

  const beaconGold = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  outerRingGroup.add(beaconGold);

  const beaconEmerald = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
  );
  outerRingGroup.add(beaconEmerald);

  // 7. Floating 3D Golden Dust Motes around the Vault
  const moteCount = 240;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const radius = 0.75 + Math.random() * 1.45;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 1.65;
    motePos[i * 3] = Math.cos(theta) * radius;
    motePos[i * 3 + 1] = y;
    motePos[i * 3 + 2] = Math.sin(theta) * radius;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteTex = createRadialGlowTexture([
    [0, 'rgba(254, 240, 138, 1)'],
    [0.45, 'rgba(245, 185, 66, 0.45)'],
    [1, 'rgba(245, 185, 66, 0)']
  ]);
  const goldMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      size: 0.045,
      map: moteTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  vaultRoot.add(goldMotes);

  // 8. Interactive Cursor Parallax & Drag-to-Spin Inertia
  let targetMouseX = 0;
  let targetMouseY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;
  let isDragging = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let userSpinY = 0;
  let userTiltX = 0;
  let spinVelY = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        userSpinY += dx * 0.006;
        spinVelY = dx * 0.25;
        userTiltX = Math.max(-0.55, Math.min(0.55, userTiltX + dy * 0.0045));
        return;
      }
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input, select, .invest-modal-card, .hud-capsule')) return;
    isDragging = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // 9. 60fps Animation Loop
  let lastTime = performance.now();

  function animate(now) {
    if (!document.body.contains(canvas)) {
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;
    const t = now * 0.001;

    smoothMouseX += (targetMouseX - smoothMouseX) * 0.05;
    smoothMouseY += (targetMouseY - smoothMouseY) * 0.05;

    if (!isDragging) {
      userSpinY += spinVelY * dt;
      spinVelY *= 0.94;
    }

    // Counter-rotating 3D gyroscope rings & faceted crystal core
    coreGroup.rotation.y = t * 0.26;
    coreGroup.rotation.x = Math.sin(t * 0.4) * 0.18;

    innerRingGroup.rotation.z = t * 0.34;
    midRingGroup.rotation.y = -t * 0.24;
    outerRingGroup.rotation.z = t * 0.16;

    // Orbiting light beacons on outer ring
    beaconGold.position.set(Math.cos(t * 0.9) * 1.28, Math.sin(t * 0.9) * 1.28, 0);
    beaconEmerald.position.set(
      Math.cos(t * 0.9 + Math.PI) * 1.28,
      Math.sin(t * 0.9 + Math.PI) * 1.28,
      0
    );

    goldMotes.rotation.y = -t * 0.06;

    // Smooth camera / vault 3D parallax
    vaultRoot.rotation.y = userSpinY + smoothMouseX * 0.32;
    vaultRoot.rotation.x = userTiltX + smoothMouseY * 0.22;

    starField.rotation.y = t * 0.012 + smoothMouseX * 0.05;
    starField.rotation.x = smoothMouseY * 0.04;
    auraGroup.position.x = -smoothMouseX * 0.3;
    auraGroup.position.y = smoothMouseY * 0.22;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

export default initMoney3D;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMoney3D);
} else {
  initMoney3D();
}
