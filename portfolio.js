import { openSession, saveSection } from './session.js'
const data = await openSession(true)
let state = data.portfolio ?? { projects: [] }
async function persist() {
  await saveSection('portfolio', state)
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

function renderProjects() {
  const grid = document.getElementById('projects-grid')
  grid.innerHTML = state.projects
    .map(
      (p) => `
        <article class="project-glass-card">
          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
              <span class="tag-pill">${escapeHtml(p.stack)}</span>
              <button type="button" class="x" data-del-id="${escapeHtml(p.id)}" title="Remove project">✕</button>
            </div>
            <h3 style="margin:0 0 8px; font-size:20px;">${escapeHtml(p.title)}</h3>
            <p class="mute" style="margin:0; line-height:1.55;">${escapeHtml(p.desc || '')}</p>
          </div>
          ${/^https:\/\//i.test(p.url) ? `<a class="hud-pill-btn" style="align-self:flex-start; border:1px solid rgba(255,255,255,0.2);" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">Launch Project ↗</a>` : ''}
        </article>
      `,
    )
    .join('')
}

const modal = document.getElementById('proj-modal')
document.getElementById('btn-open-proj-modal').addEventListener('click', () => {
  modal.hidden = false
})
document.getElementById('close-proj-modal').addEventListener('click', () => {
  modal.hidden = true
})
document.getElementById('cancel-proj-btn').addEventListener('click', () => {
  modal.hidden = true
})
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.hidden = true
})

document.getElementById('proj-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const title = document.getElementById('proj-title').value.trim()
  const stack = document.getElementById('proj-stack').value.trim()
  const url = document.getElementById('proj-url').value.trim()
  const desc = document.getElementById('proj-desc').value.trim()
  if (!title) return

  state.projects.unshift({
    id: Date.now().toString(36),
    title,
    stack,
    url,
    desc,
  })
  modal.hidden = true
  e.target.reset()
  renderProjects()
  await persist()
})

document
  .getElementById('projects-grid')
  .addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-del-id]')
    if (!btn) return
    const id = btn.getAttribute('data-del-id')
    state.projects = state.projects.filter((x) => x.id !== id)
    renderProjects()
    await persist()
  })

renderProjects()
