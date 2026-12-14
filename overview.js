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
import { summarize, kinds, monthKey } from './model.js'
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
const money = (n) =>
  n == null
    ? 'Unavailable'
    : n.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      })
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
}
const root = document.documentElement
const content = $('#content'),
  panel = $('#panel')
let data,
  selected = 5
const widgets = ['flow', 'focus', 'plans', 'history']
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
async function login(mode) {
  authEnabled(false)
  $('#status').textContent = 'Connecting…'
  try {
    const cloud = await import('./firebase-sync.js')
    await cloud.login(mode, $('#email').value.trim(), $('#password').value)
    location.reload()
  } catch {
    $('#password').value = ''
    $('#status').textContent =
      'Unable to sign in. Check your account details and connection.'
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
      all.push({ title: name(item), page, sub: detail(item), date: date(item) })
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
  return all
}
function result(parent, item) {
  const r = item.record
  const label = line(
    parent,
    item.title,
    [item.sub, item.date?.slice?.(0, 10)].filter(Boolean).join(' · '),
    r?.kind === 'Goal'
      ? r.value + '%'
      : r?.kind === 'Liability'
        ? money(r.value)
        : '↗',
    () => (r ? edit(r) : location.assign('./' + item.page + '.html')),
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
function edit(r) {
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
  kind.value = r?.kind || 'Goal'
  const title = field('Title', 'text', r?.title || '')
  title.maxLength = 100
  const date = field('Date or deadline', 'date', r?.date || today)
  const value = field('Progress (%)', 'number', r?.value ?? 0)
  value.min = 0
  value.step = 0.01
  kind.onchange = () => {
    value.parentNode.firstChild.textContent =
      kind.value === 'Goal' ? 'Progress (%)' : 'Outstanding balance (₹)'
    value.max = kind.value === 'Goal' ? 100 : 9999999999999
    value.disabled = value.parentNode.hidden = kind.value === 'Event'
  }
  kind.onchange()
  const save = make('button', 'Save', form)
  save.className = 'primary'
  async function commit(row) {
    try {
      data = await saveRecord(r?.id || crypto.randomUUID(), row)
      panel.close()
      render()
    } catch {
      $('#error').textContent =
        'Could not save. Check values, connectivity and permissions. Reload if another device edited this record.'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    commit({
      title: title.value.trim(),
      kind: kind.value,
      date: date.value,
      value: value.disabled ? 0 : value.valueAsNumber,
    })
  }
  if (r)
    button(form, 'Delete', () => {
      if (confirm('Delete this record?')) commit(null)
    })
  title.focus()
}
function render() {
  const { net, cash, assets, debt, months } = summarize(data)
  $('#net').textContent = money(net)
  $('#net').classList.toggle('wide', money(net).length > 9)
  $('#warning').hidden = !!data.records
  $('#add').disabled = !data.records
  $('.stats').replaceChildren()
  for (const [name, value] of [
    ['Balance', cash],
    ['Assets', assets],
    ['Liabilities', debt],
  ]) {
    const block = make('div', null, $('.stats'))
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
        .filter(
          (i) =>
            i.record &&
            (i.record.kind === 'Event'
              ? i.date >= today
              : i.record.kind === 'Goal'
                ? i.record.value < 100
                : i.record.value > 0),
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
      'Hide ' + ['cash flow', 'tasks', 'planner', 'timeline'][i],
    ]),
  ]) {
    const b = button(content, '', () => {
      localStorage.getItem(key)
        ? localStorage.removeItem(key)
        : localStorage.setItem(key, '1')
      preferences()
      update()
    })
    function update() {
      b.textContent = name + ' · ' + (localStorage.getItem(key) ? 'On' : 'Off')
    }
    b.className = 'line'
    update()
  }
  make(
    'p',
    'Backup files contain private information in plain text. Store them securely.',
    content,
  )
  const download = button(content, 'Export JSON backup', () => {
    const link = document.createElement('a')
    link.download = 'lifehub-' + today + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(backup())], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  })
  download.disabled = !data.records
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
    input.accept = '.json'
    input.onchange = async () => {
      try {
        await restore(JSON.parse(await input.files[0].text()))
      } catch {
        $('#error').textContent =
          'Check backup version, account and connectivity. Restore needs an empty workspace. Cloud restores accept up to 400 planner records.'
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
  try {
    data = await openSession()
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
    $('#tools').hidden = $('#home').hidden = false
  } catch {
    $('#status').textContent =
      'Workspace unavailable. Reconnect and reload, or open the local demo.'
    $('#disconnect').hidden = isDemoMode()
    if (isDemoMode()) $('#demo').onclick = $('#exit').onclick
  }
}
orbit($('#gate canvas'))
start()
