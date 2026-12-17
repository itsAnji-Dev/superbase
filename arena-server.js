// Loopback development server. No Firebase credentials or workspace access.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawn, tick } from './arena.js'
const rooms = new Map()
const id = (n) => randomBytes(n).toString('hex')
function update(body) {
  const { code, token, action, map } = body
  let r = rooms.get(code)
  if (action === 'create' || action === 'queue' || action === 'join') {
    if (action === 'queue')
      r = [...rooms.values()].find((x) => x.queue && !x.started)
    if (!r && action !== 'join') {
      if (rooms.size >= 32) throw Error()
      const key = id(4)
      r = {
        code: key,
        queue: action === 'queue',
        users: [],
        match: { map: map === 1 ? 1 : 0, players: [spawn(0), spawn(1)] },
      }
      rooms.set(key, r)
    }
    if (!r || r.started) throw Error()
    const user = { token: id(24), last: Date.now(), input: {} }
    r.users.push(user)
    if (r.users.length === 2) r.started = true
    return { code: r.code, token: user.token, index: r.users.length - 1 }
  }
  const u = r?.users.find((p) => p.token === token)
  if (!u) throw Error()
  if (action === 'leave') {
    rooms.delete(code)
    return {}
  }
  u.last = Date.now()
  u.input = {
    x: body.x,
    z: body.z,
    a: body.a,
    fire: body.fire === true,
    reload: body.reload === true,
  }
  return { ready: !!r.started, ...r.match }
}
const server = createServer(async (req, res) => {
  try {
    if (req.headers.host !== '127.0.0.1:' + server.address().port) throw Error()
    if (
      req.method === 'GET' &&
      /^\/(game\.html|game\.css|arena\.js|game\.js)$/.test(req.url)
    ) {
      const ext = req.url.split('.').pop()
      res.setHeader(
        'Content-Type',
        'text/' + (ext === 'js' ? 'javascript' : ext) + '; charset=utf-8',
      )
      return res.end(readFileSync('dist' + req.url))
    }
    if (
      req.url !== '/arena' ||
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + req.headers.host ||
      req.headers['content-type'] !== 'application/json'
    )
      throw Error()
    let raw = ''
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 1024) throw Error()
    }
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify(update(JSON.parse(raw))))
  } catch {
    res.writeHead(400).end()
  }
})
setInterval(() => {
  for (const [key, r] of rooms) {
    const age = (u) => Date.now() - u.last
    if (r.users.some((u) => age(u) > 15000)) {
      rooms.delete(key)
      continue
    }
    if (r.started)
      tick(
        r.match,
        r.users.map((u) => (age(u) < 300 ? u.input : {})),
        0.025,
      )
  }
}, 25).unref()
server.listen(Number(process.env.PORT ?? 8787), '127.0.0.1', () =>
  console.log('http://127.0.0.1:' + server.address().port + '/game.html'),
)
