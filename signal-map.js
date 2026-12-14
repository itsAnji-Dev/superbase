/* ==========================================================================
   3D ORBITAL PARTICLE SPHERE — Volumetric 3D Lattice + Dual Orbital Rings
   ========================================================================== */

let booted = false;

export function initSignalMap() {
  const canvas = document.getElementById('signal-bg-canvas');
  if (!canvas || booted) return;
  booted = true;

  const ctx = canvas.getContext('2d');
  const tooltip = document.getElementById('signal-tooltip');
  if (tooltip) tooltip.hidden = true;

  let width = 0;
  let height = 0;
  let dpr = 1;

  let targetMouseX = 0;
  let targetMouseY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;

  // Build uniform 3D Fibonacci Sphere points
  const POINT_COUNT = 1350;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const spherePoints = [];

  for (let i = 0; i < POINT_COUNT; i++) {
    const y = 1 - (i / (POINT_COUNT - 1)) * 2; // +1 (top) to -1 (bottom)
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * i;

    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;

    // Highlight subtle equatorial & meridian bands for structured 3D depth
    const isBand = Math.abs(y) < 0.045 || Math.abs(Math.sin(theta * 3)) > 0.985;

    spherePoints.push({
      bx: x,
      by: y,
      bz: z,
      phase: i * 0.13,
      isBand
    });
  }

  // Two 3D tilted orbital rings wrapping around the sphere
  const ORBITS = [
    {
      radiusMult: 1.34,
      tiltX: 0.44,
      tiltZ: -0.32,
      speed: 0.55,
      color: '167, 139, 250', // Soft Violet
      pulseOffset: 0.0
    },
    {
      radiusMult: 1.52,
      tiltX: -0.36,
      tiltZ: 0.42,
      speed: -0.40,
      color: '148, 163, 184', // Cool Silver
      pulseOffset: 2.4
    }
  ];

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

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMouseX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    },
    { passive: true }
  );

  // 3D rotation + perspective projection (+X right, +Y up, +Z toward viewer)
  function project3D(x, y, z, yaw, pitch, fov, camDist, centerY) {
    // Rotate around Y (yaw)
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;

    // Rotate around X (pitch)
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    const depth = Math.max(180, camDist - z2);
    const scale = fov / depth;

    return {
      x: width * 0.5 + x1 * scale,
      y: centerY - y2 * scale,
      z: z2,
      scale
    };
  }

  // Compute a 3D point on a tilted orbital ring
  function getOrbitPoint3D(angle, radius, tiltX, tiltZ) {
    // Start in XZ horizontal plane
    let x = Math.cos(angle) * radius;
    let y = 0;
    let z = Math.sin(angle) * radius;

    // Tilt around X
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;

    // Tilt around Z
    const cosZ = Math.cos(tiltZ);
    const sinZ = Math.sin(tiltZ);
    const x2 = x * cosZ - y1 * sinZ;
    const y2 = x * sinZ + y1 * cosZ;

    return { x: x2, y: y2, z: z1 };
  }

  // Render either the back half (z < 0) or front half (z >= 0) of the 3D orbital rings
  function drawOrbits(timeSec, sphereRadius, yaw, pitch, fov, camDist, centerY, frontPass) {
    const SEGMENTS = 120;

    for (let o = 0; o < ORBITS.length; o++) {
      const orbit = ORBITS[o];
      const r = sphereRadius * orbit.radiusMult;

      ctx.lineWidth = frontPass ? 1.15 : 0.8;
      ctx.beginPath();
      let penDown = false;

      for (let s = 0; s <= SEGMENTS; s++) {
        const angle = (s / SEGMENTS) * Math.PI * 2;
        const p3 = getOrbitPoint3D(angle, r, orbit.tiltX, orbit.tiltZ);
        const proj = project3D(p3.x, p3.y, p3.z, yaw, pitch, fov, camDist, centerY);

        const isFront = proj.z >= 0;
        if (isFront === frontPass) {
          if (!penDown) {
            ctx.moveTo(proj.x, proj.y);
            penDown = true;
          } else {
            ctx.lineTo(proj.x, proj.y);
          }
        } else {
          penDown = false;
        }
      }

      ctx.strokeStyle = frontPass
        ? `rgba(${orbit.color}, 0.22)`
        : `rgba(${orbit.color}, 0.06)`;
      ctx.stroke();

      // Traveling luminous satellite node along the orbit
      const pulseAngle = timeSec * orbit.speed + orbit.pulseOffset;
      const p3 = getOrbitPoint3D(pulseAngle, r, orbit.tiltX, orbit.tiltZ);
      const proj = project3D(p3.x, p3.y, p3.z, yaw, pitch, fov, camDist, centerY);

      if ((proj.z >= 0) === frontPass) {
        const glowRadius = (frontPass ? 9 : 5) * proj.scale;
        const grad = ctx.createRadialGradient(proj.x, proj.y, 0.5, proj.x, proj.y, glowRadius);
        grad.addColorStop(0, frontPass ? 'rgba(248, 250, 252, 0.95)' : 'rgba(167, 139, 250, 0.35)');
        grad.addColorStop(0.45, `rgba(${orbit.color}, ${frontPass ? 0.42 : 0.12})`);
        grad.addColorStop(1, `rgba(${orbit.color}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle receding 3D perspective floor grid to ground the floating sphere in 3D space
  function drawPerspectiveFloor(yaw, pitch, fov, camDist, centerY, sphereRadius) {
    const floorY = -sphereRadius * 1.48;
    const gridExtent = sphereRadius * 3.4;
    const step = sphereRadius * 0.42;

    ctx.lineWidth = 1;

    for (let gx = -gridExtent; gx <= gridExtent; gx += step) {
      const pStart = project3D(gx, floorY, -gridExtent, yaw, pitch, fov, camDist, centerY);
      const pEnd = project3D(gx, floorY, gridExtent, yaw, pitch, fov, camDist, centerY);

      const distFade = Math.max(0, 1 - Math.abs(gx) / (gridExtent * 1.05));
      ctx.strokeStyle = `rgba(167, 139, 250, ${0.045 * distFade})`;
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    }

    for (let gz = -gridExtent; gz <= gridExtent; gz += step) {
      const pStart = project3D(-gridExtent, floorY, gz, yaw, pitch, fov, camDist, centerY);
      const pEnd = project3D(gridExtent, floorY, gz, yaw, pitch, fov, camDist, centerY);

      const depthFade = Math.max(0, (gz + gridExtent) / (gridExtent * 2));
      ctx.strokeStyle = `rgba(167, 139, 250, ${0.05 * depthFade})`;
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    }
  }

  function frame(now) {
    if (!document.body.contains(canvas)) return;
    requestAnimationFrame(frame);

    const timeSec = now * 0.001;

    smoothMouseX += (targetMouseX - smoothMouseX) * 0.045;
    smoothMouseY += (targetMouseY - smoothMouseY) * 0.045;

    // Responsive 3D sphere sizing
    const minDim = Math.min(width, height);
    const sphereRadius = Math.max(155, Math.min(310, minDim * 0.34));
    const camDist = 860;
    const fov = 860;
    const centerY = height * 0.49;

    // Continuous smooth rotation + gentle cursor parallax tilt
    const spinYaw = timeSec * 0.14 + smoothMouseX * 0.38;
    const tiltPitch = 0.16 + smoothMouseY * 0.24;

    // 1. Deep Obsidian Base Fill
    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, width, height);

    // 2. Soft Volumetric Core Halo behind the Sphere
    const coreGlow = ctx.createRadialGradient(
      width * 0.5,
      centerY,
      sphereRadius * 0.1,
      width * 0.5,
      centerY,
      sphereRadius * 1.85
    );
    coreGlow.addColorStop(0, 'rgba(139, 92, 246, 0.085)');
    coreGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.022)');
    coreGlow.addColorStop(1, 'rgba(8, 8, 10, 0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(0, 0, width, height);

    // 3. Subtle 3D Perspective Floor Grid
    drawPerspectiveFloor(smoothMouseX * 0.22, tiltPitch, fov, camDist, centerY, sphereRadius);

    // 4. Back Halves of 3D Orbital Rings (behind the sphere)
    drawOrbits(timeSec, sphereRadius, smoothMouseX * 0.28, tiltPitch, fov, camDist, centerY, false);

    // 5. Project & Z-Sort 3D Sphere Particles
    const projected = new Array(POINT_COUNT);

    for (let i = 0; i < POINT_COUNT; i++) {
      const pt = spherePoints[i];
      // Subtle organic 3D surface breathing wave
      const wave = 1 + 0.028 * Math.sin(timeSec * 1.6 + pt.by * 5.0 + pt.phase * 0.25);
      const r = sphereRadius * wave;

      const p = project3D(
        pt.bx * r,
        pt.by * r,
        pt.bz * r,
        spinYaw,
        tiltPitch,
        fov,
        camDist,
        centerY
      );
      p.isBand = pt.isBand;
      projected[i] = p;
    }

    // Painter's algorithm: draw farthest particles first, nearest last
    projected.sort((a, b) => a.z - b.z);

    for (let i = 0; i < POINT_COUNT; i++) {
      const p = projected[i];
      // Normalize z from [-sphereRadius, +sphereRadius] to [0, 1]
      const depthNorm = Math.max(0, Math.min(1, (p.z + sphereRadius) / (sphereRadius * 2)));

      // Back hemisphere fades softly so center foreground numbers stay ultra-legible
      const alpha = 0.05 + Math.pow(depthNorm, 1.75) * (p.isBand ? 0.46 : 0.32);
      const dotRadius = (0.75 + depthNorm * (p.isBand ? 1.55 : 1.15)) * p.scale;

      if (p.isBand && depthNorm > 0.55) {
        ctx.fillStyle = `rgba(196, 181, 253, ${alpha})`;
      } else {
        ctx.fillStyle = `rgba(203, 213, 225, ${alpha})`;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Front Halves of 3D Orbital Rings (wrapping in front of the sphere)
    drawOrbits(timeSec, sphereRadius, smoothMouseX * 0.28, tiltPitch, fov, camDist, centerY, true);
  }

  requestAnimationFrame(frame);
}

export default initSignalMap;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSignalMap);
} else {
  initSignalMap();
}
