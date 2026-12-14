/* ==========================================================================
   3D SIGNAL MAP — Dotted World Map + 3D Arcing City Signals (Vanilla JS)
   ========================================================================== */

const CONTINENT_POLYGONS = [
  // North America (Mainland)
  [
    [-168, 65], [-162, 71], [-141, 70], [-125, 70], [-110, 74], [-95, 74],
    [-82, 70], [-78, 62], [-64, 60], [-55, 52], [-60, 45], [-67, 45],
    [-70, 41], [-75, 38], [-81, 31], [-80, 25], [-82, 25], [-84, 30],
    [-90, 29], [-97, 26], [-97, 20], [-92, 18], [-87, 21], [-88, 16],
    [-83, 10], [-78, 8], [-80, 9], [-85, 11], [-92, 15], [-105, 20],
    [-110, 24], [-114, 31], [-117, 33], [-122, 37], [-124, 42], [-124, 49],
    [-132, 54], [-141, 60], [-152, 58], [-164, 55]
  ],
  // Baffin / Canadian Arctic
  [[-85, 73], [-72, 73], [-64, 66], [-72, 63], [-80, 66]],
  // Cuba / Caribbean
  [[-85, 22], [-75, 20], [-78, 22]],
  // Greenland
  [[-56, 60], [-44, 60], [-22, 70], [-18, 81], [-42, 83], [-60, 78], [-58, 68]],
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
  // Eurasia & Middle East & India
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

// Convert (lon, lat) into 3D world coordinates on a horizontal plane:
// +X = East, +Y = Altitude above map, -Z = North, +Z = South
function geoToWorld(lon, lat, altitude = 0) {
  const wx = lon * 2.35;
  const wz = -(lat - 14) * 2.65;
  return { wx, wy: altitude, wz };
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

  // Precompute 3D land dots once (~5,200 crisp dots)
  const landDots = [];
  const stepLon = 2.15;
  const stepLat = 2.15;
  for (let lat = -56; lat <= 82; lat += stepLat) {
    const rowOffset = (Math.round((lat + 60) / stepLat) % 2) * (stepLon * 0.25);
    for (let lon = -170 + rowOffset; lon <= 178; lon += stepLon) {
      if (isLand(lon, lat)) {
        const pt = geoToWorld(lon, lat, 0);
        pt.twinkle = Math.random() * Math.PI * 2;
        landDots.push(pt);
      }
    }
  }

  // City lookup + 3D anchors
  const cityMap = new Map();
  const cityNodes = CITIES.map((c) => {
    const w = geoToWorld(c.lon, c.lat, 1.5);
    const node = { ...c, ...w, sx: 0, sy: 0, scale: 1 };
    cityMap.set(c.id, node);
    return node;
  });

  // Animated 3D signal comets
  const signals = ARC_ROUTES.map(([fromId, toId], idx) => ({
    from: cityMap.get(fromId),
    to: cityMap.get(toId),
    progress: (idx * 0.17) % 1,
    speed: 0.0022 + (idx % 4) * 0.00045,
    arcHeight: 42 + (idx % 3) * 18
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

  // 3D Perspective Projection of the tilted World Map plane
  function projectMap3D(wx, wy, wz, yaw, tiltPitch) {
    // Yaw around Y
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const rx = wx * cosY - wz * sinY;
    const rz = wx * sinY + wz * cosY;

    // 3D Tilt around X so northern latitudes recede and southern latitudes come forward
    const cosP = Math.cos(tiltPitch), sinP = Math.sin(tiltPitch);
    const ry = wy * cosP - rz * sinP;
    const fz = wy * sinP + rz * cosP;

    const camDist = 760;
    const fov = Math.min(width * 0.92, 980);
    const depth = Math.max(180, camDist + fz);
    const scale = fov / depth;

    return {
      x: width * 0.5 + rx * scale,
      y: height * 0.52 - ry * scale,
      scale,
      depth
    };
  }

  function frame(now) {
    if (!document.body.contains(canvas)) return;
    requestAnimationFrame(frame);

    smoothMouseX += (targetMouseX - smoothMouseX) * 0.05;
    smoothMouseY += (targetMouseY - smoothMouseY) * 0.05;

    // Subtle 3D tilt angle + interactive cursor orbit
    const yaw = smoothMouseX * 0.14;
    const tiltPitch = 0.30 - smoothMouseY * 0.09;

    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, width, height);

    // Subtle deep violet ambient nebula behind map center
    const bgGlow = ctx.createRadialGradient(
      width * 0.5, height * 0.5, 20,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.55
    );
    bgGlow.addColorStop(0, 'rgba(139, 92, 246, 0.055)');
    bgGlow.addColorStop(0.6, 'rgba(56, 189, 248, 0.015)');
    bgGlow.addColorStop(1, 'rgba(8, 8, 10, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, width, height);

    // 1. Render 3D Dotted Continents
    for (let i = 0; i < landDots.length; i++) {
      const d = landDots[i];
      const p = projectMap3D(d.wx, 0, d.wz, yaw, tiltPitch);
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) continue;

      const depthAlpha = Math.max(0.14, Math.min(0.40, 0.27 + (1 - p.depth / 920) * 0.22));
      const pulse = 0.92 + 0.08 * Math.sin(now * 0.0015 + d.twinkle);
      const radius = Math.max(1.05, 1.55 * p.scale);

      ctx.fillStyle = `rgba(195, 202, 224, ${depthAlpha * pulse})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Render 3D Parabolic Arcs & Glowing Signal Comets
    for (let i = 0; i < signals.length; i++) {
      const sig = signals[i];
      sig.progress += sig.speed;
      if (sig.progress > 1) sig.progress -= 1;

      const steps = 36;
      const arcPts = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const wx = sig.from.wx + (sig.to.wx - sig.from.wx) * t;
        const wz = sig.from.wz + (sig.to.wz - sig.from.wz) * t;
        const wy = Math.sin(t * Math.PI) * sig.arcHeight;
        arcPts.push(projectMap3D(wx, wy, wz, yaw, tiltPitch));
      }

      // Faint base 3D flight path
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        if (s === 0) ctx.moveTo(arcPts[s].x, arcPts[s].y);
        else ctx.lineTo(arcPts[s].x, arcPts[s].y);
      }
      ctx.stroke();

      // Active glowing comet trail segment
      const headT = sig.progress;
      const tailT = Math.max(0, headT - 0.34);
      const startIdx = Math.floor(tailT * steps);
      const endIdx = Math.min(steps, Math.ceil(headT * steps));

      if (endIdx > startIdx) {
        const tailPt = arcPts[startIdx];
        const headPt = arcPts[endIdx];
        const cometGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
        cometGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
        cometGrad.addColorStop(0.65, 'rgba(167, 139, 250, 0.65)');
        cometGrad.addColorStop(1, 'rgba(245, 243, 255, 0.98)');

        ctx.strokeStyle = cometGrad;
        ctx.lineWidth = 1.9 * headPt.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = startIdx; s <= endIdx; s++) {
          if (s === startIdx) ctx.moveTo(arcPts[s].x, arcPts[s].y);
          else ctx.lineTo(arcPts[s].x, arcPts[s].y);
        }
        ctx.stroke();

        // Bright comet head spark
        const sparkGlow = ctx.createRadialGradient(headPt.x, headPt.y, 0.5, headPt.x, headPt.y, 8 * headPt.scale);
        sparkGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        sparkGlow.addColorStop(0.5, 'rgba(196, 181, 253, 0.45)');
        sparkGlow.addColorStop(1, 'rgba(167, 139, 250, 0)');
        ctx.fillStyle = sparkGlow;
        ctx.beginPath();
        ctx.arc(headPt.x, headPt.y, 8 * headPt.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Render City Nodes & Pulsing Radar Rings + Hover Hit-Test
    let hoveredCity = null;
    let bestDist = 22;

    for (let i = 0; i < cityNodes.length; i++) {
      const c = cityNodes[i];
      const p = projectMap3D(c.wx, c.wy, c.wz, yaw, tiltPitch);
      c.sx = p.x;
      c.sy = p.y;
      c.scale = p.scale;

      const dist = Math.hypot(pointerPx - p.x, pointerPy - p.y);
      if (dist < bestDist) {
        bestDist = dist;
        hoveredCity = c;
      }

      // Concentric radar pulse on major hubs
      if (c.ring) {
        const ringPhase = (now * 0.0007 + i * 0.35) % 1;
        const ringRad = (5 + ringPhase * 15) * p.scale;
        ctx.strokeStyle = `rgba(167, 139, 250, ${(1 - ringPhase) * 0.42})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringRad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft lavender node halo
      const halo = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 9 * p.scale);
      halo.addColorStop(0, 'rgba(221, 214, 254, 0.95)');
      halo.addColorStop(0.45, 'rgba(167, 139, 250, 0.38)');
      halo.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9 * p.scale, 0, Math.PI * 2);
      ctx.fill();

      // Core city beacon dot
      ctx.fillStyle = '#ddd6fe';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.1, 2.7 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Update Floating Glass Tooltip on City Hover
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
