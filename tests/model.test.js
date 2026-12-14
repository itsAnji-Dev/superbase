import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, same, valid } from '../model.js'
test('year boundary and net worth exclude P&L', () => {
  const result = summarize(
    {
      money: {
        entries: [
          { type: 'income', amount: 140, ts: '2025-12-15' },
          { type: 'expense', amount: 30, ts: '2026-01-15' },
        ],
      },
      assets: { assets: [{ predictedValue: 400 }] },
      records: [
        { kind: 'Liability', value: 150 },
        { kind: 'Goal', value: 80 },
      ],
      investEarnings: { inr: 100 },
    },
    new Date(2026, 0, 30),
  )
  assert.equal(result.net, 360)
  assert.equal(result.months[4].income, 140)
  assert.equal(result.months[5].expense, 30)
})
test('denied records are not treated as zero debt', () =>
  assert.equal(summarize({ records: null }).net, null))
test('comparison ignores map order but detects changed array', () => {
  assert(same({ a: 1, b: 2 }, { b: 2, a: 1 }))
  assert(!same([{ x: 1 }], [{ x: 2 }]))
  assert(!same(undefined, {}))
})
test('validate calendar dates, kind and quantities', () => {
  const r = { title: 'Read', date: '2028-02-29', kind: 'Goal', value: 30 }
  assert(valid(r))
  for (const bad of [
    { title: ' ' },
    { value: 101 },
    { value: NaN },
    { date: '2027-02-29' },
    { kind: 'Task' },
  ])
    assert(!valid({ ...r, ...bad }))
})
