/* ==========================================================================
   PHOTOREALISTIC 3D EARTH & COSMOS — Three.js WebGL Background Stage
   ========================================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const PLANET_TEX_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/';

const MARKET_HUBS = [
  { name: 'New York',  lat: 40.71, lon: -74.01 },
  { name: 'London',    lat: 51.51, lon: -0.13  },
  { name: 'Dubai',     lat: 25.20, lon: 55.27  },
  { name: 'Mumbai',    lat: 19.08, lon: 72.88  },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59  },
  { name: 'Singapore', lat: 1.35,  lon: 103.82 },
  { name: 'Tokyo',     lat: 35.68, lon: 139.69 }
];

const MARKET_ARCS = [
  [0, 1], // NYC -> London
  [1, 2], // London -> Dubai
  [2, 3], // Dubai -> Mumbai
  [3, 4], // Mumbai -> Bengaluru
  [4, 5], // Bengaluru -> Singapore
  [5, 6], // Singapore -> Tokyo
  [0, 3]  // NYC -> Mumbai
];

function latLonToVec3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// Instant procedural fallback texture while high-res NASA textures stream in
function createFallbackEarthTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0c2340');
  grad.addColorStop(0.5, '#123c69');
  grad.addColorStop(1, '#0a1d36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft radial sprite texture for stars & cosmic nebula clouds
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

export function initSignalMap() {
  const canvas = document.getElementById('signal-bg-canvas');
  if (!canvas || booted) return;
  booted = true;

  const tooltip = document.getElementById('signal-tooltip');
  if (tooltip) tooltip.hidden = true;

  // 1. WebGL Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // 2. Scene & Perspective Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070c');

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    100
  );
  camera.position.set(0, 0.08, 3.35);

  // 3. Cinematic Space Lighting (Sunlit Africa/Europe/India + Soft Space Fill)
  const ambientLight = new THREE.AmbientLight(0x2a3b5c, 0.42);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfff6ea, 2.75);
  sunLight.position.set(-3.4, 1.45, 2.6);
  scene.add(sunLight);

  const rimBackLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimBackLight.position.set(2.8, -1.2, -2.5);
  scene.add(rimBackLight);

  // 4. Deep-Space Starfield (Multi-depth crisp stars)
  const starCount = 2600;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dbeafe'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#c7d2fe')
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 16 + Math.random() * 34;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const col = starPalette[i % starPalette.length];
    const brightness = 0.45 + Math.random() * 0.55;
    starColors[i * 3] = col.r * brightness;
    starColors[i * 3 + 1] = col.g * brightness;
    starColors[i * 3 + 2] = col.b * brightness;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starTex = createRadialGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(224,242,254,0.65)'],
    [1, 'rgba(255,255,255,0)']
  ]);

  const starMat = new THREE.PointsMaterial({
    size: 0.14,
    map: starTex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // 5. Subtle Cosmic Nebula Clouds behind the Earth
  const nebulaGroup = new THREE.Group();
  const nebulaTex = createRadialGlowTexture([
    [0, 'rgba(96, 165, 250, 0.18)'],
    [0.45, 'rgba(59, 130, 246, 0.07)'],
    [1, 'rgba(5, 7, 12, 0)']
  ]);
  const nebulaCoords = [
    [-3.8, 1.4, -7.5, 8.5],
    [3.6, -1.1, -8.2, 9.2],
    [-1.2, -2.2, -9.0, 7.8],
    [2.1, 2.3, -8.6, 8.0]
  ];
  for (const [nx, ny, nz, scale] of nebulaCoords) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: nebulaTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    sprite.position.set(nx, ny, nz);
    sprite.scale.set(scale, scale * 0.72, 1);
    nebulaGroup.add(sprite);
  }
  scene.add(nebulaGroup);

  // 6. Photorealistic 3D Earth Group (Axial Tilt 23.4°)
  const earthTiltGroup = new THREE.Group();
  earthTiltGroup.rotation.z = THREE.MathUtils.degToRad(14);
  earthTiltGroup.rotation.x = THREE.MathUtils.degToRad(10);
  scene.add(earthTiltGroup);

  const earthSpinGroup = new THREE.Group();
  // Orient initial view toward Africa, Middle East, and India
  earthSpinGroup.rotation.y = THREE.MathUtils.degToRad(-112);
  earthTiltGroup.add(earthSpinGroup);

  const EARTH_RADIUS = 1.04;
  const sphereGeo = new THREE.SphereGeometry(EARTH_RADIUS, 72, 72);

  const earthMat = new THREE.MeshPhongMaterial({
    map: createFallbackEarthTexture(),
    bumpScale: 0.018,
    specular: new THREE.Color(0x2b4c7e),
    shininess: 22
  });

  const earthMesh = new THREE.Mesh(sphereGeo, earthMat);
  earthSpinGroup.add(earthMesh);

  // Independent 3D Cloud Sphere
  const cloudGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.015, 64, 64);
  const cloudMat = new THREE.MeshPhongMaterial({
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  earthSpinGroup.add(cloudMesh);

  // Stream Real High-Res Planet Textures from jsDelivr CDN
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  texLoader.load(`${PLANET_TEX_BASE}earth_atmos_2048.jpg`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    earthMat.map = tex;
    earthMat.needsUpdate = true;
  });

  texLoader.load(`${PLANET_TEX_BASE}earth_normal_2048.jpg`, (tex) => {
    earthMat.normalMap = tex;
    earthMat.normalScale = new THREE.Vector2(0.85, 0.85);
    earthMat.needsUpdate = true;
  });

  texLoader.load(`${PLANET_TEX_BASE}earth_specular_2048.jpg`, (tex) => {
    earthMat.specularMap = tex;
    earthMat.needsUpdate = true;
  });

  texLoader.load(`${PLANET_TEX_BASE}earth_clouds_1024.png`, (tex) => {
    cloudMat.map = tex;
    cloudMat.needsUpdate = true;
  });

  // 7. Custom GLSL Fresnel Atmospheric Glow (Rayleigh Blue Limb Halo)
  const atmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.11, 64, 64);
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      sunDirection: { value: new THREE.Vector3(-3.4, 1.45, 2.6).normalize() }
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        float viewDot = dot(vNormalWorld, vViewDir);
        float rim = pow(clamp(0.68 + viewDot, 0.0, 1.0), 3.4);
        float sunSide = smoothstep(-0.35, 0.75, dot(-vNormalWorld, sunDirection));
        float intensity = rim * (0.35 + 0.85 * sunSide);
        vec3 col = mix(vec3(0.14, 0.45, 0.92), vec3(0.56, 0.86, 1.0), sunSide);
        gl_FragColor = vec4(col * intensity, intensity * 0.9);
      }
    `
  });
  const atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
  earthTiltGroup.add(atmosphereMesh);

  // Subtle Inner Surface Rim Scatter
  const innerRimGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.018, 64, 64);
  const innerRimMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 4.2);
        gl_FragColor = vec4(vec3(0.38, 0.76, 1.0) * fresnel * 0.55, fresnel * 0.55);
      }
    `
  });
  earthTiltGroup.add(new THREE.Mesh(innerRimGeo, innerRimMat));

  // 8. Subtle 3D Global Market Hub Pins & Parabolic Orbital Arcs on the Globe
  const hubVectors = MARKET_HUBS.map((h) => latLonToVec3(h.lat, h.lon, EARTH_RADIUS * 1.016));
  const pinGeo = new THREE.SphereGeometry(0.011, 12, 12);
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

  for (const vec of hubVectors) {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.copy(vec);
    earthSpinGroup.add(pin);
  }

  const arcTrails = [];
  for (let i = 0; i < MARKET_ARCS.length; i++) {
    const [aIdx, bIdx] = MARKET_ARCS[i];
    const start = hubVectors[aIdx];
    const end = hubVectors[bIdx];
    const dist = start.distanceTo(end);
    const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(EARTH_RADIUS * (1.06 + dist * 0.14));

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const points = curve.getPoints(48);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24
    });
    earthSpinGroup.add(new THREE.Line(lineGeo, lineMat));

    const pulseMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    earthSpinGroup.add(pulseMesh);

    arcTrails.push({
      curve,
      pulseMesh,
      t: (i * 0.16) % 1,
      speed: 0.16 + (i % 3) * 0.04
    });
  }

  // 9. Interactive Cursor Parallax & Drag-to-Spin Inertia
  let targetMouseX = 0;
  let targetMouseY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;
  let isDragging = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let spinVelocityY = 0.055;
  let userTiltX = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        earthSpinGroup.rotation.y += dx * 0.0055;
        spinVelocityY = dx * 0.25;
        userTiltX = Math.max(-0.45, Math.min(0.45, userTiltX + dy * 0.004));
        return;
      }
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input, .invest-modal-card, .hud-capsule')) return;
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

  // 10. 60fps Animation Loop
  let lastTime = performance.now();

  function animate(now) {
    if (!document.body.contains(canvas)) {
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;

    smoothMouseX += (targetMouseX - smoothMouseX) * 0.045;
    smoothMouseY += (targetMouseY - smoothMouseY) * 0.045;

    // Smooth auto-rotation + drag inertia damping back to steady orbit speed
    if (!isDragging) {
      earthSpinGroup.rotation.y += spinVelocityY * dt;
      spinVelocityY += (0.055 - spinVelocityY) * 0.03;
    }

    // Independent cloud drift
    cloudMesh.rotation.y += 0.018 * dt;

    // Subtle 3D axial & camera parallax response
    earthTiltGroup.rotation.x = THREE.MathUtils.degToRad(10) + userTiltX + smoothMouseY * 0.14;
    earthTiltGroup.rotation.y = smoothMouseX * 0.22;

    // Gentle deep-space starfield & nebula parallax drift
    starField.rotation.y = now * 0.000012 + smoothMouseX * 0.05;
    starField.rotation.x = smoothMouseY * 0.04;
    nebulaGroup.position.x = -smoothMouseX * 0.35;
    nebulaGroup.position.y = smoothMouseY * 0.25;

    // Update market signal pulses along 3D globe arcs
    for (const arc of arcTrails) {
      arc.t += arc.speed * dt;
      if (arc.t > 1) arc.t -= 1;
      const pos = arc.curve.getPointAt(arc.t);
      arc.pulseMesh.position.copy(pos);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

export default initSignalMap;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSignalMap);
} else {
  initSignalMap();
}
