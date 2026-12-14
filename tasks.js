import { openSession, saveSection } from './session.js'
const data = await openSession(true)
let state = data.tasks ?? { tasks: [] }
async function persist() {
  await saveSection('tasks', state)
}

function escapeHtml(s) {
  return String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  )
}

function renderTasks() {
  const listEl = document.getElementById('tasks-list')
  const doneCount = state.tasks.filter((t) => t.done).length
  document.getElementById('tasks-progress-chip').textContent =
    `${doneCount} / ${state.tasks.length} COMPLETED`

  if (!state.tasks.length) {
    listEl.innerHTML =
      '<div class="mute" style="padding:24px 0; text-align:center;">No tasks yet. Add your top priority above.</div>'
    return
  }

  listEl.innerHTML = state.tasks
    .map(
      (t) => `
        <div class="li">
          <button type="button" class="ghost" style="padding:6px 10px; border-radius:10px;" data-toggle-id="${escapeHtml(t.id)}">
            ${t.done ? '✓' : '○'}
          </button>
          <div class="g">
            <div style="font-weight:600; ${t.done ? 'text-decoration:line-through; opacity:0.5;' : ''}">${escapeHtml(t.title)}</div>
            <div class="mute">${escapeHtml(t.priority || 'Normal')}</div>
          </div>
          <button type="button" class="x" data-del-id="${escapeHtml(t.id)}" title="Delete task">✕</button>
        </div>
      `,
    )
    .join('')
}

document.getElementById('task-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const input = document.getElementById('task-input')
  const priority = document.getElementById('task-priority').value
  const title = input.value.trim()
  if (!title) return

  state.tasks.unshift({
    id: Date.now().toString(36),
    title,
    priority,
    done: false,
  })
  input.value = ''
  renderTasks()
  await persist()
})

document.getElementById('tasks-list').addEventListener('click', async (e) => {
  const toggleBtn = e.target.closest('[data-toggle-id]')
  if (toggleBtn) {
    const id = toggleBtn.getAttribute('data-toggle-id')
    const task = state.tasks.find((x) => x.id === id)
    if (task) task.done = !task.done
    renderTasks()
    await persist()
    return
  }

  const delBtn = e.target.closest('[data-del-id]')
  if (delBtn) {
    const id = delBtn.getAttribute('data-del-id')
    state.tasks = state.tasks.filter((x) => x.id !== id)
    renderTasks()
    await persist()
  }
})

renderTasks()
