import { same, sections } from './model.js'
export const splitKeys = ['tasks', 'money', 'collections', 'portfolio']
export const safeId = (id) =>
  typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id)
function text(v, max) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= max
}
export function checkRows(key, section) {
  const field = sections[key]
  if (
    !splitKeys.includes(key) ||
    !section ||
    Object.keys(section).length !== 1 ||
    !Array.isArray(section[field])
  )
    throw Error('Unsupported section')
  const rows = new Map()
  for (const row of section[field]) {
    if (!safeId(row?.id) || rows.has(row.id))
      throw Error('Invalid or duplicate ID')
    const ok =
      key === 'collections'
        ? Object.keys(row).length === 4 &&
          text(row.emoji, 16) &&
          text(row.name, 100) &&
          typeof row.note === 'string' &&
          row.note.length <= 300
        : key === 'portfolio'
          ? Object.keys(row).length === 5 &&
            text(row.title, 100) &&
            text(row.stack, 150) &&
            typeof row.desc === 'string' &&
            row.desc.length <= 500 &&
            typeof row.url === 'string' &&
            row.url.length <= 2048 &&
            (!row.url || row.url.startsWith('https://'))
          : key === 'tasks'
            ? Object.keys(row).length === 4 &&
              text(row.title, 150) &&
              ['High', 'Normal', 'Quick'].includes(row.priority) &&
              typeof row.done === 'boolean'
            : Object.keys(row).length === 6 &&
              ['income', 'expense'].includes(row.type) &&
              Number.isFinite(row.amount) &&
              row.amount > 0 &&
              row.amount < 1e13 &&
              text(row.note, 500) &&
              text(row.category, 100) &&
              typeof row.ts === 'string' &&
              /^\d{4}-\d{2}-\d{2}T/.test(row.ts) &&
              row.ts.length <= 40 &&
              Number.isFinite(Date.parse(row.ts))
    if (!ok) throw Error('Unsupported legacy row')
    rows.set(row.id, row)
  }
  return rows
}
export function unpack(key, docs) {
  const rows = docs
    .map((d) => {
      const value = d.data()
      if (
        value?.row?.id !== d.id ||
        !Number.isSafeInteger(value.rank) ||
        Object.keys(value).length !== 2
      )
        throw Error('Damaged record')
      return value
    })
    .sort((a, b) => b.rank - a.rank || a.row.id.localeCompare(b.row.id))
  const section = { [sections[key]]: rows.map((x) => x.row) }
  checkRows(key, section)
  return section
}

// The same adapter runs against the modular browser SDK and the rules emulator.
export function rowStore(api, db, current) {
  const {
    doc,
    collection,
    getDocsFromServer,
    getDocFromServer,
    runTransaction,
  } = api
  const manifest = (uid) => doc(db, 'users', uid, 'schema', 'v4')
  const bucket = (uid, run, key) =>
    collection(db, 'users', uid, 'runs', run, key)
  const assertOwner = (uid) => {
    if (!uid || uid !== current()) throw Error('Session changed')
  }
  let active
  async function read(uid, root, only) {
    assertOwner(uid)
    const marker = (await getDocFromServer(manifest(uid))).data()
    const snap = await getDocFromServer(root)
    const data = snap.data() || {}
    active = null
    if (marker && marker.phase !== 'legacy') {
      if (marker.phase !== 'active' || !safeId(marker.run))
        throw Error('Maintenance')
      active = marker.run
      await Promise.all(
        splitKeys.map(async (key) => {
          if (only && only !== key) return
          const list = await getDocsFromServer(bucket(uid, marker.run, key))
          data[key] = unpack(key, list.docs)
        }),
      )
    }
    const end = (await getDocFromServer(manifest(uid))).data()
    assertOwner(uid)
    if (!same(marker, end)) throw Error('Migration in progress')
    return data
  }
  async function write(uid, key, before, after) {
    assertOwner(uid)
    if (!active || !splitKeys.includes(key)) return false
    const prior = checkRows(key, before),
      next = checkRows(key, after)
    const ids = Array.from(new Set([...prior.keys(), ...next.keys()])).filter(
      (id) => !same(prior.get(id), next.get(id)),
    )
    if (ids.length > 400) throw Error('Split large changes')
    if (!ids.length) return true
    const refs = ids.map((id) => doc(bucket(uid, active, key), id))
    await runTransaction(db, async (tx) => {
      const [meta, ...docs] = await Promise.all(
        [manifest(uid), ...refs].map((ref) => tx.get(ref)),
      )
      assertOwner(uid)
      if (meta.data()?.phase !== 'active' || meta.data()?.run !== active)
        throw Error('Migration changed')
      docs.forEach((d, i) => {
        const id = ids[i],
          row = next.get(id)
        if (!same(d.data()?.row, prior.get(id))) throw Error('Record changed')
        if (!row) tx.delete(refs[i])
        else tx.set(refs[i], { row, rank: d.data()?.rank ?? Date.now() })
      })
    })
    return true
  }
  async function recover(uid, sections, rows) {
    assertOwner(uid)
    const user = doc(db, 'users', uid),
      journal = collection(user, 'records')
    if (rows.length > 400 || !(await getDocsFromServer(journal)).empty)
      throw Error('Restore conflict')
    await runTransaction(db, async (tx) => {
      const refs = rows.map((r) => doc(journal, r.id))
      const [schema, snap, ...existing] = await Promise.all(
        [manifest(uid), user, ...refs].map((ref) => tx.get(ref)),
      )
      assertOwner(uid)
      if (
        schema.exists() ||
        existing.some((s) => s.exists()) ||
        Object.keys(snap.data() || {}).some((key) => key !== 'updatedAt')
      )
        throw Error('Restore conflict')
      tx.set(
        user,
        { ...sections, updatedAt: api.serverTimestamp() },
        { merge: true },
      )
      rows.forEach(({ id, ...row }, i) => tx.set(refs[i], row))
    })
  }
  return { read, write, recover }
}
