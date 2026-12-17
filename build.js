import { mkdirSync, readFileSync, copyFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { execFileSync } from 'node:child_process'
const files = runInNewContext(
  readFileSync('sw.js', 'utf8').split('const urls')[0] + 'files',
  { self: { registration: { scope: 'build' } } },
)
mkdirSync('dist', { recursive: true })
files.push('game.html','game.js','arena.js','game.css')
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
