import assert from 'node:assert/strict'
import test from 'node:test'
import { monthlyBudget, activity, renewal, report } from '../modules.js'
import { valid } from '../model.js'
const date = '2026-02-01'
test('budgets include unallocated spending and ignore income', () => {
  const data = {
    records: [{ kind: 'Budget', title: 'Bills', value: 200, date }],
    money: {
      entries: [
        { type: 'expense', amount: 30, category: 'Food', ts: '2026-02-02' },
        { type: 'expense', amount: 60, category: 'Bills', ts: '2026-02-10' },
        { type: 'income', amount: 100, ts: '2026-02-03' },
        { type: 'expense', amount: 50, ts: '2026-03-15' },
      ],
    },
  }
  assert.deepEqual(monthlyBudget(data, '2026-02'), [
    { title: 'Bills', budget: 200, spent: 60 },
    { title: 'Food', budget: 0, spent: 30 },
  ])
  assert.equal(report('Budgets', data, date, '2026-02').metrics[2][1], '₹110')
})
test('month-end subscriptions keep the original billing day', () => {
  const row = { kind: 'Monthly subscription', date: '2025-01-31' }
  assert.equal(renewal(row, '2025-02-01'), '2025-02-28')
  assert.equal(renewal(row, '2025-03-01'), '2025-03-31')
  assert.equal(
    renewal({ kind: 'Annual subscription', date: '2024-02-29' }, '2026-03-01'),
    '2027-02-28',
  )
})
test('streaks deduplicate by day across a year boundary', () => {
  const rows = ['2025-12-31', '2025-12-31', '2026-01-01'].map((date) => ({
    date,
    title: 'Walk',
  }))
  assert.equal(activity(rows, '2026-01-02')[0].streak, 2)
  assert.equal(activity(rows, '2026-01-03')[0].streak, 0)
})
test('reject wrong units and unrecognized categories', () => {
  for (const [kind, value] of [
    ['Security lab', 1441],
    ['Application', 5],
    ['Budget', 100],
    ['Monthly subscription', 0],
    ['Check-in', 2],
  ])
    assert(!valid({ kind, title: 'Unknown', date, value }))
})
