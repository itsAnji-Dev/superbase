export const sections = {
  tasks: 'tasks',
  money: 'entries',
  investEarnings: 'logs',
  assets: 'assets',
  collections: 'items',
  portfolio: 'projects',
}
export const kinds = ['Goal', 'Event', 'Liability']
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
    (r.kind !== 'Goal' || r.value <= 100) &&
    (r.kind !== 'Event' || r.value === 0)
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
  const assets = (data.assets?.assets || []).reduce(
    (s, a) => s + (Number(a.predictedValue) || 0),
    0,
  )
  const debt = data.records?.reduce(
    (s, r) => s + (r.kind === 'Liability' ? r.value : 0),
    0,
  )
  return {
    months,
    cash,
    assets,
    debt,
    net: debt == null ? null : cash + assets - debt,
  }
}
