import { isolation } from './isolation.js'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = createServer(async (req, res) => {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1)
  if (!/^[a-z0-9.-]+$/.test(file)) {
    res.writeHead(400).end()
    return
  }
  try {
    const body = await readFile('dist/' + file)
    res.setHeader(
      'Content-Type',
      {
        html: 'text/html',
        js: 'text/javascript',
        css: 'text/css',
        json: 'application/json',
        svg: 'image/svg+xml',
      }[file.split('.').pop()] + '; charset=utf-8',
    )
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + '/'
async function openDemo(page) {
  // With the identity provider offline, the retry panel changes the gate's layout.
  // Wait for that transition, then observe the navigation triggered by launchDemoMode.
  await page.waitForFunction(
    () => document.querySelector('#status').textContent !== 'Checking session…',
    null,
    { timeout: 15000 },
  )
  await Promise.all([
    page.waitForEvent('domcontentloaded', { timeout: 15000 }),
    page.click('#demo'),
  ])
  await page.waitForSelector('#home', { timeout: 15000 })
}
const browser = await chromium.launch()
try {
  await isolation(browser, base)
  const zoomed = await browser.newPage({
    viewport: { width: 825, height: 568 },
    reducedMotion: 'reduce',
  })
  await zoomed.route('https://**', (r) => r.abort())
  await zoomed.goto(base)
  await openDemo(zoomed)
  assert(
    await zoomed.evaluate(
      () =>
        document.querySelector('#scrollHint').getBoundingClientRect().bottom <
        document.querySelector('nav').getBoundingClientRect().top,
    ),
  )
  await zoomed.click('#menu')
  assert(
    await zoomed.evaluate(
      () =>
        document.querySelector('#chapters a:last-child').getBoundingClientRect()
          .bottom <= innerHeight,
    ),
  )
  await zoomed.click('#chapters a:last-child')
  await zoomed.waitForFunction(
    () => document.querySelector('#scrollmeter').value > 0.8,
  )
  await zoomed.close()
  for (const width of [1280, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
    })
    await context.route('https://**', (r) => r.abort())
    const p = await context.newPage()
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('dialog', (d) => d.accept())
    p.setDefaultTimeout(4500)
    await p.goto(base)
    await p.evaluate(() => {
      localStorage.setItem('myhub_tasks_v1', 'legacy')
      localStorage.setItem('transactions', '[{"amount":400}]')
    })
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    const snap = async (name) => {
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + name + width + '.png',
          fullPage: true,
        })
    }
    await snap('gate')
    await openDemo(p)
    assert.equal(await p.locator('.chapter').count(), 9)
    assert.equal(await p.locator('#ink').isVisible(), true)
    assert(
      await p.evaluate(() => {
        const ink = document.querySelector('#ink')
        return (
          document.documentElement.classList.contains('inside') &&
          ink
            .getContext('2d')
            .getImageData(0, 0, ink.width, ink.height)
            .data.some((v) => v !== 0)
        )
      }),
      'Offline fallback must actually draw the character',
    )
    assert.equal(
      await p
        .locator('.chapter .card')
        .first()
        .evaluate((el) => getComputedStyle(el).position),
      'relative',
    )
    await p.click('#menu')
    assert.equal(await p.locator('#chapters a').count(), 11)
    await p.keyboard.press('Escape')
    await p.click('#worth .grip')
    assert.equal(
      await p.locator('.grid article:last-child').getAttribute('id'),
      'worth',
    )
    await p.click('#compact')
    assert(await p.locator('html.compact').count())
    await p.click('#compact')
    await p.getByText('Net-worth history', { exact: true }).click()
    await p.waitForSelector('#panel')
    await p.click('#close')
    assert.equal(await p.textContent('#net'), '₹0')
    await p.click('#add')
    await p.selectOption('#content select', 'Liability')
    await p.fill('#content input[type=text]', '<img src=x> Loan')
    await p.fill('#content input[type=number]', '450')
    await p.click('#content .primary')
    await p.waitForSelector('#panel', { state: 'hidden' })
    assert.equal(await p.textContent('#net'), '-₹450')
    assert.equal(await p.locator('#worth .stats b').count(), 3)
    assert.equal(await p.locator('#upcoming img').count(), 0)
    await p.click('#upcoming button')
    await p.fill('#content input[type=number]', '350')
    await p.click('#content .primary')
    await p.waitForSelector('#panel', { state: 'hidden' })
    await context.setOffline(true)
    await p.goto(base + 'tasks.html')
    await p.fill('#task-input', 'Review budget')
    await p.click('#task-form button')
    await p.waitForSelector('[data-toggle-id]')
    await p.click('.task-row .edit')
    await p.selectOption('#task-priority', 'High')
    await p.fill('#task-input', 'Review budget now')
    await p.click('#save-task')
    await p.getByText('Review budget now', { exact: true }).waitFor()
    assert.equal(await p.textContent('.priority'), 'High')
    await p.click('.toggle')
    await p.waitForSelector('.finished')
    assert.equal(await p.textContent('#tasks-progress-chip'), '1 of 1 complete')
    await p.getByRole('button', { name: 'Open', exact: true }).click()
    assert.equal(await p.locator('.task-row').count(), 0)
    await p.getByRole('button', { name: 'Done', exact: true }).click()
    await p.fill('#task-query', 'unmatched')
    assert.equal(await p.locator('.task-row').count(), 0)
    await p.fill('#task-query', 'budget')
    await p.selectOption('#task-sort', 'Priority')
    await p.click('.toggle')
    await p.waitForFunction(
      () =>
        document.querySelector('#tasks-progress-chip').textContent ===
        '0 of 1 complete',
    )
    await p.reload()
    await p.waitForSelector('.task-row')
    assert.equal(await p.textContent('.task-title'), 'Review budget now')
    await p.click('#settings-trigger')
    await p.waitForSelector('.settings-popover-card')
    await p.keyboard.press('Escape')
    assert(!(await p.isVisible('.settings-popover-card')))
    await p.goto(base)
    await p.waitForSelector('#todos button')
    assert.equal(await p.textContent('#net'), '-₹350')
    await snap('home')
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    await p.click('#todos button')
    await p.click('#find')
    await p.fill('#content input', 'review budget')
    assert.equal(await p.locator('#content .line').count(), 1)
    await p.click('#close')
    await p.click('#privacy')
    assert(!(await p.isVisible('#net')))
    await p.click('#privacy')
    await p.click('#upcoming button')
    await p.getByText('Delete', { exact: true }).click()
    await p.waitForSelector('#panel', { state: 'hidden' })
    assert.equal(await p.textContent('#net'), '₹0')
    for (const page of [
      'money',
      'assets',
      'invest',
      'collections',
      'portfolio',
      'immersive',
    ]) {
      await p.goto(base + page + '.html')
      await p.waitForSelector('.demo-label')
      assert.equal(await p.locator('nav a').count(), 8)
      assert.equal(
        await p.locator('nav a[aria-current]').getAttribute('href'),
        './' + page + '.html',
      )
      assert.equal(
        await p.locator('.brand').getAttribute('href'),
        './index.html',
      )
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
      if (page === 'assets' || page === 'invest') {
        const asset = page === 'assets'
        await p.click(asset ? '#btn-open-add-asset' : '#btn-update-inr')
        await p.waitForSelector(asset ? '#asset-modal' : '#update-modal')
        await p.click(asset ? '#close-asset-modal' : '#close-update-modal')
      }
      if (page === 'collections') {
        await p.fill('#col-name', 'Demo book')
        await p.click('#col-form button')
        await p.waitForSelector('.shelf-item-card')
      }
      if (page === 'portfolio') {
        await p.click('#btn-open-proj-modal')
        await p.fill('#proj-title', 'Demo project')
        await p.fill('#proj-stack', 'JS')
        await p.click('#proj-form button[type=submit]')
        await p.waitForSelector('.project-glass-card')
      }
      if (page === 'immersive') {
        const first = await p.textContent('#env-btn')
        await p.click('#env-btn')
        assert.notEqual(await p.textContent('#env-btn'), first)
      }
      if (page === 'money') {
        await p.click('#btn-add-income')
        await p.fill('#tx-amount', '1250')
        await p.click('#tx-submit-btn')
        await p.waitForFunction(
          () =>
            JSON.parse(localStorage.getItem('lh-sandbox-v3')).money.entries
              .length === 1,
        )
      }
      await p.waitForTimeout(100)
      console.log(
        width,
        page,
        await p.evaluate(() => document.body.scrollWidth),
      )
    }
    await p.goto(base)
    await p.waitForSelector('#home')
    assert.equal(await p.textContent('#net'), '₹1,250')
    await (await import('./workspaces.js')).exercise(p)
    await snap('workspace')
    await p.click('#analytics summary')
    await p.locator('.network input').press('ArrowRight')
    assert.equal(await p.locator('.network input').inputValue(), '24')
    await p.click('#settings')
    const download = p.waitForEvent('download')
    const pass = crypto.randomUUID()
    if (width === 390) {
      await p.getByLabel('Backup or restore passphrase').fill(pass)
      await p.getByLabel('Repeat for encrypted export').fill(pass)
      await p.getByText('Encrypted backup', { exact: true }).click()
    } else await p.getByText('Export JSON backup').click()
    const file = await (await download).path()
    await p.click('#close')
    await p.getByText('Net-worth history', { exact: true }).click()
    if (width === 390) await p.locator('#panel input[type=password]').fill(pass)
    await p.setInputFiles('#panel input[type=file]', file)
    await p.waitForSelector('#panel .plot circle')
    assert.equal(await p.locator('#panel .plot circle').count(), 2)
    await p.click('#close')
    await p.click('#settings')
    await p.evaluate(() => localStorage.removeItem('lh-sandbox-v3'))
    if (width === 390)
      await p.getByLabel('Backup or restore passphrase').fill(pass)
    await p.setInputFiles('input[type=file]', file)
    await p.waitForSelector('#panel', { state: 'hidden' })
    await p.waitForSelector('#home')
    assert.equal(await p.textContent('#net'), '₹1,250')
    await p.click('#exit')
    await p.waitForSelector('#demo')
    assert.equal(
      await p.evaluate(() => localStorage.getItem('myhub_tasks_v1')),
      'legacy',
    )
    assert.deepEqual(errors, [])
    await context.close()
  }
} finally {
  await browser.close()
  server.close()
}
