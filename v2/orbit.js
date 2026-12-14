// Perspective projection of a twisted torus. Redraw only on input or data changes.
export function orbit(canvas, fraction = 0) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  function draw(turn = 0.42) {
    const points = []
    const lite = localStorage.getItem('lh-lite')
    const steps = lite ? 96 : 200
    for (let i = 0; i < steps; i++) {
      const u = (2 * Math.PI * i) / steps
      for (let j = 0; j < 36; j++) {
        const v = (Math.PI * j) / 18 + 2 * u
        const radius = 170 + 50 * Math.cos(v)
        const x = radius * Math.cos(u),
          y = radius * Math.sin(u),
          z = 48 * Math.sin(v) + 40 * Math.sin(3 * u + turn)
        const depth = y * Math.sin(turn) + z * Math.cos(turn)
        const height = y * Math.cos(turn) - z * Math.sin(turn)
        const k = 680 / (680 - depth)
        points.push([
          400 + k * (x * 0.84 + height * 0.54),
          300 + k * (height * 0.84 - x * 0.54),
          depth,
          k,
          i / steps < fraction ? 163 : 264 + 40 * Math.sin(u + turn),
        ])
      }
    }
    ctx.clearRect(0, 0, 800, 600)
    for (const [x, y, z, k, h] of points.sort((a, b) => a[2] - b[2])) {
      ctx.fillStyle = `hsla(${h},85%,${68 + z / 10}%,${0.52 + z / 530})`
      ctx.beginPath()
      ctx.arc(x, y, 2.35 * k, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  draw()
  let frame
  canvas.parentElement.onpointermove = (e) => {
    if (
      e.pointerType === 'touch' ||
      localStorage.getItem('lh-lite') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const box = canvas.getBoundingClientRect()
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() =>
      draw(0.3 + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width))),
    )
  }
}
