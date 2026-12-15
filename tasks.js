import { openSession, saveSection } from './session.js'
const $ = (id) => document.getElementById(id)
const data = await openSession(true)
let state = data.tasks ?? { tasks: [] }
let filter = 'All',
  editing = null
const input = $('task-input'),
  priority = $('task-priority'),
  form = $('task-form'),
  list = $('tasks-list'),
  cancel = $('cancel-task'),
  note = $('task-note')
const ranks = { High: 0, Normal: 1, Quick: 2 }
function reset() {
  editing = null
  form.reset()
  cancel.hidden = true
  $('save-task').textContent = '＋ Add task'
}
function showFilter(filterName) {
  filter = filterName
  for (const btn of $('filters').children)
    btn.setAttribute('aria-pressed', String(btn.textContent === filter))
}
function element(tag, text, cls, parent) {
  const el = document.createElement(tag)
  el.className = cls
  el.textContent = text
  parent.append(el)
  return el
}
function render() {
  const total = state.tasks.length,
    done = state.tasks.filter((t) => t.done).length
  $('tasks-progress-chip').textContent = done + ' of ' + total + ' complete'
  $('completion').max = total || 1
  $('completion').value = done
  const query = $('task-query').value.trim().toLowerCase()
  let tasks = state.tasks.filter(
    (t) =>
      (filter === 'All' || !!t.done === (filter === 'Done')) &&
      String(t.title).toLowerCase().includes(query),
  )
  if ($('task-sort').value === 'Title')
    tasks.sort((a, b) => String(a.title).localeCompare(String(b.title)))
  if ($('task-sort').value === 'Priority')
    tasks.sort((a, b) => (ranks[a.priority] ?? 1) - (ranks[b.priority] ?? 1))
  list.replaceChildren()
  if (!tasks.length) {
    const blank = element('div', '', 'blank', list)
    blank.innerHTML =
      '<svg viewBox="0 0 48 48" width="42" stroke="currentColor" fill="none" stroke-width="2"><circle cx="24" cy="24" r="18" opacity=".32"/><path d="M15 24l6 6 13-14"/></svg>'
    element(
      'b',
      !total
        ? 'No tasks yet'
        : query
          ? 'No matches'
          : filter === 'Done'
            ? 'No completed tasks'
            : 'All caught up',
      '',
      blank,
    )
    element(
      'div',
      !total
        ? 'Add your first task above.'
        : query
          ? 'Try a different title or filter.'
          : 'Switch to All to see the full list.',
      'mute',
      blank,
    )
  }
  for (const task of tasks) {
    const row = element(
      'div',
      '',
      'task-row' + (task.done ? ' finished' : ''),
      list,
    )
    const toggle = element('button', task.done ? '✓' : '', 'toggle', row)
    toggle.setAttribute(
      'aria-label',
      (task.done ? 'Reopen ' : 'Complete ') + task.title,
    )
    toggle.setAttribute('aria-pressed', String(!!task.done))
    toggle.dataset.toggleId = task.id
    toggle.onclick = async () => {
      const updated = { ...task, done: !task.done }
      if (editing === task) editing = updated
      const next = state.tasks.map((t) => (t === task ? updated : t))
      const index = tasks.indexOf(task)
      await commit(next, task.done ? 'Task reopened' : 'Task completed')
      if (
        updated.done &&
        !document.documentElement.matches('.lite') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        document.querySelector('.flare')?.animate(
          [
            { transform: 'scale(.45)', opacity: 0 },
            { transform: 'scale(.75)', opacity: 0.9, offset: 0.3 },
            { transform: 'scale(1.28)', opacity: 0 },
          ],
          { duration: 680, easing: 'ease-out' },
        )
      }
      const rows = list.querySelectorAll('.toggle')
      ;(
        rows[index] ||
        rows[index - 1] ||
        $('filters').querySelector('[aria-pressed=true]')
      ).focus({ preventScroll: true })
    }
    const title = element('button', task.title, 'task-title', row)
    const tag = element('span', task.priority || 'Normal', 'priority', row)
    tag.dataset.level = task.priority
    const edit = element('button', 'Edit', 'edit', row)
    edit.setAttribute('aria-label', 'Edit ' + task.title)
    edit.onclick = title.onclick = () => {
      editing = task
      input.value = task.title
      priority.value = Object.hasOwn(ranks, task.priority)
        ? task.priority
        : 'Normal'
      $('save-task').textContent = 'Save changes'
      cancel.hidden = false
      note.textContent = ''
      input.focus()
      input.select()
    }
    const del = element('button', '×', 'remove', row)
    del.dataset.delId = task.id
    del.setAttribute('aria-label', 'Delete ' + task.title)
    del.onclick = async () => {
      if (!confirm('Delete this task?')) return
      if (editing === task) reset()
      await commit(
        state.tasks.filter((t) => t !== task),
        'Task deleted',
      )
    }
  }
}
async function commit(tasks, message) {
  note.textContent = 'Saving…'
  const next = { ...state, tasks }
  await saveSection('tasks', next)
  state = next
  render()
  note.textContent = message
}
form.onsubmit = async (e) => {
  e.preventDefault()
  const title = input.value.trim()
  if(title.length>150){ note.textContent="Task titles can have up to 150 characters.";return }
  if (!title) {
    input.focus()
    return
  }
  const value = { title, priority: priority.value }
  const next =
    editing !== null
      ? state.tasks.map((t) => (t === editing ? { ...t, ...value } : t))
      : [{ ...value, id: crypto.randomUUID(), done: false }, ...state.tasks]
  $('task-query').value = ''
  showFilter('All')
  await commit(next, editing !== null ? 'Changes saved' : 'Task added')
  reset()
  input.focus({ preventScroll: true })
}
cancel.onclick = () => {
  reset()
  input.focus()
}
form.onkeydown = (e) => {
  if (e.key === 'Escape') cancel.click()
}
for (const btn of $('filters').children)
  btn.onclick = () => {
    showFilter(btn.textContent)
    note.textContent = ''
    render()
  }
$('task-query').oninput = $('task-sort').onchange = () => {
  note.textContent = ''
  render()
}
render()
