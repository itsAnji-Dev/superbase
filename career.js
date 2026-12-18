// Only the account-specific local namespace can seed the first cloud save.
const tag = /^[A-F0-9]{10}$/
const number = (x) => (Number.isSafeInteger(x) && x >= 0 && x < 1e12 ? x : 0)
const callsign = (x) =>
  typeof x === 'string' && /^[a-zA-Z0-9_ -]{1,16}$/.test(x) ? x : ''
export function contacts(friends, blocked) {
  const denied = [
    ...new Set(
      (Array.isArray(blocked) ? blocked : []).filter(
        (x) => typeof x === 'string' && tag.test(x),
      ),
    ),
  ].slice(0, 64)
  const entries = Object.entries(friends || {})
    .filter(([key]) => tag.test(key) && !denied.includes(key))
    .slice(0, 32)
  return {
    friends: Object.fromEntries(
      entries.map(([id, name]) => [id, callsign(name) || id]),
    ),
    blocked: denied,
  }
}
function record(row) {
  if (
    !['Victory', 'Draw', 'Defeat'].includes(row?.outcome) ||
    typeof row.label !== 'string'
  )
    throw Error('Invalid match')
  const { outcome, kills, deaths, pts, label } = row
  return {
    outcome,
    kills: number(kills),
    deaths: number(deaths),
    pts: number(pts),
    label: label.slice(0, 70),
  }
}
export function cleanProfile(data) {
  if (data?.v !== 1 || !callsign(data.name) || !Array.isArray(data.history))
    throw Error('Unsupported game profile')
  const { name, kit, xp, matches, wins, kills, deaths, history } = data
  return {
    v: 1,
    name,
    kit: kit === 1 ? 1 : 0,
    xp: number(xp),
    matches: number(matches),
    wins: number(wins),
    kills: number(kills),
    deaths: number(deaths),
    history: history.slice(0, 20).map(record),
    ...contacts(data.friends, data.blocked),
  }
}
export function seedCareer(storage, key, name, kit) {
  if (!/^relay:[a-f0-9]{24}$/.test(key)) throw Error('Missing account')
  return cachedCareer(storage, key, name, kit)
}
export function guestPreview(storage) {
  return cachedCareer(storage, 'relay:guest', 'Guest', 0)
}
function cachedCareer(storage, key, name, kit) {
  const list = JSON.parse(storage.getItem(key + ':history') || '[]')
  const roster = JSON.parse(storage.getItem(key + ':contacts') || '{}')
  const history = list.slice(0, 20).map(record)
  const total = (prop) => history.reduce((n, r) => n + r[prop], 0)
  return cleanProfile({
    v: 1,
    name,
    kit,
    xp: Number(storage.getItem(key)),
    matches: history.length,
    wins: history.filter((x) => x.outcome === 'Victory').length,
    kills: total('kills'),
    deaths: total('deaths'),
    history,
    friends: roster.names,
    blocked: roster.blocked,
  })
}
export function applyChange(data, op) {
  const p = cleanProfile(data)
  if (op.type === 'result') {
    const row = record(op.row)
    p.matches++
    p.wins += Number(row.outcome === 'Victory')
    p.kills += row.kills
    p.deaths += row.deaths
    p.xp += row.pts
    p.history = [row, ...p.history].slice(0, 20)
  } else if (op.type === 'guest') {
    const guest = cleanProfile(op.data)
    for (const field of ['xp', 'matches', 'wins', 'kills', 'deaths'])
      p[field] += guest[field]
    p.history = [...p.history, ...guest.history].slice(0, 20)
    // Preserve existing contacts and leave a slot for confirming a new request.
    for (const [id, name] of Object.entries(guest.friends)) {
      if (Object.keys(p.friends).length >= 31) break
      if (id !== op.self && !(id in p.friends) && !p.blocked.includes(id))
        p.friends[id] = name
    }
  } else if (op.type === 'social') {
    for (const key of op.remove) delete p.friends[key]
    Object.assign(p.friends, op.add)
    p.blocked.push(...op.block)
    if (Object.keys(p.friends).length > 32) throw Error('Friend list full')
  } else if (op.type === 'kit') p.kit = op.value
  else if (op.type === 'name') p.name = op.value
  else throw Error('Unknown change')
  return cleanProfile(p)
}
export function rosterChange(before, after) {
  const left = contacts(before.names, before.blocked),
    right = contacts(after.names, after.blocked)
  const remove = Object.keys(left.friends).filter(
    (id) => !(id in right.friends),
  )
  const add = Object.fromEntries(
    Object.entries(right.friends).filter(
      ([key, name]) => left.friends[key] !== name,
    ),
  )
  const block = right.blocked.filter((t) => !left.blocked.includes(t))
  if (remove.length || Object.keys(add).length || block.length)
    return { type: 'social', remove, add, block }
}
// A replay after a lost response must not count the same match twice.
export function arenaStore(api, db, uid, current) {
  const ref = api.doc(db, 'users', uid, 'arena', 'profile')
  const guard = () => {
    if (!uid || uid !== current()) throw Error('Session expired')
  }
  return async (seed, change) => {
    guard()
    const data = await api.runTransaction(db, async (tx) => {
      guard()
      const snap = await tx.get(ref)
      let profile = cleanProfile(snap.exists() ? snap.data() : seed)
      let write = !snap.exists()
      if (change) {
        const token = ['guest', 'result'].includes(change.type)
          ? api.doc(ref, 'rounds', change.id)
          : null
        if (!token || !(await tx.get(token)).exists()) {
          profile = applyChange(profile, change)
          if (token) tx.set(token, { savedAt: api.serverTimestamp() })
          write = true
        }
      }
      guard()
      if (write) tx.set(ref, { ...profile, updatedAt: api.serverTimestamp() })
      return profile
    })
    guard()
    return data
  }
}
// Operations are account-scoped and removed only after Firestore acknowledges them.
export function pendingCareer(storage, key, save, onChange) {
  const prefix = key + ':outbox:'
  let running,
    closed = false,
    seed,
    view,
    last
  const unsaved = new Map()
  const read = () =>
    [...Object.keys(storage), ...unsaved.keys()]
      .filter((k) => k.startsWith(prefix))
      .sort()
      .map((k) => [k, unsaved.get(k) || JSON.parse(storage.getItem(k))])
  async function drain() {
    let next
    do {
      const [id, change] = read()[0] || []
      next = await save(seed, change)
      if (closed) return
      if (id && !unsaved.delete(id)) storage.removeItem(id)
      last = next
    } while (read().length)
    view = last
    onChange(view, 'saved')
  }
  function flush() {
    if (closed) return
    if (!running) {
      onChange(view, 'saving')
      running = drain()
        .catch((err) => {
          if (!closed) onChange(view, 'pending', err)
          if (!view) throw err
        })
        .finally(() => {
          running = null
        })
    }
    return running
  }
  let seq = 0
  return {
    async open(data) {
      seed = data
      await flush()
      return view
    },
    change(op) {
      if (closed || !op || !view) return
      view = applyChange(view, op)
      const id =
        prefix +
        Date.now() +
        '-' +
        String(++seq).padStart(6, '0') +
        '-' +
        crypto.randomUUID()
      try {
        storage.setItem(id, JSON.stringify(op))
      } catch {
        unsaved.set(id, op)
      }
      onChange(view, 'saving')
      flush()
    },
    flush,
    close() {
      closed = true
    },
  }
}
