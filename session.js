import { sections, valid, same } from './model.js'
const flag = 'lh-demo-tab-v3',
  demoKey = 'lh-sandbox-v3'
export const isDemoMode = () => sessionStorage.getItem(flag) === 'yes'
export function launchDemoMode() {
  sessionStorage.setItem(flag, 'yes')
  location.reload()
}
let owner,
  cloud,
  baseline,
  busy = false,
  demo = false
const sandbox = () =>
  JSON.parse(localStorage.getItem(demoKey) || '{"records":[]}')
function check() {
  if (
    !owner ||
    (demo ? !isDemoMode() : isDemoMode() || cloud.current() !== owner)
  )
    throw Error('Session expired')
}
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
addEventListener('pagehide', () => {
  document.documentElement.hidden = true
})
export async function signOutUser() {
  if (busy) throw Error('Save pending')
  if (isDemoMode()) sessionStorage.removeItem(flag)
  else await (cloud || (await import('./firebase-sync.js'))).logout()
  owner = null
  document.body.replaceChildren()
}
export async function openSession(modulePage = false) {
  try {
    let data
    if (isDemoMode()) {
      demo = true
      owner = 'demo:local'
      data = sandbox()
    } else {
      cloud = await import('./firebase-sync.js')
      owner = await cloud.identify()
      if (owner === 'demo:local') throw Error('Reserved identity')
      if (!owner) {
        if (modulePage) {
          location.replace('./index.html')
          return new Promise(() => {})
        }
        return null
      }
      data = await cloud.load(
        owner,
        modulePage
          ? location.pathname.split('/').pop().replace('.html', '')
          : false,
      )
    }
    check()
    for (const [key, field] of Object.entries(sections)) {
      if (data[key] !== undefined && !Array.isArray(data[key]?.[field]))
        throw Error('Invalid section')
    }
    if (data.records && !data.records.every(valid)) data.records = null
    baseline = structuredClone(data)
    return data
  } catch (e) {
    if (modulePage) {
      document.body.textContent =
        'Cannot open workspace. Check your connection. '
      const a = document.createElement('a')
      a.href = './index.html'
      a.textContent = 'Return home'
      document.body.append(a)
    }
    throw e
  }
}
function payload(row) {
  if (!row) return
  const { id, ...rest } = row
  return rest
}
async function write(key, next, id) {
  check()
  if (busy) throw Error('Busy')
  busy = true
  document.body.inert = true
  try {
    const before = id
      ? payload(baseline.records.find((r) => r.id === id))
      : baseline[key]
    const after = structuredClone(next)
    const apply = (data) => {
      if (!id) data[key] = after
      else {
        data.records = data.records.filter((r) => r.id !== id)
        if (after) data.records.push({ ...after, id })
      }
    }
    if (isDemoMode()) {
      const data = sandbox()
      if (
        !same(
          before,
          id ? payload(data.records.find((r) => r.id === id)) : data[key],
        )
      )
        throw Error('Conflict')
      apply(data)
      localStorage.setItem(demoKey, JSON.stringify(data))
    } else await cloud.change(owner, key, before, after, id)
    check()
    apply(baseline)
    return structuredClone(baseline)
  } finally {
    busy = false
    document.body.inert = false
  }
}
export async function saveSection(key, data) {
  try {
    if (!Object.hasOwn(sections, key) || !Array.isArray(data[sections[key]]))
      throw Error('Invalid section')
    return await write(key, data)
  } catch (e) {
    alert(
      'Save failed. Check connectivity, available space or changes on another device. Reloading the last saved version.',
    )
    location.reload()
    throw e
  }
}
export async function saveRecord(id, row) {
  if (
    !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
    !baseline.records ||
    (row !== null && !valid(row))
  )
    throw Error('Invalid record')
  return write('records', row, id)
}
export function backup() {
  check()
  if (!baseline.records) throw Error('Incomplete')
  const data = { records: baseline.records }
  for (const key of Object.keys(sections))
    if (baseline[key]) data[key] = baseline[key]
  return { version: 3, owner, exportedAt: new Date().toISOString(), data }
}
export async function restore(file) {
  check()
  if (
    file.version !== 3 ||
    file.owner !== owner ||
    !Array.isArray(file.data?.records) ||
    !file.data.records.every(valid)
  )
    throw Error('Invalid backup')
  for (const [key, field] of Object.entries(sections))
    if (key in file.data && !Array.isArray(file.data[key]?.[field]))
      throw Error('Invalid section')
  const rows = file.data.records
  if (
    rows.some(
      (r) => !/^[-a-zA-Z0-9_]{1,80}$/.test(r.id) || Object.keys(r).length !== 5,
    ) ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    throw Error('Invalid IDs')
  if (!isDemoMode()) {
    if (rows.length > 400 || !baseline.records || baseline.records.length)
      throw Error('Invalid destination')
    const initial = {}
    for (const key of Object.keys(sections)) {
      if (baseline[key] !== undefined) throw Error('Workspace not empty')
      if (file.data[key]) initial[key] = file.data[key]
    }
    if (
      !confirm(
        'Restore this account backup to the empty workspace? Only use your own trusted export.',
      )
    )
      return
    busy = true
    document.body.inert = true
    try {
      await cloud.recover(owner, initial, rows)
    } finally {
      busy = false
      document.body.inert = false
    }
    location.reload()
    return
  }
  if (
    Object.keys(sandbox()).some(
      (k) => k !== 'records' || sandbox().records.length,
    )
  )
    throw Error('Sandbox must be empty')
  localStorage.setItem(demoKey, JSON.stringify(file.data))
  location.reload()
}
