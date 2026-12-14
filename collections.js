import { openSession, saveSection } from './session.js'
const data = await openSession(true)
let state = data.collections ?? { items: [] }
async function persist() {
  await saveSection('collections', state)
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

function renderShelf() {
  const grid = document.getElementById('shelf-grid')
  document.getElementById('col-count-chip').textContent =
    `${state.items.length} ${state.items.length === 1 ? 'ITEM' : 'ITEMS'} ON SHELF`

  if (!state.items.length) {
    grid.innerHTML = `
          <div class="card" style="grid-column:1/-1; text-align:center; padding:44px 20px;">
            <div style="font-size:18px; font-weight:700; margin-bottom:6px;">Your display shelf is empty</div>
            <div class="mute">Add watches, gadgets, books, sneakers, or collectibles above.</div>
          </div>
        `
    return
  }

  grid.innerHTML = state.items
    .map(
      (item) => `
        <article class="shelf-item-card">
          <button type="button" class="x shelf-del-btn" data-del-id="${escapeHtml(item.id)}" title="Remove from shelf">✕</button>
          <div class="shelf-emoji-orb">${escapeHtml(item.emoji || '✦')}</div>
          <div style="font-weight:700; font-size:16px;">${escapeHtml(item.name)}</div>
          <div class="mute">${escapeHtml(item.note || 'Curated Piece')}</div>
        </article>
      `,
    )
    .join('')
}

document.getElementById('col-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const emoji = document.getElementById('col-emoji').value.trim() || '✦'
  const name = document.getElementById('col-name').value.trim()
  const note = document.getElementById('col-note').value.trim()
  if (!name) return

  state.items.unshift({ id: Date.now().toString(36), emoji, name, note })
  document.getElementById('col-name').value = ''
  document.getElementById('col-note').value = ''
  renderShelf()
  await persist()
})

document.getElementById('shelf-grid').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-del-id]')
  if (!btn) return
  const id = btn.getAttribute('data-del-id')
  state.items = state.items.filter((x) => x.id !== id)
  renderShelf()
  await persist()
})

renderShelf()
