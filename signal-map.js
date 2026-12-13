/* ==========================================================================
   SIGNAL MAP — Miller Projection Hex-Grid World Map & Interactive Signals
   ========================================================================== */

const LAND_POLYGONS = [
  // Alaska & North America
  [[-168, 65], [-162, 71], [-141, 70], [-140, 60], [-152, 58], [-165, 60]],
  [[-140, 69], [-125, 70], [-110, 74], [-95, 74], [-82, 70], [-78, 62], [-92, 57], [-79, 53], [-64, 60], [-55, 52], [-66, 44], [-75, 36], [-81, 25], [-84, 30], [-97, 26], [-97, 19], [-88, 21], [-84, 10], [-78, 8], [-85, 13], [-93, 16], [-105, 20], [-114, 31], [-110, 23], [-117, 33], [-124, 41], [-125, 49], [-136, 58]],
  // Canadian Arctic & Greenland
  [[-118, 76], [-100, 79], [-75, 82], [-65, 76], [-85, 74]],
  [[-56, 60], [-44, 60], [-20, 70], [-18, 81], [-45, 83], [-60, 76], [-52, 68]],
  // South America
  [[-78, 10], [-68, 12], [-60, 7], [-50, 1], [-35, -6], [-38, -15], [-42, -23], [-53, -33], [-63, -41], [-68, -55], [-74, -53], [-72, -38], [-71, -18], [-81, -5], [-78, 3]],
  // Iceland, UK & Ireland
  [[-24, 64], [-14, 64], [-14, 66.5], [-24, 66.5]],
  [[-10.5, 51.5], [-6, 51.5], [-5.5, 55], [-10, 54.5]],
  [[-5.5, 50], [1.8, 51], [0.5, 54], [-2, 58.5], [-5.5, 57.5], [-4.5, 53]],
  // Scandinavia
  [[5, 59], [11, 59], [14, 56], [20, 60], [24, 65], [29, 70], [18, 69], [10, 64]],
  // Mainland Europe & Italy/Greece
  [[-9, 37], [-9, 43], [-2, 43], [-4, 48], [3, 51], [9, 54], [14, 54], [24, 55], [28, 60], [40, 66], [48, 66], [48, 45], [38, 45], [29, 41], [23, 37], [19, 42], [16, 38], [13, 41], [9, 44], [5, 43], [3, 42], [-5, 36]],
  // Africa & Madagascar
  [[-17, 15], [-13, 28], [-6, 35], [10, 37], [12, 33], [25, 32], [33, 31], [43, 12], [51, 12], [41, -2], [40, -15], [35, -24], [28, -33], [18, -34.5], [15, -26], [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5], [-16, 11]],
  [[44, -25], [47, -25], [50, -13], [47, -14]],
  // Arabian Peninsula & Turkey
  [[26, 37], [42, 37], [44, 41], [27, 41]],
  [[35, 32], [48, 30], [56, 26], [59, 22], [53, 16], [44, 13], [39, 21], [35, 29]],
  // Russia & Central Asia
  [[48, 67], [70, 72], [105, 77], [140, 73], [175, 67], [162, 56], [156, 51], [141, 53], [132, 43], [120, 50], [95, 50], [75, 52], [55, 46], [48, 46]],
  // India & Sri Lanka
  [[68, 24], [74, 33], [80, 30], [89, 26], [88, 22], [80, 13], [77.5, 8.2], [74, 15], [72, 21]],
  [[80, 6.2], [81.8, 6.5], [81.2, 9.5], [79.8, 8.8]],
  // China, Korea & Southeast Asia
  [[89, 26], [100, 28], [121, 40], [129, 42], [129, 35], [125, 36], [121, 31], [120, 24], [110, 20], [108, 16], [105, 9], [102, 13], [100, 14], [104, 1.4], [101, 3], [98, 16], [94, 16], [92, 22]],
  // Japan
  [[130, 31], [136, 34], [141, 38], [145, 44], [140, 44], [137, 37], [131, 34]],
  // Maritime Southeast Asia (Sumatra, Java, Borneo, Philippines)
  [[95, 5], [105, -5], [103, -6], [95, 2]],
  [[106, -6.2], [114, -7.8], [114, -8.5], [106, -7.2]],
  [[109, 1], [117, 6], [118, -3], [110, -3.5]],
  [[120, 18], [125, 13], [126, 6], [121, 7], [120, 14]],
  // Australia, Tasmania & New Zealand
  [[114, -22], [122, -16], [131, -12], [136, -12], [142, -11], [150, -22], [153.5, -28], [150, -37], [141, -38.5], [131, -32], [115, -34], [113, -26]],
  [[145, -41], [148, -41], [147.5, -43.5], [145.5, -43.2]],
  [[167, -46], [174, -41], [178, -37], [173, -35], [171, -43], [167, -46]]
];

// 16 Global Financial & Tech Cities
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

// Miller Cylindrical Projection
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

function isLand(lng, lat) {
  for (let i = 0; i < LAND_POLYGONS.length; i++) {
    if (pointInPoly(lng, lat, LAND_POLYGONS[i])) return true;
  }
  return false;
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
    density: 150,
    dotSize: 0.5,
    rate: 1.2,
    travel: 1600,
    arcHeight: 0.3,
    trail: 0.32,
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

  // Pre-project polygons into normalized [0,1] Miller space for fast grid sampling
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

    // Fit map aspect ratio (approx 2.05:1) cleanly inside viewport
    const mapAspect = 2.05;
    let mapW = width * 0.94;
    let mapH = mapW / mapAspect;
    if (mapH > height * 0.84) {
      mapH = height * 0.84;
      mapW = mapH * mapAspect;
    }
    const startX = (width - mapW) / 2;
    const startY = (height - mapH) / 2 + 18;

    // Hexagonal lattice with minimum 3px spacing
    const colSpacing = Math.max(4.5, mapW / cfg.density);
    const rowSpacing = colSpacing * 0.8660254; // sqrt(3)/2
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

  // Seed initial arcs immediately so map is alive on first frame
  setTimeout(() => {
    send('blr', 'sfo');
    send('bom', 'nyc');
    send('lon', 'dxb');
  }, 150);

  function frame(now) {
    if (!document.body.contains(canvas)) {
      window.removeEventListener('resize', rebuildGrid);
      return;
    }
    requestAnimationFrame(frame);

    // Autoplay rate (signals/sec)
    if (cfg.autoplay && now - lastSpawn > 1000 / cfg.rate) {
      lastSpawn = now;
      const [fromId, toId] = cfg.routes[Math.floor(Math.random() * cfg.routes.length)];
      if (Math.random() > 0.35) send(fromId, toId);
      else send(toId, fromId);
    }

    ctx.clearRect(0, 0, width, height);

    // 1. Hexagonal Land Dot Matrix (with ripple illumination)
    for (let i = 0; i < landDots.length; i++) {
      const d = landDots[i];
      let boost = 0;
      for (let r = 0; r < activeRipples.length; r++) {
        const rip = activeRipples[r];
        const age = (now - rip.startTime) / 900;
        if (age >= 0 && age <= 1) {
          const ringRadius = age * 58 * cfg.rippleSize;
          const diff = Math.abs(Math.hypot(d.x - rip.x, d.y - rip.y) - ringRadius);
          if (diff < 10) {
            boost = Math.max(boost, (1 - diff / 10) * (1 - age));
          }
        }
      }

      if (boost > 0.02) {
        ctx.fillStyle = `rgba(196, 181, 253, ${0.22 + boost * 0.78})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (1 + boost * 0.75), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Prune expired ripples
    activeRipples = activeRipples.filter(r => now - r.startTime < 900);

    // 2. Fading Route Traces (after signal lands)
    if (cfg.trace) {
      fadingTraces = fadingTraces.filter(tr => {
        const alpha = (1 - (now - tr.startTime) / 1400) * 0.22;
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

    // 3. Traveling Arc Signals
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
      grad.addColorStop(0.65, 'rgba(196, 181, 253, 0.78)');
      grad.addColorStop(1, '#ffffff');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const st = tailT + ((t - tailT) * s) / steps;
        const p = quadPoint(sig.from, sig.ctrl, sig.to, st);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Bright head node
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();

      return true;
    });

    // 4. City Point Markers
    if (cfg.markers) {
      Object.values(pointMap).forEach(pt => {
        const isHov = hoveredPoint && hoveredPoint.id === pt.id;
        ctx.fillStyle = isHov ? '#ffffff' : cfg.accentColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHov ? 4 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  requestAnimationFrame(frame);
  return { send, burst };
}
