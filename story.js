import { validateBackup, decodeBackup } from './backup.js'
import { summarize, displayDate } from './model.js'
import { money } from './modules.js'
const $ = (s) => document.querySelector(s)
const root = document.documentElement
const names = [
  'Welcome',
  'Overview',
  'Cash flow',
  'Assets',
  'Investments',
  'Productivity',
  'Education & security',
  'Career',
  'Personal goals',
  'Life timeline',
  'Analytics',
]
const ids = [
  'welcome',
  'overview',
  'cash',
  'owned',
  'growth',
  'productivity',
  'education',
  'career',
  'ambitions',
  'timeline',
  'analytics',
]
const tones = ['#ff5746', '#ffbe70', '#5ad4bd', '#80aaff', '#d29aff', '#ef81ad']
function node(parent, tag, text, cls) {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text != null) n.textContent = text
  parent.append(n)
  return n
}
function action(box, label, fn) {
  const b = node(box, 'button', label)
  b.onclick = fn
  return b
}
function svg(parent) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  n.setAttribute('viewBox', '0 0 400 180')
  parent.append(n)
  return (tag, props, label) => {
    const el = document.createElementNS(n.namespaceURI, tag)
    for (const [k, v] of Object.entries(props)) el.setAttribute(k, v)
    if (label) {
      const title = document.createElementNS(n.namespaceURI, 'title')
      title.textContent = label
      el.append(title)
    }
    n.append(el)
    return el
  }
}
function chart(box, data, format = String, mode = 'trend') {
  if (!data.length) {
    node(box, 'p', 'No entries to chart yet.')
    return
  }
  const panel = node(box, 'div', null, 'plot'),
    hint = node(box, 'output')
  let zoom = 0
  function draw() {
    panel.replaceChildren()
    const pts = data.slice(-Math.max(1, data.length - zoom)),
      vals = pts.map((d) => d[1])
    const max = Math.max(0, ...vals),
      min = Math.min(0, ...vals),
      range = max - min || 1
    const x = (i) => 18 + (i * 364) / Math.max(1, pts.length - 1),
      y = (v) => 154 - ((v - min) / range) * 132
    const show = (i) =>
      (hint.textContent = String(pts[i][0]) + ' · ' + format(pts[i][1]))
    const pen = svg(panel)
    function point(i, tag, attrs) {
      const label = pts[i][0] + ' · ' + format(vals[i])
      const n = pen(
        tag,
        { ...attrs, tabindex: 0, role: 'img', 'aria-label': label },
        label,
      )
      n.onpointerenter = n.onfocus = n.onclick = () => show(i)
    }
    if (mode === 'trend') {
      for (let j = 0; j <= 4; j++)
        pen('path', { d: 'M12 ' + (22 + 33 * j) + 'h376', stroke: '#91919b50' })
      pen('polyline', {
        points: vals.map((v, i) => x(i) + ',' + y(v)).join(' '),
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 3,
      })
      vals.forEach((v, i) =>
        point(i, 'circle', { cx: x(i), cy: y(v), r: 6, fill: tones[i % 6] }),
      )
    } else if (mode === 'radar') {
      const path = (k) =>
        vals.map((v, i) => {
          let a = (i * 2 * Math.PI) / vals.length
          let d = 76 * (k || v / (max || 1))
          return [200 + d * Math.sin(a), 90 - d * Math.cos(a)]
        })
      for (const k of [0.25, 0.5, 0.75, 1, 0])
        pen('polygon', {
          points: path(k).join(' '),
          stroke: k ? '#91919b66' : 'currentColor',
          fill: k ? 'none' : '#ff604332',
        })
      path(0).forEach(([cx, cy], i) =>
        point(i, 'circle', { cx, cy, r: 6, fill: tones[i % 6] }),
      )
    } else if (mode === 'flow') {
      const sum = vals.reduce((a, b) => a + b, 0) || 1
      let top = 10
      vals.forEach((v, i) => {
        let h = (v / sum) * 110,
          end = top + (i * 50) / Math.max(1, vals.length - 1)
        point(i, 'path', {
          d:
            'M18 ' +
            (25 + top + h / 2) +
            ' C180 ' +
            (25 + top + h / 2) +
            ' 210 ' +
            (end + h / 2) +
            ' 380 ' +
            (end + h / 2),
          stroke: tones[i % 6],
          'stroke-width': h,
          fill: 'none',
          opacity: 0.78,
        })
        top += h
      })
    } else {
      let total = vals.reduce((a, b) => a + b, 0) || 1,
        offset = 0
      vals.forEach((v, i) => {
        const n = v / total
        point(i, 'circle', {
          cx: 92,
          cy: 90,
          r: 61,
          fill: 'none',
          stroke: tones[i % 6],
          'stroke-width': 28,
          pathLength: 100,
          'stroke-dasharray': n * 100 + ' 100',
          'stroke-dashoffset': -offset * 100,
          transform: 'rotate(-90 92 90)',
        })
        point(i, 'rect', {
          x: 201,
          y: 10 + offset * 160,
          width: 179,
          height: Math.max(0, n * 160 - 1),
          fill: tones[i % 6],
          rx: 3,
        })
        offset += n
      })
    }
    show(vals.length - 1)
  }
  draw()
  if (mode === 'trend' && data.length > 3)
    action(box, 'Zoom', (e) => {
      zoom = zoom ? 0 : Math.floor(data.length / 2)
      e.currentTarget.textContent = zoom ? 'Reset zoom' : 'Zoom'
      draw()
    })
}
function network(parent, rows) {
  const panel = node(parent, 'details')
  node(panel, 'summary', 'Explore connections in 3D')
  const box = node(panel, 'div', null, 'network')
  const canvas = node(box, 'canvas')
  canvas.width = 800
  canvas.height = 400
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  let angle = 0.4
  function draw() {
    ctx.clearRect(0, 0, 400, 200)
    const points = rows
      .map(([name, n], i) => {
        let a = (i * Math.PI) / 3 + angle,
          z = Math.cos(a),
          scale = 1 / (1 - z * 0.26)
        return {
          name,
          n,
          x: 200 + 130 * Math.sin(a) * scale,
          y: 100 + z * 56 * scale,
          scale,
        }
      })
      .sort((a, b) => a.scale - b.scale)
    ctx.strokeStyle = '#9995a9'
    ctx.lineWidth = 1
    for (const p of points) {
      ctx.beginPath()
      ctx.moveTo(200, 100)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
    }
    points.push({ x: 200, y: 100, scale: 1, name: 'LifeHub', n: null })
    for (const p of points) {
      let r = (6 + Math.log1p(p.n || 1) * 2) * p.scale
      r = Math.min(19, r)
      let grad = ctx.createRadialGradient(
        p.x - r * 0.32,
        p.y - r * 0.38,
        0,
        p.x,
        p.y,
        r,
      )
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.34, p.n === 0 ? '#aba7b5' : '#ff6149')
      grad.addColorStop(1, p.n === 0 ? '#473e4f' : '#680918')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = '600 11px system-ui'
      ctx.textAlign = 'center'
      ctx.fillStyle = getComputedStyle(parent).color
      ctx.fillText(
        p.name + (p.n === null ? '' : ' ' + p.n),
        p.x,
        p.y + (p.y > 145 ? -r - 6 : r + 12),
      )
    }
  }
  const slider = node(box, 'input')
  slider.type = 'range'
  slider.min = 0
  slider.max = 360
  slider.value = 23
  slider.setAttribute('aria-label', 'Rotate record groups')
  slider.oninput = () => {
    angle = (slider.value * Math.PI) / 180
    draw()
  }
  panel.ontoggle = draw
}
function reorder() {
  const grid = $('.grid'),
    cards = [...grid.children]
  cards[0].id = 'worth'
  for (const id of (localStorage.getItem('lh-order') || '').split(',')) {
    const el = cards.find((c) => c.id === id)
    if (el) grid.append(el)
  }
  function move(item, dest) {
    if (!dest || item === dest) return
    const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]))
    if (item.compareDocumentPosition(dest) & 4) dest.after(item)
    else dest.before(item)
    localStorage.setItem(
      'lh-order',
      [...grid.children].map((c) => c.id).join(','),
    )
    if (
      !root.matches('.lite') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      for (let c of cards) {
        let end = c.getBoundingClientRect(),
          start = before.get(c)
        c.animate(
          [
            { translate: start.x - end.x + 'px ' + (start.y - end.y) + 'px' },
            { translate: '0 0' },
          ],
          { duration: 340, easing: 'ease-out' },
        )
      }
  }
  cards.forEach((c) => {
    c.onpointermove = (e) => {
      if (
        e.pointerType !== 'mouse' ||
        root.matches('.lite,.compact') ||
        matchMedia('(prefers-reduced-motion:reduce)').matches
      )
        return
      const rect = c.getBoundingClientRect(),
        px = (e.clientX - rect.x) / rect.width,
        py = (e.clientY - rect.y) / rect.height
      c.style.setProperty('--x', px * 100 + '%')
      c.style.setProperty('--y', py * 100 + '%')
      c.style.setProperty('--rx', (0.5 - py) * 2 + 'deg')
      c.style.setProperty('--ry', (px - 0.5) * 2 + 'deg')
    }
    const handle = action(c, '⠿', () => {
      move(c, c.previousElementSibling || grid.lastElementChild)
      handle.focus()
    })
    handle.className = 'grip'
    handle.title = 'Drag to reorder or press to move earlier'
    handle.setAttribute('aria-label', 'Reorder ' + c.id)
    let dragged = false
    handle.onpointerdown = (e) => {
      dragged = false
      handle.setPointerCapture(e.pointerId)
    }
    handle.onpointermove = (e) => {
      if (
        handle.hasPointerCapture(e.pointerId) &&
        Math.abs(e.movementX) + Math.abs(e.movementY) > 2
      )
        dragged = true
    }
    handle.onpointerup = (e) => {
      if (dragged) {
        const other = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest('.grid article')
        move(c, other)
        handle.onclick = () => {}
        setTimeout(
          () =>
            (handle.onclick = () =>
              move(c, c.previousElementSibling || grid.lastElementChild)),
          250,
        )
      }
    }
  })
}
export function story({ edit, browse, cinema, groups, modal, backup }) {
  reorder()
  const menu = $('#chapters')
  action(menu, 'Close ×', () => menu.close())
  names.forEach((name, i) => {
    const a = node(menu, 'a', String(i + 1).padStart(2, '0') + '   ' + name)
    a.href = '#' + ids[i]
    a.onclick = () => menu.close()
  })
  $('#menu').onclick = () => menu.showModal()
  const compact = $('#compact')
  const toggle = () => {
    let on = !!localStorage.getItem('lh-compact')
    root.classList.toggle('compact', on)
    compact.textContent = on ? 'Immersive view' : 'Compact view'
  }
  toggle()
  compact.onclick = () => {
    if (root.matches('.compact')) localStorage.removeItem('lh-compact')
    else localStorage.setItem('lh-compact', '1')
    toggle()
    cinema.refresh()
    scrollTo(0, 0)
  }
  const watch = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) =>
        e.target.classList.toggle('seen', e.isIntersecting),
      ),
    { rootMargin: '70px' },
  )
  const labels = [
    'Tasks',
    'Money',
    'Investments',
    'Assets',
    'Collections',
    'Portfolio',
    'Studio',
    'Arena',
  ]
  const paths = [
    'M4 12l5 5L20 6',
    'M3 6h18v13H3zM15 11h6v4h-6zM5 6l12-4v4',
    'M3 18L10 11l4 4 7-10M15 5h6v6',
    'M12 2L2 8v9l10 5 10-5V8zM2 8l10 5 10-5M12 13v9',
    'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3',
    'M2 13l10-8 10 8zM6 16l4 2m8-2-4 2',
    'M4 6h16l2 13-6-4H8l-6 4zM6 11h5M8.5 8.5v5M16 10h2M15 12h2',
  ]
  return function render(data, items) {
    document.querySelectorAll('nav a').forEach((a, i) => {
      a.innerHTML =
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="' +
        paths[i] +
        '"/></svg>'
      a.setAttribute('aria-label', labels[i])
      a.title = labels[i]
      node(a, 'span', labels[i])
    })
    const tasks = data.tasks?.tasks || [],
      records = data.records || [],
      pending = tasks.filter((r) => !r.done).length
    const goals = records.filter((r) => r.kind === 'Goal')
    $('#brief').textContent =
      data.blocked.includes('tasks') || !data.records
        ? 'Some records are unavailable.'
        : pending +
          ' open task' +
          (pending === 1 ? '' : 's') +
          '  ·  ' +
          goals.filter((g) => g.value < 100).length +
          ' active goals'
    const host = $('#story')
    watch.disconnect()
    host.replaceChildren()
    function chapter(i, label, href, fn) {
      let sec = node(host, 'section', null, 'chapter')
      sec.id = ids[i]
      watch.observe(sec)
      let box = node(sec, 'div', null, 'card')
      node(box, 'small', String(i + 1).padStart(2, '0') + '  /  11')
      node(box, 'h2', names[i])
      let actionBox = node(box, 'footer')
      if (fn) action(actionBox, label, fn)
      else node(actionBox, 'a', label + ' ↗').href = './' + href + '.html'
      const plot = node(box, 'div', null, 'report')
      return plot
    }
    const { months, assets } = summarize(data)
    const cash = chapter(2, 'Open money', 'money')
    if (!data.blocked.includes('money')) {
      const delta =
        months[5].income -
        months[5].expense -
        months[4].income +
        months[4].expense
      node(cash, 'p', 'Monthly income minus expenses')
      node(cash, 'h3', money(months[5].income - months[5].expense))
      node(cash, 'p', (delta > 0 ? '+' : '') + money(delta) + ' vs last month')
      chart(
        cash,
        months.map((m) => [m.key, m.income - m.expense]),
        money,
      )
      action(cash, 'Net-worth history', () => {
        modal('Net-worth history')
        const box = $('#content')
        node(
          box,
          'p',
          'Compare dated LifeHub backups with your current estimate. Files stay in this tab. Nothing is restored.',
        )
        const pass = node(
          node(box, 'label', 'Backup passphrase (leave blank for JSON)'),
          'input',
        )
        pass.type = 'password'
        pass.autocomplete = 'off'
        const files = node(node(box, 'label', 'Choose snapshots'), 'input')
        files.type = 'file'
        files.accept = '.lhb,.json'
        files.multiple = true
        const plots = node(box, 'div')
        $('#panel').addEventListener(
          'close',
          () => {
            pass.value = ''
            files.value = ''
            plots.replaceChildren()
          },
          { once: true },
        )
        const history = new Map()
        files.onchange = async () => {
          try {
            const owner = backup().owner
            const picked = [...files.files]
            if (
              !picked.length ||
              picked.length > 24 ||
              picked.reduce((s, f) => s + f.size, 0) > 33554432
            )
              throw Error()
            const entries = []
            files.disabled = true
            for (const f of picked) {
              const raw = await decodeBackup(
                new Uint8Array(await f.arrayBuffer()),
                pass.value,
              )
              const when = new Date(raw.exportedAt).toISOString()
              const value = summarize(validateBackup(raw, owner)).net
              if (!document.contains(files) || !$('#panel').open) return
              entries.push([when, value])
            }
            for (const [key, val] of entries) history.set(key, val)
            plots.replaceChildren()
            const sorted = [...history]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, n]) => [date.slice(0, 10), n])
            chart(plots, [...sorted, ['Now', summarize(data).net]], money)
            $('#error').textContent = ''
          } catch {
            if (document.contains(files))
              $('#error').textContent =
                'Choose up to 24 valid backups for this account, up to 32 MB total, with their matching passphrase.'
          } finally {
            files.disabled = false
            pass.value = ''
            files.value = ''
          }
        }
      })
      const totals = {}
      for (const e of data.money?.entries || [])
        if (e.type === 'expense' && Number(e.amount) > 0) {
          const k = String(e.category || 'Other')
          if (!Object.hasOwn(totals, k))
            Object.defineProperty(totals, k, {
              value: 0,
              enumerable: true,
              writable: true,
            })
          totals[k] += Number(e.amount)
        }
      if (Object.keys(totals).length) {
        node(cash, 'p', 'Total spending by category')
        chart(cash, Object.entries(totals), money, 'flow')
      }
    } else node(cash, 'p', 'Ledger unavailable')
    const owned = chapter(3, 'Manage assets', 'assets')
    node(owned, 'h3', money(assets))
    const holdings = (data.assets?.assets || [])
      .map((a) => [a.title, Number(a.predictedValue)])
      .filter((a) => a[1] > 0)
    node(owned, 'p', 'Share of positive asset estimates')
    chart(owned, holdings, money, 'allocation')
    const shelf = node(owned, 'div', null, 'shelf')
    for (const [title, value] of holdings) {
      const tile = action(shelf, '', () =>
        tile.setAttribute(
          'aria-pressed',
          String(tile.getAttribute('aria-pressed') !== 'true'),
        ),
      )
      tile.setAttribute('aria-pressed', 'false')
      const cube = node(tile, 'span', null, 'cube')
      cube.style.setProperty(
        '--size',
        (0.45 + 0.55 * Math.cbrt(value / Math.max(1, assets))).toFixed(3),
      )
      for (let j = 0; j < 6; j++) node(cube, 'b')
      node(tile, 'span', title, 'front')
      node(tile, 'span', money(value), 'back')
      tile.title = String(title) + ' · ' + money(value)
    }
    const inv = chapter(4, 'View investments', 'invest')
    const logs = data.investEarnings?.logs || []
    if (!logs.length)
      node(
        inv,
        'p',
        data.blocked.includes('investEarnings')
          ? 'Records unavailable'
          : 'Log an investment result to see growth by currency.',
      )
    for (const unit of new Set(logs.map((r) => r.currency))) {
      let sum = 0
      node(inv, 'p', String(unit) + ' · Cumulative earnings')
      const series = logs
        .filter((r) => r.currency === unit && Number.isFinite(Number(r.delta)))
        .sort((a, b) => displayDate(a.ts).localeCompare(displayDate(b.ts)))
        .map((r) => [displayDate(r.ts).slice(0, 10), (sum += Number(r.delta))])
      chart(
        inv,
        series.slice(-24),
        (n) => unit + ' ' + n.toLocaleString('en-IN'),
      )
    }
    const work = chapter(5, 'Manage tasks', 'tasks')
    node(
      work,
      'h3',
      data.blocked.includes('tasks')
        ? 'Tasks unavailable'
        : tasks.length - pending + ' / ' + tasks.length + ' completed',
    )
    function heat(parent, rows) {
      node(parent, 'p', 'Last 12 weeks · ' + rows.length + ' total entries')
      const tiles = node(parent, 'div', null, 'heat'),
        out = node(parent, 'output')
      const counts = new Map()
      for (const row of rows)
        counts.set(row.date, (counts.get(row.date) || 0) + 1)
      for (let i = 83; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const date = [
          d.getFullYear(),
          String(d.getMonth() + 1).padStart(2, '0'),
          String(d.getDate()).padStart(2, '0'),
        ].join('-')
        const count = counts.get(date) || 0
        const title = date + ' · ' + count + ' entries'
        const tile = node(tiles, count ? 'button' : 'span')
        tile.title = title
        if (count) {
          tile.setAttribute('aria-label', title)
          tile.style.opacity = Math.min(1, 0.45 + count * 0.16)
          tile.onclick =
            tile.onpointerenter =
            tile.onfocus =
              () => (out.textContent = title)
        }
      }
    }
    node(work, 'p', 'Habit check-ins')
    heat(
      work,
      records.filter((r) => r.kind === 'Check-in'),
    )
    const learn = chapter(6, 'Log study session', null, () =>
      edit(null, 'Study session'),
    )
    const classes = records.filter((r) => groups.Learning.includes(r.kind))
    node(
      learn,
      'h3',
      classes
        .filter((r) => ['Study session', 'Security lab'].includes(r.kind))
        .reduce((s, r) => s + r.value, 0) + ' min studied',
    )
    heat(learn, classes)
    const career = chapter(7, 'Open portfolio', 'portfolio')
    const projects = data.portfolio?.projects || []
    node(career, 'h3', projects.length + ' projects')
    node(
      career,
      'p',
      records.filter((r) => r.kind === 'Application').length +
        ' applications · ' +
        records.filter((r) => r.kind === 'Interview').length +
        ' interviews',
    )
    for (const p of projects.slice(0, 5))
      node(career, 'p', p.title + ' · ' + p.stack)
    const ambition = chapter(8, 'Add goal', null, () => edit(null, 'Goal'))
    if (!goals.length) node(ambition, 'p', 'Add a goal to track your progress.')
    for (const g of goals) {
      let b = action(ambition, g.title + ' · ' + g.value + '%', () => edit(g))
      b.className = 'goal'
      b.style.setProperty('--done', g.value + '%')
    }
    const time = chapter(9, 'Browse timeline', null, () => browse('Timeline'))
    const dates = items
      .filter((r) => r.date)
      .sort((a, b) => b.date.localeCompare(a.date))
    if (!dates.length) node(time, 'p', 'Dated entries will appear here.')
    for (const r of dates.slice(0, 5))
      action(time, r.date.slice(0, 10) + '   ·   ' + r.title, () =>
        r.record ? edit(r.record) : location.assign('./' + r.page + '.html'),
      ).className = 'line'
    const report = chapter(10, 'Search all', null, () => browse())
    const categories = [
      ['Tasks', tasks.length],
      ['Transactions', data.money?.entries?.length || 0],
      ['Assets', data.assets?.assets?.length || 0],
      ['Learning', classes.length],
      ['Projects', projects.length],
      ['Goals', goals.length],
    ]
    node(report, 'p', 'Entry counts by area')
    if (categories.some((c) => c[1])) {
      chart(report, categories, String, 'radar')
      network(report, categories)
    }
    node(report, 'p', categories.map(([k, n]) => k + ' ' + n).join(' · '))
    if (!data.records || data.blocked.length) {
      for (const el of host.children) {
        const box = el.firstChild
        box.querySelector('.report').replaceChildren()
        node(
          box,
          'p',
          'Some records are unavailable. Check your connection or the notice in Overview.',
        )
        box.querySelector('footer').hidden = true
      }
    }
    requestAnimationFrame(cinema.measure)
  }
}
