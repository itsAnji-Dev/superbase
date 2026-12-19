import { mkdirSync, readFileSync, copyFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { execFileSync } from 'node:child_process'
const files = runInNewContext(
  readFileSync('sw.js', 'utf8').split('const urls')[0] + 'files',
  { self: { registration: { scope: 'build' } } },
)
files.push(
  ...[
    'third.glb',
    'car.glb',
    'aircon.glb',
    'lamp.glb',
    'power.glb',
    'unit.glb',
    'tyre.glb',
    'sacks.glb',
    'box.glb',
    'peer-local.js',
    'report.ogg',
  ],
)
files.push(
  'battle.js',
  'career.js',
  'arena-cloud.js',
  'squad.js',
  'squad.css',
  'basecamp.css',
  'options.js',
  'basin.js',
  'hud-editor.js',
  'radio.js',
  'input-worklet.js',
  'sunset.webp',
  'link.js',
  'arena-credits.txt',
)
mkdirSync('dist', { recursive: true })
files.push(
  'game.html',
  'game.js',
  'arena.js',
  'game.css',
  'foundry.js',
  'locomotion.js',
  'perspective.js',
  ...[
    'barrel.glb',
    'barrier.glb',
    'carbine.glb',
    'crate.glb',
    'desk.glb',
    'operator.glb',
    'rifle.glb',
    'sofa.glb',
    'wall.glb',
    'dusk.webp',
    'hangar.webp',
    'road-n.webp',
    'road-r.webp',
    'road.webp',
    'snow-n.webp',
    'snow-r.webp',
    'snow.webp',
    'stone-n.webp',
    'stone-r.webp',
    'stone.webp',
    'yard.webp',
    'three-local.js',
  ],
)
for (const file of files.slice(1)) {
  if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', file])
  if (file.endsWith('.html')) {
    const html = readFileSync(file, 'utf8')
    if (
      !html.includes('Content-Security-Policy') ||
      /<script(?![^>]*src=)/.test(html)
    )
      throw Error(file)
  }
  copyFileSync(file, 'dist/' + file)
}
console.log('Building', files.length, 'files')

copyFileSync('sw.js', 'dist/sw.js')
