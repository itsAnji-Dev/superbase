/* ==========================================================================
   SIGNAL MAP — Interactive Dotted World Map & Market Arc Telemetry
   ========================================================================== */

const CONTINENTS = [
  // Alaska & North America
  [[0.06, 0.22], [0.13, 0.18], [0.15, 0.25], [0.08, 0.27]],
  [[0.13, 0.20], [0.22, 0.17], [0.31, 0.19], [0.34, 0.26], [0.30, 0.34], [0.28, 0.41], [0.25, 0.44], [0.23, 0.49], [0.20, 0.45], [0.17, 0.37], [0.15, 0.28]],
  // Greenland
  [[0.34, 0.11], [0.42, 0.10], [0.43, 0.18], [0.37, 0.21]],
  // South America
  [[0.27, 0.51], [0.32, 0.51], [0.36, 0.58], [0.35, 0.67], [0.31, 0.77], [0.29, 0.85], [0.27, 0.83], [0.26, 0.68], [0.25, 0.57]],
  // UK & Ireland
  [[0.45, 0.26], [0.48, 0.26], [0.48, 0.31], [0.45, 0.31]],
  // Scandinavia
  [[0.49, 0.16], [0.55, 0.15], [0.56, 0.23], [0.50, 0.24]],
  // Mainland Europe
  [[0.46, 0.32], [0.54, 0.25], [0.60, 0.26], [0.59, 0.35], [0.53, 0.37], [0.46, 0.37]],
  // Africa & Madagascar
  [[0.45, 0.39], [0.53, 0.39], [0.58, 0.43], [0.61, 0.50], [0.58, 0.61], [0.55, 0.73], [0.51, 0.74], [0.49, 0.61], [0.44, 0.52], [0.43, 0.45]],
  [[0.60, 0.65], [0.62, 0.65], [0.61, 0.72], [0.59, 0.72]],
  // Middle East
  [[0.57, 0.38], [0.63, 0.38], [0.65, 0.46], [0.59, 0.47]],
  // Eurasia / Siberia
  [[0.59, 0.17], [0.76, 0.16], [0.91, 0.20], [0.89, 0.29], [0.78, 0.34], [0.64, 0.36], [0.59, 0.28]],
  // India Peninsula
  [[0.66, 0.37], [0.73, 0.37], [0.71, 0.49], [0.69, 0.52], [0.67, 0.46]],
  // East Asia & China
  [[0.72, 0.31], [0.84, 0.30], [0.85, 0.41], [0.78, 0.45], [0.73, 0.41]],
  // Southeast Asia & Maritime Islands
  [[0.75, 0.43], [0.80, 0.44], [0.79, 0.53], [0.76, 0.53]],
  [[0.76, 0.55], [0.84, 0.55], [0.85, 0.60], [0.76, 0.60]],
  // Japan
  [[0.86, 0.32], [0.89, 0.32], [0.88, 0.39], [0.85, 0.39]],
  // Australia & New Zealand
  [[0.80, 0.64], [0.90, 0.64], [0.91, 0.75], [0.82, 0.76], [0.79, 0.70]],
  [[0.93, 0.77], [0.95, 0.77], [0.94, 0.83], [0.92, 0.83]]
];

const HUB_CITIES = [
  { id: 'blr', name: 'Bengaluru',      ms: '12 ms', tag: 'Quant & Tech', u: 0.692, v: 0.485 },
  { id: 'bom', name: 'Mumbai',         ms: '14 ms', tag: 'NSE / BSE',    u: 0.682, v: 0.445 },
  { id: 'nyc', name: 'New York',       ms: '38 ms', tag: 'NASDAQ',       u: 0.285, v: 0.325 },
  { id: 'sfo', name: 'Silicon Valley', ms: '44 ms', tag: 'US AI Hubs',   u: 0.175, v: 0.335 },
  { id: 'dxb', name: 'Dubai',          ms: '19 ms', tag: 'Gold & FX',    u: 0.622, v: 0.425 },
  { id: 'lon', name: 'London',         ms: '29 ms', tag: 'LSE',          u: 0.468, v: 0.285 },
  { id: 'sin', name: 'Singapore',      ms: '18 ms', tag: 'SGX',          u: 0.778, v: 0.545 },
  { id: 'tyo', name: 'Tokyo',          ms: '31 ms', tag: 'TSE',          u: 0.870, v: 0.355 }
];

const ROUTES = [
  { from: 'blr', to: 'sfo', speed: 0.22, offset: 0.0 },
  { from: 'bom', to: 'nyc', speed: 0.20, offset: 0.35 },
  { from: 'nyc', to: 'lon', speed: 0.26, offset: 0.15 },
  { from: 'lon', to: 'dxb', speed: 0.25, offset: 0.55 },
  { from: 'dxb', to: 'bom', speed: 0.30, offset: 0.72 },
  { from: 'blr', to: 'sin', speed: 0.28, offset: 0.42 },
  { from: 'sin', to: 'tyo', speed: 0.24, offset: 0.82 }
];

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

function isLand(u, v) {
  for (let i = 0; i < CONTINENTS.length; i++) {
    if (pointInPoly(u, v, CONTINENTS[i])) return true;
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

export function mountSignalMap(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="signal-map-card">
      <div class="signal-map-head">
        <div>
          <span class="signal-live-dot"></span>
          <span class="signal-map-title">GLOBAL MARKET SIGNAL ROUTING</span>
        </div>
        <span class="mute" style="font-size:12px">INR ↔ USD • NSE • NASDAQ • AI HUBS</span>
      </div>
      <div class="signal-map-viewport" id="signal-viewport">
        <canvas id="signal-canvas"></canvas>
        <div class="signal-tooltip" id="signal-tooltip">
          <strong id="sig-city">Bengaluru</strong>
          <span id="sig-ms">12 ms</span>
        </div>
      </div>
    </div>`;

  const viewport = document.getElementById('signal-viewport');
  const canvas = document.getElementById('signal-canvas');
  const tooltip = document.getElementById('signal-tooltip');
  const cityLabel = document.getElementById('sig-city');
  const msLabel = document.getElementById('sig-ms');
  const ctx = canvas.getContext('2d');

  let width = 0, height = 0, dpr = 1;
  let landDots = [];
  let cityCoords = {};
  let hoveredCity = null;
  let autoIndex = 0;
  let lastCycleTime = 0;

  function buildGrid() {
    const rect = viewport.getBoundingClientRect();
    width = Math.max(300, rect.width);
    height = Math.max(220, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    landDots = [];
    const spacing = width < 560 ? 7 : 9;
    const cols = Math.floor(width / spacing);
    const rows = Math.floor(height / spacing);
    const offsetX = (width - (cols - 1) * spacing) / 2;
    const offsetY = (height - (rows - 1) * spacing) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = offsetX + c * spacing;
        const y = offsetY + r * spacing;
        const u = x / width;
        const v = y / height;
        if (isLand(u, v)) {
          landDots.push({ x, y });
        }
      }
    }

    cityCoords = {};
    HUB_CITIES.forEach(c => {
      cityCoords[c.id] = {
        ...c,
        x: c.u * width,
        y: c.v * height
      };
    });
  }

  buildGrid();
  window.addEventListener('resize', buildGrid);

  viewport.addEventListener('pointermove', (e) => {
    const rect = viewport.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let found = null;
    for (const c of Object.values(cityCoords)) {
      if (Math.hypot(mx - c.x, my - c.y) < 18) {
        found = c;
        break;
      }
    }
    hoveredCity = found;
    viewport.style.cursor = found ? 'pointer' : 'default';
  });

  viewport.addEventListener('pointerleave', () => {
    hoveredCity = null;
  });

  function updateBadge(city) {
    if (!city || !tooltip) return;
    cityLabel.textContent = city.name;
    msLabel.textContent = `${city.ms} • ${city.tag}`;

    const flipLeft = city.x > width * 0.72;
    const xPos = flipLeft ? city.x - tooltip.offsetWidth - 12 : city.x + 12;
    const yPos = Math.max(10, Math.min(height - 40, city.y - 16));
    tooltip.style.transform = `translate(${xPos}px, ${yPos}px)`;
  }

  const start = performance.now();

  function frame(now) {
    if (!document.body.contains(canvas)) {
      window.removeEventListener('resize', buildGrid);
      return;
    }
    requestAnimationFrame(frame);

    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);

    // 1. Subtle radial purple ambient glow in center
    const bgGlow = ctx.createRadialGradient(width * 0.52, height * 0.45, 10, width * 0.52, height * 0.45, width * 0.48);
    bgGlow.addColorStop(0, 'rgba(168, 85, 247, 0.08)');
    bgGlow.addColorStop(1, 'rgba(9, 11, 15, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, width, height);

    // 2. Dotted world map matrix
    ctx.fillStyle = 'rgba(255, 255, 255, 0.17)';
    const dotR = width < 560 ? 1.15 : 1.4;
    for (let i = 0; i < landDots.length; i++) {
      const d = landDots[i];
      ctx.beginPath();
      ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Parabolic signal arcs & animated pulses
    ROUTES.forEach(route => {
      const a = cityCoords[route.from];
      const b = cityCoords[route.to];
      if (!a || !b) return;

      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const ctrl = {
        x: (a.x + b.x) / 2,
        y: Math.min(a.y, b.y) - dist * 0.24
      };

      // Base faint arc
      const arcGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      arcGrad.addColorStop(0, 'rgba(192, 132, 252, 0.12)');
      arcGrad.addColorStop(0.5, 'rgba(216, 180, 254, 0.55)');
      arcGrad.addColorStop(1, 'rgba(168, 85, 247, 0.14)');

      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();

      // Traveling glowing signal trail
      const headT = (elapsed * route.speed + route.offset) % 1;
      const tailT = Math.max(0, headT - 0.26);

      ctx.strokeStyle = 'rgba(245, 208, 254, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let s = 0; s <= 12; s++) {
        const st = tailT + ((headT - tailT) * s) / 12;
        const pt = quadPoint(a, ctrl, b, st);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Glowing packet head
      const headPt = quadPoint(a, ctrl, b, headT);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Auto-cycle active city badge every 2.8s unless hovered
    if (!hoveredCity && now - lastCycleTime > 2800) {
      lastCycleTime = now;
      autoIndex = (autoIndex + 1) % HUB_CITIES.length;
    }
    const activeCity = hoveredCity || cityCoords[HUB_CITIES[autoIndex].id];

    // 4. City Nodes & Radar Pulse Rings
    Object.values(cityCoords).forEach(city => {
      const isSelected = activeCity && city.id === activeCity.id;
      const pulse = (elapsed * 1.4 + city.u * 5) % 1;

      if (isSelected) {
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.65 * (1 - pulse)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(city.x, city.y, 4 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isSelected ? '#ffffff' : '#c084fc';
      ctx.beginPath();
      ctx.arc(city.x, city.y, isSelected ? 3.4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    });

    updateBadge(activeCity);
  }

  requestAnimationFrame(frame);
}
