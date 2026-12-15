import { createHash, randomUUID } from 'node:crypto'
import { writeFile, readFile } from 'node:fs/promises'
import { resolve, isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Firestore } from '@google-cloud/firestore'
import { sections, same } from '../../model.js'
import { checkRows, splitKeys, unpack } from '../../rows.js'

function canonical(x) {
  if (Array.isArray(x)) return x.map(canonical)
  if (x && typeof x === 'object')
    return Object.fromEntries(
      Object.keys(x)
        .sort()
        .map((k) => [k, canonical(x[k])]),
    )
  return x
}
function source(data) {
  const result = {}
  for (const key of splitKeys) {
    const section =
      data[key] === undefined ? { [sections[key]]: [] } : data[key]
    checkRows(key, section)
    result[key] = section
  }
  return result
}
export function checksum(x) {
  return createHash('sha256')
    .update(JSON.stringify(canonical(x)))
    .digest('hex')
}
function guard(condition, message) {
  if (!condition) throw Error(message)
}
export async function migrate(db, { project, uid, mode, file }) {
  guard(
    typeof uid === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(uid) &&
      project === db.projectId,
    'Invalid target',
  )
  const root = db.collection('users').doc(uid),
    meta = root.collection('schema').doc('v4')
  const snap = await root.get()
  guard(snap.exists, 'Missing source')
  const data = source(snap.data()),
    digest = checksum(data)
  const counts = Object.fromEntries(
    splitKeys.map((k) => [k, data[k][sections[k]].length]),
  )
  const summary = { counts, digest }
  if (mode === 'inspect')
    return { ...summary, phase: (await meta.get()).data()?.phase || 'legacy' }
  guard(isAbsolute(file), 'Use an absolute backup path')
  const archive = { version: 4, project, uid, data, digest }
  if (mode === 'backup') {
    const marker = (await meta.get()).data()
    guard(!marker || marker.phase === 'legacy', 'Backup only before migration')
    await writeFile(file, JSON.stringify(archive), { flag: 'wx', mode: 0o600 })
  }
  const backup = JSON.parse(await readFile(file, 'utf8'))
  guard(same(backup, archive), 'Backup mismatch')
  if (mode === 'backup') return summary
  guard(['stage', 'activate', 'rollback'].includes(mode), 'Invalid operation')
  async function transition(check, next) {
    return db.runTransaction(async (tx) => {
      const [user, m] = await tx.getAll(root, meta)
      const previous = m.data()
      guard(
        user.exists && checksum(source(user.data())) === digest,
        'Source changed',
      )
      guard(
        !previous || previous.phase === 'legacy' || previous.digest === digest,
        'Different migration',
      )
      guard(check(previous), 'Phase conflict')
      const result = next(previous)
      tx.set(meta, result)
      return result
    })
  }
  const start =
    mode === 'stage'
      ? await transition(
          (m) => !m || ['legacy', 'staging'].includes(m.phase),
          (m) =>
            m?.phase === 'staging'
              ? m
              : { phase: 'staging', run: randomUUID(), digest, counts },
        )
      : (await meta.get()).data()
  guard(
    start?.digest === digest && same(start.counts, counts),
    'Missing or invalid marker',
  )
  const ref = (key) => root.collection('runs').doc(start.run).collection(key)
  const match = (m) => same(m, start)
  async function verify() {
    const target = {}
    for (const key of splitKeys)
      target[key] = unpack(key, (await ref(key).get()).docs)
    guard(
      checksum(target) === digest && same(target, data),
      'Verification failed',
    )
  }
  if (mode === 'stage') {
    for (const key of splitKeys) {
      const rows = data[key][sections[key]]
      for (let i = 0; i < rows.length; i += 150) {
        const batch = rows.slice(i, i + 150)
        await db.runTransaction(async (tx) => {
          const refs = batch.map((row) => ref(key).doc(row.id))
          const [m, ...existing] = await tx.getAll(meta, ...refs)
          guard(match(m.data()), 'Staging interrupted')
          batch.forEach((row, j) => {
            const payload = { row, rank: rows.length - i - j }
            if (existing[j].exists)
              guard(same(existing[j].data(), payload), 'Staging conflict')
            else tx.create(refs[j], payload)
          })
        })
      }
    }
    await verify()
    return { ...summary, phase: 'staging' }
  }
  if (mode === 'activate') {
    guard(start.phase === 'staging', 'Stage first')
    await verify()
    return transition(match, (m) => ({ ...m, phase: 'active' }))
  }
  if (start.phase === 'staging')
    return transition(match, (m) => ({ ...m, phase: 'legacy' }))
  guard(['active', 'checking'].includes(start.phase), 'No active run')
  const locked = await transition(match, (m) => ({ ...m, phase: 'checking' }))
  const held = (m) => same(m, locked)
  try {
    await verify()
  } catch (e) {
    await transition(held, (m) => ({ ...m, phase: 'active' }))
    throw e
  }
  return transition(held, (m) => ({ ...m, phase: 'legacy' }))
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const [mode = 'inspect', project, file] = process.argv.slice(2)
  const uid = process.env.LIFEHUB_UID
  const host = process.env.FIRESTORE_EMULATOR_HOST
  if (
    !project ||
    !uid ||
    (host &&
      (!/^127\.0\.0\.1:\d+$/.test(host) || !project.startsWith('demo-'))) ||
    (!host && process.env.LIFEHUB_TARGET !== project)
  )
    throw Error('Explicit project and user required')
  const db = new Firestore({ projectId: project })
  try {
    const { phase, counts, digest } = await migrate(db, {
      uid,
      mode,
      project,
      file,
    })
    console.log({ phase, counts, digest })
  } catch (e) {
    console.error(
      'Migration stopped. Check credentials, phase, source format and backup integrity.',
      e.code || 'Validation failed',
    )
    process.exitCode = 1
  } finally {
    await db.terminate()
  }
}
