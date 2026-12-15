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
const browser = await chromium.launch()
try {
  await isolation(browser, base)
  const zoomed = await browser.newPage({
    viewport: { width: 825, height: 568 },
    reducedMotion: 'reduce',
  })
  await zoomed.route('https://**', (r) => r.abort())
  await zoomed.goto(base)
  await zoomed.click('#demo')
  await zoomed.waitForSelector('#home')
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
    await p.click('#demo')
    await p.waitForSelector('#home')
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
