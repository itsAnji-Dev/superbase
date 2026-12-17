import { encryptBackup, decodeBackup } from './backup.js'
import {
  openSession,
  launchDemoMode,
  isDemoMode,
  signOutUser,
  saveRecord,
  saveSection,
  backup,
  restore,
} from './session.js'
import { summarize, kinds, monthKey, displayDate } from './model.js'
import { scene } from './valley.js'
import { story } from './story.js'
import { orbit } from './orbit.js'
const $ = (s) => document.querySelector(s)
const make = (tag, text, parent) => {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  parent.append(node)
  return node
}
const button = (parent, label, click) => {
  const b = make('button', label, parent)
  b.type = 'button'
  b.onclick = click
  return b
}
import {
  groups,
  types,
  recorded,
  appointments,
  money,
  displayValue,
  categories,
  stages,
  minuteKinds,
  renewal,
} from './modules.js'
import { workspace } from './workspaces.js'
const now = new Date(),
  today = monthKey(now) + '-' + String(now.getDate()).padStart(2, '0')
const routes = {
  Tasks: 'tasks',
  Money: 'money',
  Investments: 'invest',
  Assets: 'assets',
  Collections: 'collections',
  Portfolio: 'portfolio',
  'Hat Guy ↗': 'immersive',
  'Gaming Arena': 'game',
}
const root = document.documentElement
const content = $('#content'),
  panel = $('#panel')
let data,
  selected = 5
const widgets = ['flow', 'focus', 'plans', 'history', 'workspace']
const spaces = workspace({
  make,
  button,
  line,
  edit,
  today,
  getData: () => data,
})
function preferences() {
  root.classList.toggle('light', !!localStorage.getItem('lh-light'))
  root.classList.toggle('lite', !!localStorage.getItem('lh-lite'))
  widgets.forEach(
    (id) => ($('#' + id).hidden = !!localStorage.getItem('hide-' + id)),
  )
}
preferences()
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
$('#demo').onclick = () => {
  if (data) return
  launchDemoMode()
}
$('#exit').onclick = $('#disconnect').onclick = async () => {
  try {
    await signOutUser()
    location.replace('./index.html')
  } catch {
    alert('Sign out failed. Check your connection and retry.')
  }
}
function authEnabled(enabled) {
  for (const id of ['signin', 'create', 'google'])
    $('#' + id).disabled = !enabled
}
function timed(promise, ms) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(Object.assign(new Error('Timeout'), { code: 'timeout' })),
        ms,
      )
    }),
  ]).finally(() => clearTimeout(timer))
}
$('#retry').onclick = () => location.reload()
const messages = {
  'auth/popup-blocked':
    'The Google window was blocked. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user':
    'The Google window closed before sign-in finished. Try again.',
  'auth/unauthorized-domain':
    'This site needs to be authorized in Firebase Authentication.',
  'auth/network-request-failed':
    'Could not reach Firebase Authentication. Check your connection and retry.',
  'auth/invalid-credential': 'Check your email and password and try again.',
  'permission-denied':
    'Signed in, but Firestore denied workspace access. Retry or switch accounts.',
  unauthenticated: 'Your sign-in has expired. Sign out and try again.',
  unavailable: 'Firestore is unreachable. Check the connection and retry.',
  'deadline-exceeded': 'Firestore took too long. Retry the connection.',
}
async function login(mode) {
  authEnabled(false)
  $('#retry').hidden = true
  $('#status').textContent =
    mode === 'google' ? 'Finish sign-in in the Google window…' : 'Signing in…'
  try {
    const cloud = await import('./firebase-sync.js')
    await timed(
      cloud.login(mode, $('#email').value.trim(), $('#password').value),
      90000,
    )
    location.reload()
  } catch (error) {
    $('#retry').hidden = false
    $('#password').value = ''
    $('#status').textContent =
      messages[error.code] ||
      (error.code === 'timeout'
        ? 'Sign-in took too long. Retry the connection.'
        : 'Unable to sign in. Check your account details and connection.')
    authEnabled(true)
  }
}
$('#auth').onsubmit = (e) => {
  e.preventDefault()
  login(e.submitter.id)
}
$('#google').onclick = () => login('google')
$('#close').onclick = () => panel.close()
function modal(title) {
  content.replaceChildren()
  $('#heading').textContent = title
  $('#error').textContent = ''
  if (!panel.open) panel.showModal()
}
function line(parent, title, sub, value, click) {
  const b = button(parent, '', click)
  b.className = 'line'
  const label = make('span', title, b)
  if (sub) make('small', sub, label)
  make('b', value, b)
  return label
}
function list() {
  const all = Object.entries(routes).map(([title, page]) => ({
    title,
    page,
    sub: 'Open module',
  }))
  function add(items, page, name, date, detail) {
    for (const item of items || [])
      all.push({
        title: name(item),
        page,
        sub: detail(item),
        date: displayDate(date(item)),
      })
  }
  add(
    data.tasks?.tasks,
    'tasks',
    (r) => r.title,
    (r) => r.due,
    (r) => (r.done ? 'Completed' : r.priority),
  )
  add(
    data.money?.entries,
    'money',
    (r) => r.note,
    (r) => r.ts,
    (r) => r.category + ' · ' + money(r.amount),
  )
  add(
    data.assets?.assets,
    'assets',
    (r) => r.title,
    (r) => r.purchaseDate,
    (r) => r.category + ' · ' + money(r.predictedValue),
  )
  add(
    data.investEarnings?.logs,
    'invest',
    (r) => r.note,
    (r) => r.ts,
    (r) => r.currency + ' ' + r.delta,
  )
  add(
    data.collections?.items,
    'collections',
    (r) => r.name,
    () => '',
    (r) => r.note,
  )
  add(
    data.portfolio?.projects,
    'portfolio',
    (r) => r.title,
    () => '',
    (r) => r.stack,
  )
  for (const record of data.records || [])
    all.push({
      title: record.title,
      record,
      date: record.date,
      sub: record.kind,
    })
  if (data.records)
    for (const area of Object.keys(groups))
      all.push({ title: area, sub: 'Open workspace', area })
  return all
}
function result(parent, item) {
  const r = item.record
  const label = line(
    parent,
    item.title,
    [item.sub, item.date?.slice?.(0, 10)].filter(Boolean).join(' · '),
    r ? displayValue(r) : '↗',
    () => {
      if (item.area) {
        panel.close()
        spaces.show(item.area, today)
        $('#workspace').hidden = false
        $('#workspace').scrollIntoView({ block: 'center' })
        $('#area').focus()
      } else if (r) edit(r)
      else location.assign('./' + item.page + '.html')
    },
  )
  if (r?.kind === 'Goal') {
    const bar = make('progress', null, label)
    bar.max = 100
    bar.value = r.value
  }
}
const byDate = (a, b) =>
  String(a.date || '').localeCompare(String(b.date || ''))
function browse(scope = 'Search') {
  modal(scope)
  const query = make('input', null, content)
  query.placeholder = 'Search records and modules'
  query.type = 'search'
  const filter = make('select', null, content)
  filter.ariaLabel = 'Filter by type'
  for (const option of [
    'All',
    ...kinds,
    ...(scope === 'Planner' ? [] : Object.values(routes)),
  ])
    make('option', option, filter)
  const order = make('select', null, content)
  order.ariaLabel = 'Sort results'
  for (const option of ['Earliest first', 'Latest first', 'Title'])
    make('option', option, order)
  order.selectedIndex = scope === 'Timeline' ? 1 : 0
  const box = make('div', null, content)
  const items = list()
  function update() {
    box.replaceChildren()
    const found = items
      .filter(
        (i) =>
          (scope !== 'Planner' || i.record) &&
          (scope !== 'Timeline' || i.date) &&
          (!filter.selectedIndex ||
            (i.record?.kind || i.page) === filter.value) &&
          [i.title, i.sub, i.date, i.page]
            .join(' ')
            .toLowerCase()
            .includes(query.value.toLowerCase()),
      )
      .sort(
        [
          byDate,
          (a, b) => byDate(b, a),
          (a, b) => String(a.title).localeCompare(String(b.title)),
        ][order.selectedIndex],
      )
    found.forEach((item) => result(box, item))
    if (!found.length) make('p', 'No matching records.', box)
  }
  query.oninput = filter.onchange = order.onchange = update
  update()
  query.focus()
}
function edit(r, preset = 'Goal', prefill = '', initialDate = today) {
  modal(r ? 'Edit record' : 'Add record')
  const form = make('form', null, content)
  function field(caption, type, value) {
    const label = make('label', caption, form)
    const el = make(type === 'select' ? 'select' : 'input', null, label)
    if (type !== 'select') {
      el.type = type
      el.value = value
    }
    el.required = true
    return el
  }
  const kind = field('Type', 'select')
  kinds.forEach((k) => make('option', k, kind))
  kind.value = r?.kind || preset
  const title = field('Title', 'text', r?.title || prefill)
  title.maxLength = 100
  const category = field('Expense category', 'select')
  for (const name of categories) make('option', name, category)
  if (r?.kind === 'Budget') category.value = r.title
  const date = field('Date', 'date', r?.date || initialDate)
  const value = field(
    'Value',
    'number',
    r?.value ?? (kind.value === 'Goal' ? 0 : ''),
  )
  const stage = field('Stage', 'select')
  for (const name of stages) make('option', name, stage)
  if (r?.kind === 'Application') stage.selectedIndex = r.value
  function visibility(el, visible) {
    el.disabled = el.parentNode.hidden = !visible
  }
  kind.onchange = () => {
    const type = kind.value,
      [name, when, unit] = types[type]
    const oldDate = date.value || today
    title.parentNode.firstChild.textContent = name
    date.parentNode.firstChild.textContent = when
    date.type = type === 'Budget' ? 'month' : 'date'
    date.value =
      type === 'Budget'
        ? oldDate.slice(0, 7)
        : oldDate.length === 7
          ? oldDate + '-01'
          : oldDate
    date.max = recorded.includes(type) ? today : '9999-12-31'
    if (type === 'Budget') date.max = '9999-12'
    visibility(title, type !== 'Budget')
    visibility(category, type === 'Budget')
    visibility(stage, type === 'Application')
    visibility(value, !!unit && type !== 'Application')
    value.parentNode.firstChild.textContent = unit || 'Value'
    value.min = ['Goal', 'Liability', 'Cash balance', 'Bank balance'].includes(
      type,
    )
      ? 0
      : minuteKinds.includes(type)
        ? 1
        : 0.01
    value.step = minuteKinds.includes(type) ? 1 : 0.01
    value.max =
      type === 'Goal' ? 100 : minuteKinds.includes(type) ? 1440 : 9999999999999
  }
  kind.onchange()
  const save = make('button', 'Save', form)
  save.className = 'primary'
  async function commit(row) {
    try {
      data = await saveRecord(r?.id || crypto.randomUUID(), row)
      panel.close()
      if (row)
        spaces.show(
          Object.keys(groups).find((g) => groups[g].includes(row.kind)),
          row.date,
        )
      render()
    } catch {
      $('#error').textContent =
        'Could not save. Check values, connectivity and permissions. Reload if another device edited this record.'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const row = {
      title: title.disabled ? category.value : title.value.trim(),
      kind: kind.value,
      date: kind.value === 'Budget' ? date.value + '-01' : date.value,
      value:
        kind.value === 'Application'
          ? stage.selectedIndex
          : value.disabled
            ? 0
            : value.valueAsNumber,
    }
    if (!row.title) {
      $('#error').textContent = 'Enter a name.'
      return
    }
    if (
      ['Bank balance', 'Cash balance'].includes(row.kind) &&
      data.records.some(
        (x) =>
          x.id !== r?.id &&
          x.kind === row.kind &&
          x.title.trim().toLowerCase() === row.title.toLowerCase() &&
          x.date === row.date,
      )
    ) {
      $('#error').textContent = 'Edit the existing balance for this date.'
      return
    }
    if (
      row.kind === 'Check-in' &&
      data.records.some(
        (x) =>
          x.id !== r?.id &&
          x.kind === row.kind &&
          x.title.trim().toLowerCase() === row.title.toLowerCase() &&
          x.date === row.date,
      )
    ) {
      $('#error').textContent = 'Already checked in for that day.'
      return
    }
    commit(row)
  }
  if (r)
    button(form, 'Delete', () => {
      if (confirm('Delete this record?')) commit(null)
    })
  ;(title.disabled ? category : title).focus()
}
let cinema
try {
  cinema = scene()
} catch {
  console.warn('Scene unavailable')
  cinema = { refresh() {}, measure() {} }
}
const journey = story({ edit, browse, cinema, groups, modal, backup })
function render() {
  try {
    journey(data, list())
  } catch {
    $('#story').replaceChildren()
    $('#brief').textContent =
      'Charts unavailable. Open Overview to manage your records.'
  }
  spaces.render()
  const { net, cash, assets, debt, months } = summarize(data)
  const netEl = $('#net')
  cancelAnimationFrame(netEl.countFrame)
  const from = netEl.lastNet
  netEl.lastNet = net
  netEl.textContent = money(net)
  if (
    Number.isFinite(from) &&
    Number.isFinite(net) &&
    from !== net &&
    !root.matches('.lite,.compact') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const started = performance.now()
    function tick(now) {
      const p = Math.min(1, Math.max(0, (now - started) / 380))
      netEl.textContent = money(
        p === 1 ? net : from + (net - from) * (1 - (1 - p) ** 3),
      )
      if (p < 1) netEl.countFrame = requestAnimationFrame(tick)
    }
    netEl.countFrame = requestAnimationFrame(tick)
  }
  $('#net').classList.toggle('wide', money(net).length > 9)
  $('#warning').hidden = !!data.records && !data.blocked.length
  if (data.blocked.length) {
    $('#warning').textContent =
      'Older format detected in ' +
      data.blocked.join(', ') +
      (data.taskIssue ? ' (' + data.taskIssue + ')' : '') +
      '. Those sections and backups are paused. Your saved data has not changed.'
  }
  if (data.blocked.includes('money')) $('#flow').hidden = true
  if (data.blocked.includes('tasks')) $('#focus').hidden = true
  $('#add').disabled = !data.records
  $('.hero .stats').replaceChildren()
  for (const [name, value] of [
    ['Balance', cash],
    ['Assets', assets],
    ['Liabilities', debt],
  ]) {
    const block = make('div', null, $('.hero .stats'))
    make('small', name, block)
    make('b', money(value), block)
  }
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]))
  $('#bars').replaceChildren()
  months.forEach((m, i) => {
    const b = button($('#bars'), '', () => {
      selected = i
      $('#total').textContent = money(m.income - m.expense)
      $('#legend').textContent =
        m.key + ' · In ' + money(m.income) + ' / Out ' + money(m.expense)
      Array.from($('#bars').children).forEach((el) =>
        el.setAttribute('aria-pressed', String(el === b)),
      )
    })
    b.title =
      m.key + ' · Income ' + money(m.income) + ' · Expenses ' + money(m.expense)
    const bars = make('span', null, b)
    for (const n of [m.income, m.expense])
      make('b', null, bars).style.height = (n / max) * 100 + '%'
    b.append(
      new Date(m.key + '-01T12:00').toLocaleString('en', { month: 'short' }),
    )
  })
  $('#bars').children[selected].click()
  const tasks = data.tasks?.tasks || []
  const pending = tasks.filter((t) => !t.done)
  orbit($('.hero canvas'), tasks.length ? 1 - pending.length / tasks.length : 0)
  const todos = $('#todos')
  todos.replaceChildren()
  make(
    'p',
    tasks.length
      ? pending.length +
          ' open · ' +
          (tasks.length - pending.length) +
          ' complete · shown in mint on the ring'
      : 'No tasks yet. Add your first task in Manage.',
    todos,
  )
  for (const t of pending.slice(0, 4))
    line(todos, t.title, t.priority, 'Done', async () => {
      const next = structuredClone(data.tasks)
      next.tasks[tasks.indexOf(t)].done = true
      data = await saveSection('tasks', next)
      render()
    })
  const items = list()
  for (const [id, rows, empty] of [
    [
      'upcoming',
      items
        .filter((i) => i.record)
        .map((i) => ({ ...i, date: renewal(i.record, today) }))
        .filter((i) =>
          appointments.includes(i.record.kind) ||
          i.record.kind.endsWith('subscription')
            ? i.date >= today
            : i.record.kind === 'Goal'
              ? i.record.value < 100
              : i.record.kind === 'Liability' && i.record.value > 0,
        )
        .sort(byDate),
      'No upcoming events or open plans.',
    ],
    [
      'recent',
      items
        .filter((i) => i.date && i.date.slice(0, 10) <= today)
        .sort((a, b) => byDate(b, a)),
      'Dated entries will appear here.',
    ],
  ]) {
    const box = $('#' + id)
    box.replaceChildren()
    if (!rows.length)
      make('p', !data.records ? 'Records unavailable' : empty, box)
    rows.slice(0, 4).forEach((i) => result(box, i))
  }
}
$('#settings').onclick = () => {
  modal('Workspace settings')
  for (const [key, name] of [
    ['lh-light', 'Light theme'],
    ['lh-lite', 'Performance mode'],
    ...widgets.map((w, i) => [
      'hide-' + w,
      'Hide ' + ['cash flow', 'tasks', 'planner', 'timeline', 'workspaces'][i],
    ]),
  ]) {
    const b = button(content, '', () => {
      localStorage.getItem(key)
        ? localStorage.removeItem(key)
        : localStorage.setItem(key, '1')
      preferences()
      cinema.refresh()
      update()
    })
    function update() {
      b.textContent = name + ' · ' + (localStorage.getItem(key) ? 'On' : 'Off')
    }
    b.className = 'line'
    update()
  }
  if (!data.records || data.blocked.length) {
    make('p', 'Backups require access to all records.', content)
    return
  }
  make(
    'p',
    'Use a unique passphrase of at least 12 characters. Keep it safe. Lost passphrases cannot be recovered.',
    content,
  )
  function secret(label) {
    const input = make('input', null, make('label', label, content))
    input.type = 'password'
    input.autocomplete = 'new-password'
    input.maxLength = 256
    panel.addEventListener(
      'close',
      () => {
        input.value = ''
      },
      { once: true },
    )
    return input
  }
  const pass = secret('Backup or restore passphrase')
  const repeat = secret('Repeat for encrypted export')
  async function download(secure) {
    $('#error').textContent = ''
    if (secure && (pass.value.length < 12 || pass.value !== repeat.value)) {
      $('#error').textContent =
        'Enter the same passphrase twice, at least 12 characters.'
      return
    }
    if (
      !secure &&
      !confirm(
        'Export private records in plain text? Anyone with this file can read it.',
      )
    )
      return
    try {
      const snapshot = backup()
      const body = secure
        ? await encryptBackup(snapshot, pass.value)
        : JSON.stringify(snapshot)
      if (
        !panel.open ||
        !content.contains(pass) ||
        backup().owner !== snapshot.owner
      )
        return
      const link = document.createElement('a')
      link.download = 'lifehub-' + today + (secure ? '.lhb' : '.json')
      link.href = URL.createObjectURL(
        new Blob([body], {
          type: secure ? 'application/octet-stream' : 'application/json',
        }),
      )
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      $('#error').textContent =
        'Export unavailable. Check the connection and reload.'
    } finally {
      pass.value = repeat.value = ''
    }
  }
  button(content, 'Encrypted backup', () => download(true)).className =
    'primary'
  button(content, 'Export JSON backup', () => download(false))
  make(
    'p',
    'Restore a .lhb file with its passphrase, or leave the passphrase blank for an older JSON file.',
    content,
  )
  if (data.records) {
    const input = make(
      'input',
      null,
      make(
        'label',
        'Restore a matching backup into an empty workspace',
        content,
      ),
    )
    input.type = 'file'
    input.accept = '.json,.lhb'
    input.onchange = async () => {
      try {
        const file = input.files[0]
        if (!file || file.size > 32 * 1024 * 1024) throw Error('Invalid size')
        const payload = await decodeBackup(
          new Uint8Array(await file.arrayBuffer()),
          pass.value,
        )
        if (panel.open && content.contains(input)) await restore(payload)
      } catch {
        $('#error').textContent =
          'Check passphrase, file format, account and connection. Restore needs an empty workspace. Cloud restores accept up to 400 planner records.'
      } finally {
        input.value = pass.value = repeat.value = ''
      }
    }
  }
}
$('#find').onclick = () => browse()
$('#all').onclick = () => browse('Planner')
$('#browse').onclick = () => browse('Timeline')
$('#add').onclick = () => edit()
$('#privacy').onclick = () => {
  const hidden = root.classList.toggle('mask')
  $('#brief').hidden = hidden
  $('#privacy').textContent = hidden ? 'Reveal' : 'Hide'
  $('#settings').hidden = hidden
}
document.addEventListener('keydown', (e) => {
  if (
    data &&
    !root.classList.contains('mask') &&
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === 'k'
  ) {
    e.preventDefault()
    browse()
  }
})
async function start() {
  let signedIn = false,
    finished = false
  try {
    data = await timed(
      openSession(false, () => {
        if (finished) return
        signedIn = true
        $('#status').textContent = 'Signed in. Loading your workspace…'
      }),
      20000,
    )
    if (!data) {
      $('#status').textContent = ''
      authEnabled(true)
      return
    }
    $('#mode').textContent = isDemoMode()
      ? 'DEMO · LOCAL ONLY'
      : 'PERSONAL WORKSPACE'
    $('#today').textContent = now
      .toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
      .toUpperCase()
    for (const [title, page] of Object.entries(routes))
      make('a', title, $('nav')).href = './' + page + '.html'
    render()
    $('#gate').hidden = true
    $('#tools').hidden = $('#home').hidden = $('#menu').hidden = false
    cinema.refresh()
  } catch (error) {
    const stage = data ? 'display' : signedIn ? 'records' : 'session'
    const code = [
      'TypeError',
      'DataCloneError',
      'RangeError',
      'ReferenceError',
    ].includes(error.name)
      ? error.name
      : 'load'
    const line = String(error.stack || '').match(
      /\/(overview|session|rows|model|workspaces|modules|firebase-sync)\.js:(\d+)/,
    )
    finished = true
    data = null
    $('#retry').hidden = false
    $('#status').textContent =
      messages[error.code] ||
      (isDemoMode()
        ? 'Demo data could not be opened. Exit demo to return to sign-in.'
        : signedIn
          ? 'Signed in, but the workspace could not load. Retry the connection.'
          : 'Could not check your session. Retry the connection.')
    if (!messages[error.code])
      $('#status').textContent +=
        ' (' +
        stage +
        ' · ' +
        code +
        (line ? ' · ' + line[1] + ' ' + line[2] : '') +
        ')'
    $('#disconnect').hidden = isDemoMode()
    if (signedIn) {
      for (const selector of [
        '#google',
        '#email',
        '#password',
        '#signin',
        '#create',
      ]) {
        const el = $(selector)
        ;(el.closest('label') || el).hidden = true
        el.disabled = true
      }
      $('#auth h2').textContent = 'Reconnect your workspace'
    }
    if (isDemoMode()) {
      $('#demo').textContent = 'Exit demo'
      $('#demo').onclick = $('#exit').onclick
    }
  }
}

start()
