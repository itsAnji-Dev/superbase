import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawn, eye, hitTest, move, clear } from '../arena.js'
import { controls } from '../battle.js'

const step = (p, k, n = 1) => {
  for (let i = 0; i < n; i++) move(0, p, k, 0.025)
}
test('input is bounded, sprint accelerates and sliding commits to the entry vector', () => {
  const p = spawn(0)
  assert.equal(controls({ lean: 100 }).lean, 1)
  assert.equal(controls({ lean: Infinity }).lean, 0)
  step(p, { run: true, duck: true })
  assert.equal(p.slide, 0)
  step(p, { run: true, z: 1 })
  assert(p.vz < 0 && p.vz > -1)
  step(p, { run: true, z: 1 }, 17)
  assert.equal(p.vz, -5.25)
  const entry = p.z
  step(p, { run: true, z: 1, duck: true })
  assert(p.slide > 0)
  step(p, { a: Math.PI / 2, z: 1 }, 15)
  assert.equal(p.x, 0)
  assert(p.z < entry - 1.25 && p.vz > -5.25)
  assert(eye(p).y < 0.8)
  step(p, { duck: true }, 14)
  assert.equal(p.slide, 0)
  assert(p.low === 1 && p.skid === 0)
  step(p, { duck: true, z: 1, run: true }, 19)
  assert.equal(p.slide, 0)
  assert(Math.hypot(p.vx, p.vz) < 1.2)
})
test('single jump has takeoff, apex, landing compression and input release', () => {
  const p = spawn(0)
  step(p, { z: 1 }, 9)
  const speed = p.vz
  step(p, { jump: true, z: -1 })
  assert(p.vz < speed + 0.1)
  step(p, { jump: true }, 10)
  assert(p.y > 0.48 && p.y < 0.55)
  step(p, { jump: true }, 12)
  assert.equal(p.y, 0)
  assert(p.land > 0.8 && eye(p).y < 1.5)
  step(p, { jump: true }, 18)
  assert.equal(p.land, 0)
  assert.equal(p.y, 0)
  step(p, {})
  step(p, { jump: true })
  assert(p.y > 0)
})
test('peek moves both the sightline and exposed target, with solid cover', () => {
  const p = spawn(0),
    q = spawn(1)
  p.x = q.x = -3.64
  p.z = -2.4
  q.z = -7
  q.x = -3.3
  assert.equal(hitTest(0, p, q), undefined)
  step(p, { lean: 1 }, 8)
  assert(hitTest(0, p, q))
  assert(hitTest(0, q, p))
  assert(clear(0, eye(p).x, eye(p).z, 0.13))
  step(p, { lean: 0 }, 8)
  assert.equal(hitTest(0, q, p), undefined)
  const edge = spawn(0)
  edge.x = 11.54
  step(edge, { lean: 1 }, 12)
  assert(clear(0, eye(edge).x, eye(edge).z, 0.13))
})
test('new rig contains all directional motion capture tracks, leap and slide', () => {
  const raw = readFileSync(new URL('../operator.glb', import.meta.url))
  const rig = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)))
  const clips = rig.animations.map((a) => a.name.split('@')[0])
  for (const name of [
    'aim_idle',
    'jump_start',
    'slide_loop',
    'mocap_run_F',
    'mocap_jog_F',
    'mocap_jog_B',
    ...['walk', 'crouch'].flatMap((g) =>
      ['F', 'B', 'L', 'R'].map((d) => 'mocap_' + g + '_' + d),
    ),
  ])
    assert(clips.includes(name), name)
})

test('reload stages move a magazine, reseat it, then cycle the action', async () => {
  const { reloadPose } = await import('../locomotion.js')
  for (const remaining of [1, 0])
    assert(Object.values(reloadPose(remaining)).every((x) => x === 0))
  assert.equal(reloadPose(0.53).drop, 1)
  assert.equal(reloadPose(0.28).drop, 0)
  assert.equal(reloadPose(0.16).bolt, 1)
})
