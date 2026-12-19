import { attach } from './match-service.js'
import { player } from './arena-auth.js'
import { appendFileSync } from 'node:fs'
const hosted = process.env.ARENA_HOSTED === '1'
const limits = new Map()
setInterval(() => limits.clear(), 10000).unref()

import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawn, tick } from './arena.js'
const rooms = new Map()
const id = (n) => randomBytes(n).toString('hex')
function update(body, owner, guest = false) {
  const { code, token, action, map } = body
  let r = rooms.get(code)
  if (r && r.guest !== guest) throw Error()
  if (action === 'create' || action === 'queue' || action === 'join') {
    if (
      owner &&
      [...rooms.values()].some(
        (x) => x.match.winner == null && x.users.some((u) => u.owner === owner),
      )
    )
      throw Error()
    if (action === 'create') r = null
    if (action === 'queue')
      r = [...rooms.values()].find(
        (x) => x.queue && x.guest === guest && !x.started,
      )
    if (!r && action !== 'join') {
      if (
        rooms.size >= 32 ||
        (guest && [...rooms.values()].filter((r) => r.guest).length >= 12)
      )
        throw Error()
      const key = id(4)
      r = {
        code: key,
        guest,
        created: Date.now(),
        queue: action === 'queue',
        users: [],
        match: {
          map: map === 2 ? 2 : map === 1 ? 1 : 0,
          players: [spawn(0), spawn(1)],
        },
      }
      rooms.set(key, r)
    }
    if (!r || r.started) throw Error()
    const user = { owner, token: id(24), last: Date.now(), input: {} }
    r.users.push(user)
    if (r.users.length === 2) r.started = true
    return { code: r.code, token: user.token, index: r.users.length - 1 }
  }
  const u = r?.users.find((p) => p.token === token)
  if (!u || typeof token !== 'string') throw Error()
  if (action === 'leave') {
    rooms.delete(code)
    return {}
  }
  u.last = Date.now()
  u.input = {
    x: body.x,
    z: body.z,
    a: body.a,
    pitch: body.pitch,
    slot: body.slot,
    lean: body.lean,
    ads: body.ads === true,
    walk: body.walk === true,
    run: body.run === true,
    jump: body.jump === true,
    duck: body.duck === true,
    fire: body.fire === true,
    reload: body.reload === true,
  }
  return { ready: !!r.started, ...r.match }
}
const server = createServer(async (req, res) => {
  try {
    if (hosted) {
      if (req.method === 'GET' && req.url === '/health') return res.end('ok')
      if (
        req.headers.origin !== 'https://itsanji-dev.github.io' ||
        !['/arena', '/guest'].includes(req.url)
      )
        throw Error()
      res.setHeader(
        'Access-Control-Allow-Origin',
        'https://itsanji-dev.github.io',
      )
      res.setHeader('Access-Control-Allow-Headers', 'content-type')
      res.setHeader('Access-Control-Allow-Methods', 'POST')
      res.setHeader('Access-Control-Max-Age', '600')
      if (req.method === 'OPTIONS') return res.writeHead(204).end()
      const ip = req.socket.remoteAddress
      const count = (limits.get(ip) || 0) + 1
      if (count > 1500) throw Error()
      limits.set(ip, count)
    } else if (req.headers.host !== '127.0.0.1:' + server.address().port)
      throw Error()
    if (!hosted && req.url.startsWith('/game.html?')) req.url = '/game.html'
    if (
      req.method === 'GET' &&
      /^\/(career\.js|battle\.js|squad\.js|squad\.css|basecamp\.css|options\.js|basin\.js|hud-editor\.js|radio\.js|input-worklet\.js|link\.js|arena-credits\.txt|icon\.svg|game\.html|game\.css|arena\.js|game\.js|foundry\.js|locomotion\.js|perspective\.js|peer-local\.js|report\.ogg|three-local\.js|[a-z-]+\.(?:glb|webp))$/.test(
        req.url,
      )
    ) {
      const ext = req.url.split('.').pop()
      res.setHeader(
        'Content-Type',
        {
          glb: 'model/gltf-binary',
          ogg: 'audio/ogg',
          webp: 'image/webp',
          svg: 'image/svg+xml',
        }[ext] ||
          'text/' + (ext === 'js' ? 'javascript' : ext) + '; charset=utf-8',
      )
      return res.end(readFileSync('dist' + req.url))
    }
    if (
      (req.url !== '/arena' && !(hosted && req.url === '/guest')) ||
      req.method !== 'POST' ||
      (!hosted && req.headers.origin !== 'http://' + req.headers.host) ||
      req.headers['content-type'] !== 'application/json'
    )
      throw Error()
    let raw = ''
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > (hosted ? 6000 : 1024)) throw Error()
    }
    res.setHeader('Cache-Control', 'no-store')
    const data = JSON.parse(raw)
    const guest = hosted && req.url === '/guest'
    if (guest && data.identity) throw Error()
    const owner =
      !guest && hosted && ['queue', 'join', 'create'].includes(data.action)
        ? await player(data.identity)
        : null
    res.end(JSON.stringify(update(data, owner, guest)))
  } catch {
    res.writeHead(400).end()
  }
})
setInterval(() => {
  for (const [key, r] of rooms) {
    const age = (u) => Date.now() - u.last
    if (
      Date.now() - r.created > (r.started ? 900000 : 180000) ||
      r.users.some((u) => age(u) > 25000)
    ) {
      rooms.delete(key)
      continue
    }
    if (r.started)
      tick(
        r.match,
        r.users.map((u) => (age(u) < 300 ? u.input : {})),
        0.025,
      )
    if (!r.saved && r.match.winner != null) {
      r.saved = true
      if (!r.guest && process.env.ARENA_RESULTS)
        try {
          appendFileSync(
            process.env.ARENA_RESULTS,
            JSON.stringify({
              at: Date.now(),
              map: r.match.map,
              players: r.users.map((u) => u.owner),
              score: r.match.players.map((p) => p.score),
            }) + '\n',
          )
        } catch {
          console.error('Arena result storage unavailable')
        }
    }
  }
}, 25).unref()
attach(server, hosted)
server.listen(
  Number(process.env.PORT ?? 8787),
  hosted ? '0.0.0.0' : '127.0.0.1',
  () =>
    console.log(
      hosted
        ? 'Arena listening behind TLS proxy on ' + server.address().port
        : 'http://127.0.0.1:' + server.address().port + '/game.html',
    ),
)
