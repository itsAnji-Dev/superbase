import { types, validValue } from './modules.js'
export const sections = {
  tasks: 'tasks',
  money: 'entries',
  investEarnings: 'logs',
  assets: 'assets',
  collections: 'items',
  portfolio: 'projects',
}
export const kinds = Object.keys(types)
export function same(a, b) {
  if (a === b) return true
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  )
}
export function valid(r) {
  return (
    r &&
    kinds.includes(r.kind) &&
    typeof r.title === 'string' &&
    r.title.trim().length > 0 &&
    r.title.length <= 100 &&
    typeof r.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
    Number.isFinite(Date.parse(r.date)) &&
    new Date(r.date).toISOString().slice(0, 10) === r.date &&
    Number.isFinite(r.value) &&
    r.value >= 0 &&
    r.value < 1e13 &&
    validValue(r)
  )
}
export function monthKey(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
}
export function summarize(data, now = new Date()) {
  const months = Array.from({ length: 6 }, (_, i) => ({
    key: monthKey(new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)),
    income: 0,
    expense: 0,
  }))
  let cash = 0
  for (const entry of data.money?.entries || []) {
    const n = Number(entry.amount)
    if (!Number.isFinite(n) || !['expense', 'income'].includes(entry.type))
      continue
    cash += entry.type === 'expense' ? -n : n
    const m = months.find((m) => m.key === monthKey(new Date(entry.ts)))
    if (m) m[entry.type] += n
  }
  const assets = data.blocked?.includes('assets')
    ? null
    : (data.assets?.assets || []).reduce(
        (s, a) => s + (Number(a.predictedValue) || 0),
        0,
      )
  const debt = data.records?.reduce(
    (s, r) => s + (r.kind === 'Liability' ? r.value : 0),
    0,
  )
  return {
    months,
    cash: data.blocked?.includes('money') ? null : cash,
    assets,
    debt,
    net:
      debt == null || assets == null || data.blocked?.includes('money')
        ? null
        : cash + assets - debt,
  }
}

// Older releases used epoch milliseconds or Firestore Timestamp values.
// Derive a display date without changing the stored field or its type.
export function displayDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))
    return value
  let ms
  if (typeof value === 'number') ms = value
  else if (typeof value === 'string' && /^\d{10,13}$/.test(value))
    ms = Number(value)
  else if (Number.isFinite(value?.seconds)) ms = value.seconds * 1000
  if (!Number.isFinite(ms)) return ''
  const date = new Date(Math.abs(ms) < 1e11 ? ms * 1000 : ms)
  return Number.isFinite(date.valueOf()) ? date.toISOString() : ''
}
// Compare legacy task lists and current lists in the same shape. Reads never write.
export function taskSection(value) {
  if (value === undefined || Array.isArray(value?.tasks)) return value
  if (
    value === null ||
    (value?.constructor === Object && Object.keys(value).length === 0)
  )
    return { tasks: [] }
  if (Array.isArray(value)) return { tasks: value }
  if (typeof value === 'string') {
    try {
      const decoded = JSON.parse(value)
      if (Array.isArray(decoded)) return { tasks: decoded }
      if (Array.isArray(decoded?.tasks)) return decoded
    } catch {}
  }
  return value
}
function shape(value) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'list'
  if (typeof value === 'object') return 'map'
  return typeof value
}
export function workspaceData(source) {
  const data = { records: source.records, blocked: [] }
  for (const [name, field] of Object.entries(sections)) {
    const section = name === 'tasks' ? taskSection(source[name]) : source[name]
    if (section === undefined) continue
    const rows = section?.[field]
    if (
      !Array.isArray(rows) ||
      rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r))
    ) {
      data.blocked.push(name)
      if (name === 'tasks')
        data.taskIssue = Array.isArray(rows)
          ? 'invalid list item'
          : shape(section) + ' / ' + shape(rows)
      continue
    }
    try {
      data[name] = structuredClone(section)
    } catch {
      if (name === 'tasks') data.taskIssue = 'unsupported value'
      data.blocked.push(name)
    }
  }
  return data
}
