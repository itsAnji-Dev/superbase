import { verify, createHash } from 'node:crypto'
const project = 'lifehub-707d3'
let cached,
  expires = 0,
  inflight
async function certificates() {
  if (Date.now() < expires) return cached
  if (!inflight)
    inflight = (async () => {
      const res = await fetch(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
        { signal: AbortSignal.timeout(5000) },
      )
      if (!res.ok) throw Error()
      const data = await res.json()
      expires =
        Date.now() +
        Number(
          res.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] ?? 60,
        ) *
          1000
      return (cached = data)
    })().finally(() => {
      inflight = null
    })
  return inflight
}
export async function player(token) {
  if (typeof token !== 'string' || token.length > 5000) throw Error()
  const decode = (s) => JSON.parse(Buffer.from(s, 'base64url').toString())
  const parts = token.split('.')
  if (parts.length !== 3) throw Error()
  const [header, payload, sig] = parts
  const h = decode(header),
    claims = decode(payload),
    now = Date.now() / 1000
  if (
    h.alg !== 'RS256' ||
    typeof h.kid !== 'string' ||
    claims.aud !== project ||
    claims.iss !== 'https://securetoken.google.com/' + project ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now ||
    !Number.isFinite(claims.auth_time) ||
    claims.auth_time > now ||
    typeof claims.sub !== 'string' ||
    !claims.sub.length ||
    claims.sub.length > 128
  )
    throw Error()
  const keys = await certificates()
  if (
    !Object.hasOwn(keys, h.kid) ||
    !verify(
      'RSA-SHA256',
      Buffer.from(header + '.' + payload),
      keys[h.kid],
      Buffer.from(sig, 'base64url'),
    )
  )
    throw Error()
  return createHash('sha256')
    .update('arena:' + claims.sub)
    .digest('hex')
}
