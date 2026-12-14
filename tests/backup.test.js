import assert from 'node:assert/strict'
import test from 'node:test'
import { validateBackup, encryptBackup, decodeBackup } from '../backup.js'
const file = {
  version: 3,
  owner: 'example',
  data: {
    records: [],
    tasks: {
      tasks: [
        { id: 'task', title: 'Example', priority: 'Normal', done: false },
      ],
    },
  },
}
test('encrypted backup round trip and authenticated tamper detection', async () => {
  const pass = crypto.randomUUID()
  const bytes = await encryptBackup(file, pass)
  assert.deepEqual(await decodeBackup(bytes, pass), file)
  assert.notDeepEqual(await encryptBackup(file, pass), bytes)
  await assert.rejects(decodeBackup(bytes, crypto.randomUUID()))
  bytes[40] ^= 1
  await assert.rejects(decodeBackup(bytes, pass))
  await assert.rejects(encryptBackup(file, 'short'))
})
test('reject another owner, unknown fields and invalid legacy rows', () => {
  assert.deepEqual(validateBackup(file, 'example'), file.data)
  assert.throws(() => validateBackup(file, 'another'))
  for (const bad of [
    { other: 1 },
    { tasks: { tasks: [null] } },
    { money: { entries: [{}] } },
    { assets: { assets: [{ id: 'x' }] } },
    { investEarnings: { logs: [] } },
  ]) {
    assert.throws(() =>
      validateBackup({ ...file, data: { ...file.data, ...bad } }, 'example'),
    )
  }
})
