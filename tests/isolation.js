import assert from 'node:assert/strict'
// Simulate identity changes while a read is in flight. No external connections.
export async function isolation(browser, base) {
  const c = await browser.newContext({ serviceWorkers: 'block' })
  await c.route('https://**', (r) => r.abort())
  await c.route('**/firebase-sync.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `
    let uid='alpha'
    export const current=()=>uid
    export const identify=async()=>uid
    export async function load(){
      if(location.hash==='#older')return {tasks:{tasks:[{id:'a',title:'Legacy',due:1735776000000}]},assets:{assets:[null]},money:{entries:[{ts:{seconds:1735776000},amount:125,type:'expense',note:'Legacy payment'}]},records:[]}
      if(location.hash==='#race')uid='beta'
      if(location.hash==='#blocked'&&!sessionStorage.getItem('retried')){
        sessionStorage.setItem('retried','1')
        throw Object.assign(new Error('Network unavailable'),{code:'unavailable'})
      }
      return {tasks:{tasks:[{id:'1',title:'Account A'}]},records:[]}
    }
    export function change(){window.uploaded=true}
    window.switchAccount=()=>uid='beta'
  `,
    }),
  )
  const p = await c.newPage()
  p.setDefaultTimeout(4500)
  await p.goto(base + '#blocked')
  await p.waitForSelector('#retry')
  assert.match(await p.textContent('#status'), /Firestore is unreachable/)
  assert(!(await p.isVisible('#google')))
  await p.click('#retry')
  await p.waitForSelector('#home')
  await p.goto(base + 'index.html#older')
  await p.waitForSelector('#home')
  assert.match(await p.textContent('#recent'), /Legacy payment/)
  assert.match(await p.textContent('#warning'), /assets/)
  assert.equal(await p.textContent('#net'), 'Unavailable')
  await p.goto(base + '#race')
  await p.waitForSelector('#disconnect')
  assert(!(await p.isVisible('#home')))
  assert(!(await p.getByText('Account A').count()))
  await p.goto(base + 'index.html')
  await p.waitForSelector('#home')
  const result = await p.evaluate(async () => {
    const { restore, saveRecord } = await import('./session.js')
    let blocked = 0
    try {
      await restore({ version: 3, owner: 'beta', data: { records: [] } })
    } catch {
      blocked++
    }
    window.switchAccount()
    try {
      await saveRecord('id', {
        kind: 'Goal',
        date: '2026-01-01',
        value: 0,
        title: 'test',
      })
    } catch {
      blocked++
    }
    return [blocked, !!window.uploaded, localStorage.getItem('myhub_tasks_v1')]
  })
  assert.deepEqual(result, [2, false, null])
  await c.close()
}
