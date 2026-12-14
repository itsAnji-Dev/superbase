/* ==========================================================================
   3D SIGNAL MAP — Full-Screen Dotted World Map + 3D Arcing City Signals
   ========================================================================== */

const CONTINENT_POLYGONS = [
  // North America (Mainland + Alaska + Florida + Baja + Central America)
  [
    [-168, 65], [-162, 71], [-141, 70], [-126, 70], [-112, 74], [-95, 74],
    [-84, 70], [-82, 65], [-92, 62], [-92, 57], [-80, 53], [-78, 62],
    [-64, 60], [-55, 52], [-60, 45], [-67, 45], [-70, 41], [-75, 38],
    [-81, 31], [-80, 25], [-82, 25], [-84, 30], [-90, 29], [-97, 26],
    [-97, 20], [-92, 18], [-87, 21], [-88, 16], [-83, 10], [-78, 8],
    [-80, 9], [-85, 11], [-92, 15], [-105, 20], [-110, 24], [-114, 31],
    [-112, 24], [-110, 23], [-115, 29], [-117, 33], [-122, 37], [-124, 42],
    [-124, 49], [-132, 54], [-141, 60], [-152, 58], [-164, 55]
  ],
  // Canadian Arctic Islands (Baffin / Victoria / Ellesmere)
  [[-85, 73], [-70, 73], [-63, 66], [-72, 63], [-80, 66]],
  [[-116, 74], [-102, 74], [-102, 69], [-116, 69]],
  [[-86, 81], [-72, 82], [-74, 76], [-86, 76]],
  // Cuba & Hispaniola
  [[-85, 22], [-75, 20], [-78, 22]],
  [[-74, 19], [-69, 18.5], [-70, 20]],
  // Greenland
  [[-54, 60], [-43, 60], [-22, 70], [-18, 81], [-42, 83], [-60, 78], [-57, 68]],
  // South America
  [
    [-78, 9], [-72, 12], [-61, 10], [-50, 1], [-35, -6], [-38, -13],
    [-41, -22], [-48, -28], [-53, -33], [-58, -38], [-63, -41], [-66, -47],
    [-68, -55], [-74, -53], [-75, -45], [-71, -33], [-70, -18], [-81, -5], [-79, 2]
  ],
  // Great Britain
  [[-5, 50], [2, 51], [1, 53], [-2, 58], [-5, 58], [-5, 53]],
  // Ireland
  [[-10, 52], [-6, 52], [-6, 55], [-10, 54]],
  // Iceland
  [[-24, 64], [-14, 64], [-14, 66.5], [-24, 66.5]],
  // Scandinavia
  [[5, 59], [10, 58], [15, 56], [19, 60], [24, 65], [29, 65], [30, 70], [20, 70], [12, 66], [5, 62]],
  // Continental Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 57],
    [12, 54], [19, 54], [24, 57], [28, 60], [40, 60], [40, 45], [29, 41],
    [26, 40], [23, 37], [20, 40], [14, 45], [16, 41], [15, 38], [12, 41],
    [9, 44], [4, 43], [0, 39], [-5, 36]
  ],
  // Africa
  [
    [-17, 15], [-13, 27], [-6, 35], [10, 37], [11, 33], [20, 32], [32, 31],
    [34, 28], [43, 12], [51, 12], [49, 4], [41, -2], [40, -11], [36, -18],
    [35, -24], [31, -30], [26, -34], [18, -34], [16, -28], [14, -22],
    [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5], [-16, 11]
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -14], [48, -13], [44, -19]],
  // Eurasia, Middle East, India & Southeast Asia
  [
    [28, 60], [30, 70], [45, 68], [60, 70], [75, 73], [105, 77], [135, 71],
    [165, 68], [178, 65], [163, 56], [156, 51], [142, 54], [135, 44], [129, 42],
    [126, 35], [129, 35], [126, 40], [121, 40], [118, 39], [122, 37], [121, 31],
    [121, 25], [114, 22], [108, 21], [109, 13], [105, 9], [102, 13], [100, 13],
    [103, 2], [101, 3], [98, 16], [94, 16], [91, 22], [88, 22], [85, 19],
    [80, 13], [77, 8], [74, 15], [72, 21], [68, 24], [62, 25], [56, 27],
    [50, 30], [48, 30], [56, 24], [59, 22], [53, 16], [44, 13], [42, 17],
    [38, 22], [35, 28], [35, 33], [36, 36], [27, 37], [27, 41], [40, 43], [40, 60]
  ],
  // Sri Lanka
  [[80, 6], [82, 6], [81, 9.5], [79.8, 9]],
  // Japan
  [[130, 31], [134, 33], [140, 35], [141, 41], [145, 44], [141, 45], [139, 41], [136, 36], [131, 34]],
  // Sumatra
  [[95, 5], [99, 2], [105, -5], [103, -6], [96, 2]],
  // Java
  [[106, -6.5], [114, -8], [114, -8.8], [106, -7.5]],
  // Borneo
  [[109, 1], [115, 5], [118, 4], [117, -3], [111, -3]],
  // Sulawesi
  [[119, -5], [122, -4], [124, 1], [120, 1], [119, -2]],
  // Philippines
  [[120, 14], [122, 18], [126, 7], [123, 6], [121, 10]],
  // New Guinea
  [[132, -1], [141, -3], [150, -10], [146, -10], [138, -8], [132, -3]],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [136, -12], [136, -15], [141, -17],
    [142, -11], [146, -19], [151, -24], [153, -28], [150, -37], [145, -38],
    [138, -35], [131, -32], [123, -34], [115, -34], [114, -27]
  ],
  // Tasmania
  [[145, -41], [148, -41], [147, -43.5], [145, -43]],
  // New Zealand
  [[167, -46], [174, -41], [178, -37], [174, -35], [172, -41], [169, -45]]
];

const CITIES = [
  { id: 'sf',  name: 'San Francisco', code: 'NASDAQ • US', lon: -122.4, lat: 37.8,  ring: false },
  { id: 'nyc', name: 'New York',      code: 'NYSE • US',   lon: -74.0,  lat: 40.7,  ring: true  },
  { id: 'mex', name: 'Mexico City',   code: 'BMV • MX',    lon: -99.1,  lat: 19.4,  ring: false },
  { id: 'sao', name: 'São Paulo',     code: 'B3 • BR',     lon: -46.6,  lat: -23.5, ring: false },
  { id: 'lon', name: 'London',        code: 'LSE • UK',    lon: -0.1,   lat: 51.5,  ring: true  },
  { id: 'fra', name: 'Frankfurt',     code: 'XETRA • DE',  lon: 8.7,    lat: 50.1,  ring: false },
  { id: 'sto', name: 'Stockholm',     code: 'OMX • SE',    lon: 18.1,   lat: 59.3,  ring: false },
  { id: 'lag', name: 'Lagos',         code: 'NGX • NG',    lon: 3.4,    lat: 6.5,   ring: false },
  { id: 'jhb', name: 'Johannesburg',  code: 'JSE • ZA',    lon: 28.0,   lat: -26.2, ring: false },
  { id: 'dxb', name: 'Dubai',         code: 'DFM • UAE',   lon: 55.3,   lat: 25.2,  ring: true  },
  { id: 'bom', name: 'Mumbai',        code: 'NSE • IN',    lon: 72.8,   lat: 19.1,  ring: true  },
  { id: 'blr', name: 'Bengaluru',     code: 'TECH • IN',   lon: 77.6,   lat: 13.0,  ring: true  },
  { id: 'sin', name: 'Singapore',     code: 'SGX • SG',    lon: 103.8,  lat: 1.3,   ring: false },
  { id: 'hkg', name: 'Hong Kong',     code: 'HKEX • HK',   lon: 114.2,  lat: 22.3,  ring: true  },
  { id: 'tyo', name: 'Tokyo',         code: 'TSE • JP',    lon: 139.7,  lat: 35.7,  ring: false },
  { id: 'syd', name: 'Sydney',        code: 'ASX • AU',    lon: 151.2,  lat: -33.9, ring: false },
  { id: 'akl', name: 'Auckland',      code: 'NZX • NZ',    lon: 174.8,  lat: -36.8, ring: false }
];

const ARC_ROUTES = [
  ['sao', 'dxb'],
  ['nyc', 'lon'],
  ['sf',  'tyo'],
  ['bom', 'dxb'],
  ['blr', 'sin'],
  ['nyc', 'bom'],
  ['lon', 'hkg'],
  ['hkg', 'tyo'],
  ['sin', 'syd'],
  ['fra', 'blr']
];

function pointInPolygon(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) &&
      (lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon, lat) {
  for (let i = 0; i < CONTINENT_POLYGONS.length; i++) {
    if (pointInPolygon(lon, lat, CONTINENT_POLYGONS[i])) return true;
  }
  return false;
}

// Upright 3D World Space:
// +X = East, +Y = North, +Z = Elevation out toward the viewer
function geoToWorld3D(lon, lat, elevation = 0) {
  const wx = (lon - 5) * 2.55;
  // Gentle Robinson-style vertical curve so high latitudes look full and natural
  const latRad = (lat * Math.PI) / 180;
  const wy = (lat - 11) * 3.12 + Math.sin(latRad) * 14;
  return { wx, wy, wz: elevation };
}

let booted = false;

export function initSignalMap() {
  const canvas = document.getElementById('signal-bg-canvas');
  if (!canvas || booted) return;
  booted = true;

  const ctx = canvas.getContext('2d');
  const tooltip = document.getElementById('signal-tooltip');
  const tipLabel = document.getElementById('sig-tip-label');
  const tipVal = document.getElementById('sig-tip-val');

  let width = 0, height = 0, dpr = 1;
  let targetMouseX = 0, targetMouseY = 0;
  let smoothMouseX = 0, smoothMouseY = 0;
  let pointerPx = -9999, pointerPy = -9999;

  // Precompute crisp uniform lattice of land dots
  const landDots = [];
  const stepLon = 2.05;
  const stepLat = 2.05;
  for (let lat = -56; lat <= 82; lat += stepLat) {
    for (let lon = -170; lon <= 178; lon += stepLon) {
      if (isLand(lon, lat)) {
        const pt = geoToWorld3D(lon, lat, 0);
        pt.phase = (lon * 0.04 + lat * 0.06);
        landDots.push(pt);
      }
    }
  }

  // City anchors on the primary 3D map surface (wz = 2)
  const cityMap = new Map();
  const cityNodes = CITIES.map((c) => {
    const w = geoToWorld3D(c.lon, c.lat, 2);
    const node = { ...c, ...w, sx: 0, sy: 0, scale: 1 };
    cityMap.set(c.id, node);
    return node;
  });

  // 3D Parabolic Signal Comets rising in +Z toward viewer
  const signals = ARC_ROUTES.map(([fromId, toId], idx) => ({
    from: cityMap.get(fromId),
    to: cityMap.get(toId),
    progress: (idx * 0.19) % 1,
    speed: 0.0020 + (idx % 4) * 0.00042,
    arcZ: 72 + (idx % 3) * 28,
    arcLiftY: 16 + (idx % 3) * 8
  }));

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
    pointerPx = e.clientX;
    pointerPy = e.clientY;
    targetMouseX = (e.clientX / Math.max(1, width) - 0.5) * 2;
    targetMouseY = (e.clientY / Math.max(1, height) - 0.5) * 2;
  }, { passive: true });

  // Right-handed 3D Perspective Projection of an upright full-screen map plane:
  // +X = Right, +Y = Up, +Z = Toward Camera
  function project3D(wx, wy, wz, yaw, pitch, fov, camDist) {
    // 1. Rotate around Y (yaw > 0 swings right side closer to viewer)
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const x1 = wx * cosY + wz * sinY;
    const z1 = -wx * sinY + wz * cosY;

    // 2. Rotate around X (pitch > 0 tilts bottom closer and top slightly deeper)
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const y2 = wy * cosP + z1 * sinP;
    const z2 = -wy * sinP + z1 * cosP;

    const depth = Math.max(240, camDist - z2);
    const scale = fov / depth;

    return {
      x: width * 0.5 + x1 * scale,
      y: height * 0.51 - y2 * scale,
      scale,
      z: z2
    };
  }

  function frame(now) {
    if (!document.body.contains(canvas)) return;
    requestAnimationFrame(frame);

    smoothMouseX += (targetMouseX - smoothMouseX) * 0.055;
    smoothMouseY += (targetMouseY - smoothMouseY) * 0.055;

    // Full-screen proportional scaling (fills ~90% width & ~80% height without squashing)
    const camDist = 920;
    const scaleX = (width * 0.90) / 890;
    const scaleY = (height * 0.80) / 440;
    const baseScale = Math.min(scaleX, scaleY);
    const fov = camDist * baseScale;

    // Subtle resting 3D perspective angle + smooth cursor-driven 3D orbit
    const yaw = smoothMouseX * 0.16;
    const pitch = 0.075 - smoothMouseY * 0.11;

    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, width, height);

    // Subtle ambient atmospheric depth glow behind the center of the globe
    const ambient = ctx.createRadialGradient(
      width * 0.5, height * 0.5, 20,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.52
    );
    ambient.addColorStop(0, 'rgba(139, 92, 246, 0.055)');
    ambient.addColorStop(0.55, 'rgba(56, 189, 248, 0.015)');
    ambient.addColorStop(1, 'rgba(8, 8, 10, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, width, height);

    // 1. Subtle 3D Perspective Latitude / Longitude Coordinate Grid (at wz = -22)
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.042)';
    ctx.lineWidth = 1;
    for (let lat = -45; lat <= 75; lat += 30) {
      ctx.beginPath();
      for (let lon = -170; lon <= 178; lon += 12) {
        const g = geoToWorld3D(lon, lat, -22);
        const p = project3D(g.wx, g.wy, g.wz, yaw, pitch, fov, camDist);
        if (lon === -170) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -55; lat <= 80; lat += 10) {
        const g = geoToWorld3D(lon, lat, -22);
        const p = project3D(g.wx, g.wy, g.wz, yaw, pitch, fov, camDist);
        if (lat === -55) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // 2. 3D Extruded Depth Shadow Dots (at wz = -14) for physical landmass thickness
    ctx.fillStyle = 'rgba(12, 13, 20, 0.85)';
    for (let i = 0; i < landDots.length; i += 2) {
      const d = landDots[i];
      const p = project3D(d.wx, d.wy, -14, yaw, pitch, fov, camDist);
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.55 * p.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Primary Crisp 3D Continent Dot Lattice (at wz = 0)
    for (let i = 0; i < landDots.length; i++) {
      const d = landDots[i];
      const p = project3D(d.wx, d.wy, 0, yaw, pitch, fov, camDist);
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) continue;

      // Depth cue: dots rotated closer to viewer brighten slightly
      const depthBoost = Math.max(-0.06, Math.min(0.10, p.z * 0.0008));
      const wave = 0.025 * Math.sin(now * 0.0014 + d.phase);
      const alpha = Math.max(0.18, Math.min(0.42, 0.28 + depthBoost + wave));
      const radius = Math.max(1.15, 1.48 * p.scale);

      ctx.fillStyle = `rgba(176, 183, 208, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 3D Parabolic Signal Arcs (Rising in +Z toward viewer + Ground Shadow on wz = 0)
    for (let i = 0; i < signals.length; i++) {
      const sig = signals[i];
      sig.progress += sig.speed;
      if (sig.progress > 1) sig.progress -= 1;

      const steps = 38;
      const arcPts = [];
      const shadowPts = [];

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const arcEnv = Math.sin(t * Math.PI);
        const wx = sig.from.wx + (sig.to.wx - sig.from.wx) * t;
        const wy = sig.from.wy + (sig.to.wy - sig.from.wy) * t + arcEnv * sig.arcLiftY;
        const wz = 2 + arcEnv * sig.arcZ;

        arcPts.push(project3D(wx, wy, wz, yaw, pitch, fov, camDist));
        shadowPts.push(project3D(wx, sig.from.wy + (sig.to.wy - sig.from.wy) * t, 0, yaw, pitch, fov, camDist));
      }

      // Ground shadow path on map surface (enhances 3D altitude perception)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        if (s === 0) ctx.moveTo(shadowPts[s].x, shadowPts[s].y);
        else ctx.lineTo(shadowPts[s].x, shadowPts[s].y);
      }
      ctx.stroke();

      // Subtle 3D flight trajectory
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        if (s === 0) ctx.moveTo(arcPts[s].x, arcPts[s].y);
        else ctx.lineTo(arcPts[s].x, arcPts[s].y);
      }
      ctx.stroke();

      // Luminous 3D comet trail segment
      const headT = sig.progress;
      const tailT = Math.max(0, headT - 0.32);
      const startIdx = Math.floor(tailT * steps);
      const endIdx = Math.min(steps, Math.ceil(headT * steps));

      if (endIdx > startIdx) {
        const tailPt = arcPts[startIdx];
        const headPt = arcPts[endIdx];
        const cometGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
        cometGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
        cometGrad.addColorStop(0.65, 'rgba(167, 139, 250, 0.68)');
        cometGrad.addColorStop(1, 'rgba(248, 250, 252, 0.98)');

        ctx.strokeStyle = cometGrad;
        ctx.lineWidth = 1.85 * headPt.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = startIdx; s <= endIdx; s++) {
          if (s === startIdx) ctx.moveTo(arcPts[s].x, arcPts[s].y);
          else ctx.lineTo(arcPts[s].x, arcPts[s].y);
        }
        ctx.stroke();

        // Crisp glowing comet tip
        const spark = ctx.createRadialGradient(headPt.x, headPt.y, 0.4, headPt.x, headPt.y, 6.5 * headPt.scale);
        spark.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        spark.addColorStop(0.5, 'rgba(196, 181, 253, 0.42)');
        spark.addColorStop(1, 'rgba(167, 139, 250, 0)');
        ctx.fillStyle = spark;
        ctx.beginPath();
        ctx.arc(headPt.x, headPt.y, 6.5 * headPt.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Crisp City Beacons, Radar Rings & Hover Detection
    let hoveredCity = null;
    let bestDist = 22;

    for (let i = 0; i < cityNodes.length; i++) {
      const c = cityNodes[i];
      const p = project3D(c.wx, c.wy, c.wz, yaw, pitch, fov, camDist);
      c.sx = p.x;
      c.sy = p.y;
      c.scale = p.scale;

      const dist = Math.hypot(pointerPx - p.x, pointerPy - p.y);
      if (dist < bestDist) {
        bestDist = dist;
        hoveredCity = c;
      }

      if (c.ring) {
        const ringPhase = (now * 0.00065 + i * 0.37) % 1;
        const ringRad = (4.5 + ringPhase * 13) * p.scale;
        ctx.strokeStyle = `rgba(167, 139, 250, ${(1 - ringPhase) * 0.38})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringRad, 0, Math.PI * 2);
        ctx.stroke();
      }

      const halo = ctx.createRadialGradient(p.x, p.y, 0.4, p.x, p.y, 7.5 * p.scale);
      halo.addColorStop(0, 'rgba(221, 214, 254, 0.90)');
      halo.addColorStop(0.45, 'rgba(167, 139, 250, 0.32)');
      halo.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7.5 * p.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ddd6fe';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.0, 2.5 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. City Hover Glass Tooltip
    if (tooltip && tipLabel && tipVal) {
      if (hoveredCity) {
        tooltip.hidden = false;
        tipLabel.textContent = hoveredCity.name;
        tipVal.textContent = hoveredCity.code;
        tooltip.style.transform = `translate3d(${Math.round(hoveredCity.sx + 14)}px, ${Math.round(hoveredCity.sy - 16)}px, 0)`;
      } else {
        tooltip.hidden = true;
      }
    }
  }

  requestAnimationFrame(frame);
}

export default initSignalMap;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSignalMap);
} else {
  initSignalMap();
}
