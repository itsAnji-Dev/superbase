/* ==========================================================================
   SIGNAL MAP — Authentic Miller-Projection Hex-Grid World Map & Arc Signals
   ========================================================================== */

const LAND_POLYGONS = [
  // Alaska & Mainland North America (with Hudson Bay & Central America)
  [
    [-168, 65], [-162, 71], [-141, 70], [-126, 70], [-112, 73], [-95, 73],
    [-84, 69], [-79, 63], [-92, 62], [-93, 56], [-80, 52], [-78, 62],
    [-64, 60], [-55, 52], [-66, 44], [-75, 36], [-81, 25], [-84, 30],
    [-96, 27], [-97, 20], [-91, 18], [-87, 21], [-87, 16], [-83, 14],
    [-84, 9], [-78, 8], [-81, 9], [-86, 13], [-94, 16], [-105, 20],
    [-114, 31], [-110, 23], [-113, 24], [-117, 33], [-124, 41], [-125, 49],
    [-136, 58], [-142, 60], [-152, 58], [-164, 60]
  ],
  // Canadian Arctic Archipelago (Banks, Victoria, Baffin, Ellesmere)
  [[-125, 72], [-117, 74], [-118, 71], [-125, 71]],
  [[-116, 70], [-102, 70], [-103, 73], [-115, 73]],
  [[-86, 72], [-68, 72], [-62, 65], [-72, 62], [-78, 66], [-85, 70]],
  [[-88, 77], [-66, 82], [-62, 78], [-82, 76]],
  // Greenland & Iceland
  [[-55, 60], [-43, 60], [-21, 69], [-18, 81], [-46, 83], [-61, 76], [-52, 68]],
  [[-24, 64], [-14, 64], [-14, 66.5], [-24, 66.5]],
  // Cuba & Hispaniola
  [[-84.5, 22], [-75, 20], [-75.5, 21.5], [-84, 23]],
  [[-74, 18.5], [-68.5, 18.5], [-69, 20], [-74, 19.8]],
  // South America
  [
    [-78, 9], [-71, 12], [-61, 10], [-50, 1], [-35, -6], [-38, -15],
    [-41, -23], [-53, -33], [-63, -41], [-68, -55], [-74, -53],
    [-72, -38], [-71, -18], [-81, -5], [-78, 3]
  ],
  // Ireland, Great Britain, Svalbard & Novaya Zemlya
  [[-10.2, 51.6], [-6.1, 51.6], [-5.8, 55.1], [-9.8, 54.6]],
  [[-5.4, 50.1], [1.6, 51.1], [0.4, 54.2], [-2.1, 58.5], [-5.4, 57.6], [-4.3, 53.1]],
  [[11, 77], [22, 77], [21, 80], [11, 80]],
  [[52, 71], [57, 71], [66, 76], [61, 77], [52, 73]],
  // Continuous Mainland Eurasia (Europe, Scandinavia, Russia, Central Asia, China, India, Arabia)
  [
    [-9.2, 37], [-9.2, 43.2], [-1.8, 43.4], [-4.5, 48.2], [2.5, 51],
    [8.5, 54.5], [10.5, 57.5], [12, 54.5], [19, 54.5], [24, 59.5],
    [28, 60.5], [24, 65], [20, 63], [18, 59], [13.5, 56], [10.5, 59],
    [5, 59], [5, 62], [11, 65], [18, 69.5], [29, 70.5], [32, 69],
    [40, 67], [44, 67], [58, 69], [70, 72.5], [85, 73.5], [105, 77.2],
    [125, 73.5], [142, 72.5], [162, 69.5], [178, 66.5], [170, 60],
    [162, 55.5], [156, 51.5], [158, 58], [150, 59.5], [140, 54],
    [135, 44], [130, 42.5], [129.5, 35.2], [126.2, 34.8], [125.5, 39.5],
    [121.5, 39], [118, 38.5], [122, 37], [121.8, 31], [120, 23.5],
    [114, 22.2], [109, 21.5], [108.5, 16], [109.2, 12], [105, 9],
    [102, 13.2], [100.5, 13.5], [103.8, 1.4], [101.2, 2.8], [98.5, 8],
    [98, 16], [94.2, 16.2], [91.8, 22.5], [88.5, 21.8], [85, 19.5],
    [80.5, 13], [77.5, 8.2], [74.2, 15], [72.5, 21.5], [68.5, 23.5],
    [66.5, 25.2], [57, 25.5], [56, 26.5], [50, 29.5], [48, 30],
    [55, 24.5], [59.5, 22.2], [53, 16], [44, 13], [43, 13], [39, 21.5],
    [34.5, 28.5], [32.5, 31.2], [35.5, 33], [36, 36.8], [26.5, 36.8],
    [26.5, 40.5], [29, 41.2], [41, 41.5], [39, 45], [33, 46], [29.5, 45],
    [28.5, 41.5], [23.5, 37.5], [19.5, 41.5], [16.5, 38.2], [13, 41.5],
    [9.5, 44.2], [5, 43.3], [3, 42.3], [-5.3, 36.1]
  ],
  // Africa & Madagascar
  [
    [-17, 15], [-13, 28], [-6, 35.5], [10, 37], [11.5, 33], [25, 31.8],
    [33, 31.2], [43, 12], [51, 11.8], [41, -2], [40, -15], [35, -24],
    [28, -33.2], [18.5, -34.6], [15, -26], [12, -16], [12, -6], [9, 4],
    [2, 6], [-8, 4.8], [-16, 11]
  ],
  [[44, -25.2], [47.2, -25], [50, -13], [46.8, -13.8]],
  // Sri Lanka, Taiwan & Japan
  [[79.8, 6.2], [81.8, 6.5], [81.2, 9.5], [79.8, 8.8]],
  [[120.2, 22.1], [121.9, 22.2], [121.8, 25.1], [120.3, 24.8]],
  [[130.2, 31.2], [136, 34], [141, 38], [145, 44.2], [140.5, 44.5], [137, 37.5], [131, 34.2]],
  // Maritime Southeast Asia (Sumatra, Java, Borneo, Sulawesi, Philippines, New Guinea)
  [[95.3, 5.2], [105.5, -5.6], [103.5, -6.1], [95.2, 2.5]],
  [[106.2, -6.3], [114.2, -7.8], [114.1, -8.6], [106.1, -7.3]],
  [[109.2, 1.2], [117.5, 6.5], [118.2, -3.2], [110.2, -3.5]],
  [[119.2, -5.2], [122.5, -4.5], [124.8, 1.2], [120, 0.8]],
  [[120.2, 18.2], [125.8, 12.5], [126.2, 6.2], [121.5, 6.8], [120.1, 14.5]],
  [[131, -1.5], [141, -3], [149.5, -9.8], [147, -10.5], [136, -5.5], [131, -3]],
  // Australia, Tasmania & New Zealand
  [
    [114, -22], [122, -15.5], [131, -11.8], [136.5, -12.2], [136.5, -15.5],
    [141, -16.5], [142.5, -11], [150, -22], [153.5, -28], [150, -37.2],
    [141, -38.5], [131, -32], [115, -34.2], [113.2, -26]
  ],
  [[145, -41], [148.2, -41], [147.5, -43.5], [145.5, -43.2]],
  [[172.8, -34.5], [178, -37.8], [175.2, -41.4], [173.8, -40.8]],
  [[167, -46.2], [174, -41.4], [171, -43.8], [167, -45.5]]
];

// 16 Global Financial & Tech Hubs
export const DEFAULT_POINTS = [
  { id: 'sfo', label: 'San Francisco', lat: 37.77,  lng: -122.42, value: '42 ms' },
  { id: 'nyc', label: 'New York',      lat: 40.71,  lng: -74.01,  value: '36 ms' },
  { id: 'tor', label: 'Toronto',       lat: 43.65,  lng: -79.38,  value: '39 ms' },
  { id: 'mex', label: 'Mexico City',   lat: 19.43,  lng: -99.13,  value: '54 ms' },
  { id: 'gru', label: 'São Paulo',     lat: -23.55, lng: -46.63,  value: '68 ms' },
  { id: 'lon', label: 'London',        lat: 51.51,  lng: -0.13,   value: '28 ms' },
  { id: 'fra', label: 'Frankfurt',     lat: 50.11,  lng: 8.68,    value: '26 ms' },
  { id: 'sto', label: 'Stockholm',     lat: 59.33,  lng: 18.07,   value: '33 ms' },
  { id: 'los', label: 'Lagos',         lat: 6.52,   lng: 3.38,    value: '24 ms' },
  { id: 'jnb', label: 'Johannesburg',  lat: -26.20, lng: 28.05,   value: '47 ms' },
  { id: 'dxb', label: 'Dubai',         lat: 25.20,  lng: 55.27,   value: '18 ms' },
  { id: 'bom', label: 'Mumbai',        lat: 19.08,  lng: 72.88,   value: '14 ms' },
  { id: 'blr', label: 'Bengaluru',     lat: 12.97,  lng: 77.59,   value: '11 ms' },
  { id: 'sin', label: 'Singapore',     lat: 1.35,   lng: 103.82,  value: '19 ms' },
  { id: 'tyo', label: 'Tokyo',         lat: 35.68,  lng: 139.65,  value: '31 ms' },
  { id: 'syd', label: 'Sydney',        lat: -33.87, lng: 151.21,  value: '49 ms' }
];

const DEFAULT_ROUTES = [
  ['blr', 'sfo'], ['bom', 'nyc'], ['nyc', 'lon'], ['lon', 'fra'],
  ['fra', 'dxb'], ['dxb', 'bom'], ['blr', 'sin'], ['sin', 'tyo'],
  ['sin', 'syd'], ['lon', 'los'], ['los', 'jnb'], ['nyc', 'gru'],
  ['sfo', 'tyo'], ['lon', 'sto'], ['nyc', 'tor'], ['nyc', 'mex']
];

const MILLER_MAX_Y = 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (82 * Math.PI / 180)));
const MILLER_MIN_Y = 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (-56 * Math.PI / 180)));

function projectMiller(lng, lat) {
  const u = (lng + 180) / 360;
  const clampedLat = Math.max(-56, Math.min(82, lat));
  const rad = (clampedLat * Math.PI) / 180;
  const my = 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad));
  const v = (MILLER_MAX_Y - my) / (MILLER_MAX_Y - MILLER_MIN_Y);
  return { u, v };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function quadPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
  };
}

export function mountSignalMap(containerId, userOpts = {}) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  const cfg = {
    points: DEFAULT_POINTS,
    routes: DEFAULT_ROUTES,
    density: 155,
    dotSize: 0.44,
    rate: 1.25,
    travel: 1600,
    arcHeight: 0.28,
    trail: 0.34,
    trace: true,
    ripple: true,
    rippleSize: 1,
    markers: true,
    autoplay: true,
    interactive: true,
    accentColor: '#a78bfa',
    ...userOpts
  };

  container.innerHTML = `
    <canvas id="signal-bg-canvas"></canvas>
    <div class="signal-tooltip" id="signal-tooltip" hidden>
      <strong id="sig-city">Bengaluru</strong>
      <span id="sig-val">11 ms</span>
    </div>`;

  const canvas = document.getElementById('signal-bg-canvas');
  const tooltip = document.getElementById('signal-tooltip');
  const cityEl = document.getElementById('sig-city');
  const valEl = document.getElementById('sig-val');
  const ctx = canvas.getContext('2d');

  let width = 0, height = 0, dpr = 1;
  let landDots = [];
  let pointMap = {};
  let activeSignals = [];
  let fadingTraces = [];
  let activeRipples = [];
  let hoveredPoint = null;
  let lastSpawn = 0;

  const projectedPolys = LAND_POLYGONS.map(poly =>
    poly.map(([lng, lat]) => {
      const p = projectMiller(lng, lat);
      return [p.u, p.v];
    })
  );

  function isProjectedLand(u, v) {
    for (let i = 0; i < projectedPolys.length; i++) {
      if (pointInPoly(u, v, projectedPolys[i])) return true;
    }
    return false;
  }

  function rebuildGrid() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mapAspect = 2.08;
    let mapW = width * 0.94;
    let mapH = mapW / mapAspect;
    if (mapH > height * 0.84) {
      mapH = height * 0.84;
      mapW = mapH * mapAspect;
    }
    const startX = (width - mapW) / 2;
    const startY = (height - mapH) / 2 + 16;

    const colSpacing = Math.max(4.5, mapW / cfg.density);
    const rowSpacing = colSpacing * 0.8660254;
    const cols = Math.floor(mapW / colSpacing);
    const rows = Math.floor(mapH / rowSpacing);

    landDots = [];
    for (let r = 0; r <= rows; r++) {
      const rowOffset = (r % 2 === 1) ? colSpacing * 0.5 : 0;
      const y = startY + r * rowSpacing;
      const v = (y - startY) / mapH;
      for (let c = 0; c <= cols; c++) {
        const x = startX + c * colSpacing + rowOffset;
        const u = (x - startX) / mapW;
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && isProjectedLand(u, v)) {
          landDots.push({ x, y, r: colSpacing * 0.5 * cfg.dotSize });
        }
      }
    }

    pointMap = {};
    cfg.points.forEach(pt => {
      const { u, v } = projectMiller(pt.lng, pt.lat);
      pointMap[pt.id] = {
        ...pt,
        x: startX + u * mapW,
        y: startY + v * mapH
      };
    });
  }

  rebuildGrid();
  window.addEventListener('resize', rebuildGrid);

  function send(fromId, toId) {
    const a = pointMap[fromId];
    const b = pointMap[toId];
    if (!a || !b || a.id === b.id) return;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const duration = cfg.travel * (0.75 + dist / Math.max(400, width * 0.6));
    const ctrl = {
      x: (a.x + b.x) / 2,
      y: Math.min(a.y, b.y) - dist * cfg.arcHeight
    };
    activeSignals.push({
      from: a,
      to: b,
      ctrl,
      startTime: performance.now(),
      duration
    });
  }

  function burst(fromId) {
    const others = cfg.points.filter(p => p.id !== fromId);
    const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 4);
    shuffled.forEach((target, idx) => {
      setTimeout(() => send(fromId, target.id), idx * 110);
    });
  }

  if (cfg.interactive) {
    window.addEventListener('pointermove', (e) => {
      if (e.target.closest('.card, form, button, a, input, select, #nav')) {
        hoveredPoint = null;
        tooltip.hidden = true;
        return;
      }
      let found = null;
      for (const pt of Object.values(pointMap)) {
        if (Math.hypot(e.clientX - pt.x, e.clientY - pt.y) < 20) {
          found = pt;
          break;
        }
      }
      hoveredPoint = found;
      if (found) {
        cityEl.textContent = found.label;
        valEl.textContent = found.value || '';
        valEl.hidden = !found.value;
        tooltip.hidden = false;
        const flipX = found.x > width - 160 ? found.x - tooltip.offsetWidth - 12 : found.x + 12;
        tooltip.style.transform = `translate(${flipX}px, ${found.y - 16}px)`;
      } else {
        tooltip.hidden = true;
      }
    }, { passive: true });

    window.addEventListener('click', (e) => {
      if (e.target.closest('.card, form, button, a, input, select, #nav')) return;
      for (const pt of Object.values(pointMap)) {
        if (Math.hypot(e.clientX - pt.x, e.clientY - pt.y) < 24) {
          burst(pt.id);
          break;
        }
      }
    });
  }

  setTimeout(() => {
    send('blr', 'sfo');
    send('lon', 'blr');
    send('nyc', 'lon');
  }, 120);

  function frame(now) {
    if (!document.body.contains(canvas)) {
      window.removeEventListener('resize', rebuildGrid);
      return;
    }
    requestAnimationFrame(frame);

    if (cfg.autoplay && now - lastSpawn > 1000 / cfg.rate) {
      lastSpawn = now;
      const [fromId, toId] = cfg.routes[Math.floor(Math.random() * cfg.routes.length)];
      if (Math.random() > 0.35) send(fromId, toId);
      else send(toId, fromId);
    }

    ctx.clearRect(0, 0, width, height);

    // 1. Uniform Hexagonal Land Dot Matrix
    for (let i = 0; i < landDots.length; i++) {
      const d = landDots[i];
      let boost = 0;
      for (let r = 0; r < activeRipples.length; r++) {
        const rip = activeRipples[r];
        const age = (now - rip.startTime) / 950;
        if (age >= 0 && age <= 1) {
          const ringRadius = age * 46 * cfg.rippleSize;
          const diff = Math.abs(Math.hypot(d.x - rip.x, d.y - rip.y) - ringRadius);
          if (diff < 8) {
            boost = Math.max(boost, (1 - diff / 8) * (1 - age));
          }
        }
      }

      if (boost > 0.02) {
        ctx.fillStyle = `rgba(167, 139, 250, ${0.22 + boost * 0.72})`;
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.21)';
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Target Ring Around Active City Ripples
    activeRipples = activeRipples.filter(rip => {
      const age = (now - rip.startTime) / 950;
      if (age >= 1) return false;
      ctx.strokeStyle = `rgba(167, 139, 250, ${0.65 * (1 - age)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, 6 + age * 8, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });

    // 3. Fading Route Traces
    if (cfg.trace) {
      fadingTraces = fadingTraces.filter(tr => {
        const alpha = (1 - (now - tr.startTime) / 1800) * 0.26;
        if (alpha <= 0) return false;
        ctx.strokeStyle = `rgba(167, 139, 250, ${alpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(tr.from.x, tr.from.y);
        ctx.quadraticCurveTo(tr.ctrl.x, tr.ctrl.y, tr.to.x, tr.to.y);
        ctx.stroke();
        return true;
      });
    }

    // 4. Traveling Arc Signals
    activeSignals = activeSignals.filter(sig => {
      const t = (now - sig.startTime) / sig.duration;
      if (t >= 1) {
        if (cfg.trace) fadingTraces.push({ from: sig.from, to: sig.to, ctrl: sig.ctrl, startTime: now });
        if (cfg.ripple) activeRipples.push({ x: sig.to.x, y: sig.to.y, startTime: now });
        return false;
      }

      const tailT = Math.max(0, t - cfg.trail);
      const steps = 16;
      const tailPt = quadPoint(sig.from, sig.ctrl, sig.to, tailT);
      const headPt = quadPoint(sig.from, sig.ctrl, sig.to, t);

      const grad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
      grad.addColorStop(0, 'rgba(167, 139, 250, 0)');
      grad.addColorStop(0.6, 'rgba(196, 181, 253, 0.85)');
      grad.addColorStop(1, '#ffffff');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const st = tailT + ((t - tailT) * s) / steps;
        const p = quadPoint(sig.from, sig.ctrl, sig.to, st);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2, 0, Math.PI * 2);
      ctx.fill();

      return true;
    });

    // 5. City Point Markers
    if (cfg.markers) {
      Object.values(pointMap).forEach(pt => {
        const isHov = hoveredPoint && hoveredPoint.id === pt.id;
        ctx.fillStyle = isHov ? '#ffffff' : cfg.accentColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHov ? 3.8 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  requestAnimationFrame(frame);
  return { send, burst };
}
