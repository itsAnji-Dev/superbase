import { checkRows, safeId, splitKeys } from './rows.js'
import { sections, valid } from './model.js'
const encoder = new TextEncoder()
const magic = encoder.encode('LifeHub1')
const requireValid = (ok) => {
  if (!ok) throw Error('Invalid backup')
}
const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
const allowed = (x, names) =>
  object(x) && Object.keys(x).every((k) => names.includes(k))
const string = (x) => typeof x === 'string'
const numeric = (x) => Number.isFinite(x) && Math.abs(x) < 1e15
function asset(r) {
  return (
    allowed(r, [
      'id',
      'title',
      'category',
      'location',
      'purchaseDate',
      'specs',
      'notes',
      'buyValue',
      'predictedValue',
      'updatedAt',
      'photos',
    ]) &&
    [
      r.title,
      r.category,
      r.location,
      r.purchaseDate,
      r.specs,
      r.notes,
      r.updatedAt,
    ].every(string) &&
    numeric(r.buyValue) &&
    numeric(r.predictedValue) &&
    Array.isArray(r.photos) &&
    r.photos.every(
      (p) =>
        string(p) &&
        /^(https:\/\/|data:image\/(?:png|webp|jpeg);base64,)/i.test(p),
    )
  )
}
function investment(r) {
  return (
    allowed(r, [
      'id',
      'currency',
      'mode',
      'delta',
      'totalAfter',
      'note',
      'ts',
    ]) &&
    ['INR', 'USD'].includes(r.currency) &&
    ['delta', 'exact'].includes(r.mode) &&
    numeric(r.delta) &&
    numeric(r.totalAfter) &&
    string(r.note) &&
    string(r.ts) &&
    Number.isFinite(Date.parse(r.ts))
  )
}
export function validateBackup(file, owner) {
  requireValid(
    file?.version === 3 &&
      file.owner === owner &&
      !!owner &&
      allowed(file.data, ['records', ...Object.keys(sections)]),
  )
  const data = file.data
  requireValid(
    Array.isArray(data.records) &&
      data.records.every(
        (r) =>
          valid(r) &&
          Object.keys(r).length === 5 &&
          typeof r.id === 'string' &&
          /^[-a-zA-Z0-9_]{1,80}$/.test(r.id),
      ),
  )
  requireValid(
    new Set(data.records.map((r) => r.id)).size === data.records.length,
  )
  for (const key of splitKeys)
    if (Object.hasOwn(data, key)) checkRows(key, data[key])
  for (const key of ['assets', 'investEarnings']) {
    if (!Object.hasOwn(data, key)) continue
    const section = data[key],
      list = section?.[sections[key]]
    requireValid(
      Array.isArray(list) &&
        list.every((x) => safeId(x?.id)) &&
        new Set(list.map((x) => x.id)).size === list.length,
    )
    if (key === 'assets')
      requireValid(allowed(section, ['assets']) && list.every(asset))
    else
      requireValid(
        allowed(section, [
          'logs',
          'usd',
          'inr',
          'fxRate',
          'customFx',
          'rateSource',
        ]) &&
          [section.usd, section.inr, section.fxRate].every(numeric) &&
          section.fxRate >= 0 &&
          typeof section.customFx === 'boolean' &&
          (!Object.hasOwn(section, 'rateSource') ||
            string(section.rateSource)) &&
          list.every(investment),
      )
  }
  return data
}
async function key(pass, salt) {
  requireValid(string(pass) && pass.length >= 12)
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pass),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function encryptBackup(data, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: magic },
    await key(pass, salt),
    encoder.encode(JSON.stringify(data)),
  )
  const bytes = new Uint8Array(36 + cipher.byteLength)
  bytes.set(magic)
  bytes.set(salt, 8)
  bytes.set(iv, 24)
  bytes.set(new Uint8Array(cipher), 36)
  return bytes
}
export async function decodeBackup(bytes, pass) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  if (!magic.every((b, i) => bytes[i] === b)) {
    requireValid(!pass)
    return JSON.parse(decoder.decode(bytes))
  }
  const raw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(24, 36), additionalData: magic },
    await key(pass, bytes.slice(8, 24)),
    bytes.slice(36),
  )
  return JSON.parse(decoder.decode(raw))
}
