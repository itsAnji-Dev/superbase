import { groups, money, report, renewal, displayValue } from './modules.js'
export function workspace({ make, button, line, edit, today, getData }) {
  const host = document.querySelector('#workspace')
  const select = host.querySelector('#area'),
    month = host.querySelector('#period')
  const input = host.querySelector('#query'),
    sort = host.querySelector('#sort'),
    filter = host.querySelector('#type')
  const list = host.querySelector('#results'),
    metrics = host.querySelector('#metrics'),
    details = host.querySelector('#details')
  const add = host.querySelector('#log'),
    download = host.querySelector('#download')
  let page = 0,
    found = [],
    previous = ''
  const size = 6
  for (const name of Object.keys(groups)) make('option', name, select)
  month.value = today.slice(0, 7)
  function render() {
    const data = getData()
    if (!data.records) {
      host.hidden = true
      return
    }
    const group = select.value
    const monthly = ['Budgets', 'Family', 'Learning'].includes(group)
    month.hidden = !monthly
    if (previous !== group) {
      previous = group
      input.value = ''
      filter.replaceChildren()
      for (const name of ['All types', ...groups[group]])
        make('option', name, filter)
      filter.hidden = groups[group].length === 1
    }
    const period = month.value || today.slice(0, 7)
    const stats = report(group, data, today, period)
    if (group === 'Budgets' && data.blocked?.includes('money')) {
      stats.metrics = []
      stats.limits = []
      stats.caption =
        'Budget comparisons are paused until the ledger can be loaded.'
    }
    metrics.replaceChildren()
    for (const [label, value] of stats.metrics) {
      const cell = make('div', null, metrics)
      make('small', label, cell)
      make('b', value, cell)
    }
    host.querySelector('#explanation').textContent = stats.caption
    details.replaceChildren()
    for (const item of stats.limits || []) {
      const row = make('div', null, details)
      const head = make('div', null, row)
      head.className = 'row'
      make('span', item.title, head)
      make('span', money(item.spent) + ' / ' + money(item.budget), head)
      if (item.spent > item.budget) row.className = 'over'
      const bar = make('progress', null, row)
      bar.max = item.budget || 1
      bar.value = item.budget ? item.spent : 1
      bar.ariaLabel = item.title + ' spending'
    }
    for (const [title, total] of stats.breakdown || []) {
      const row = make('div', null, details)
      row.className = 'row'
      make('span', title, row)
      make('b', total, row)
    }
    for (const habit of stats.habits || []) {
      const row = make('div', null, details)
      row.className = 'row'
      make('span', habit.title + ' · ' + habit.streak + ' day streak', row)
      if (habit.done) make('small', 'Done today', row)
      else button(row, 'Check in', () => edit(null, 'Check-in', habit.title))
    }
    const q = input.value.trim().toLowerCase()
    found = data.records.filter(
      (r) =>
        groups[group].includes(r.kind) &&
        (!monthly || r.date.startsWith(period)) &&
        (!filter.selectedIndex || r.kind === filter.value) &&
        [r.kind, r.title, r.date, displayValue(r)]
          .join(' ')
          .toLowerCase()
          .includes(q),
    )
    found.sort(
      [
        (a, b) => b.date.localeCompare(a.date),
        (a, b) => a.date.localeCompare(b.date),
        (a, b) => a.title.localeCompare(b.title),
        (a, b) => b.value - a.value,
      ][sort.selectedIndex],
    )
    list.replaceChildren()
    download.disabled = !found.length
    if (!found.length) make('p', 'No records in this view.', list)
    page = Math.min(page, Math.max(0, Math.ceil(found.length / size) - 1))
    for (const r of found.slice(page * size, page * size + size)) {
      const note = r.kind.endsWith('subscription')
        ? 'Next ' + renewal(r, today)
        : r.date
      line(list, r.title, r.kind + ' · ' + note, displayValue(r), () => edit(r))
    }
    if (found.length > size) {
      const footer = make('div', null, list)
      footer.className = 'row'
      button(footer, 'Previous', () => {
        page--
        render()
      }).disabled = page === 0
      make('span', page + 1 + ' / ' + Math.ceil(found.length / size), footer)
      button(footer, 'Next', () => {
        page++
        render()
      }).disabled = (page + 1) * size >= found.length
    }
  }
  for (const inputEl of [select, input, month, filter, sort])
    inputEl.oninput = () => {
      page = 0
      render()
    }
  add.onclick = () =>
    edit(
      null,
      filter.selectedIndex ? filter.value : groups[select.value][0],
      '',
      month.hidden || !month.value || month.value === today.slice(0, 7)
        ? today
        : month.value + '-01',
    )
  download.onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(found, null, 2)], { type: 'application/json' }),
    )
    a.download = select.value + '-' + today + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  return {
    render,
    show(group, date) {
      if (!group) return
      select.value = group
      input.value = ''
      filter.selectedIndex = 0
      month.value = date.slice(0, 7)
      page = 0
      render()
    },
  }
}
