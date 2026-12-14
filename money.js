const OPENING_COUNT_MS = 1200

const CATEGORIES = {
  income: ['Salary', 'Trading', 'Freelance', 'Transfer', 'Other'],
  expense: ['Food', 'Travel', 'Bills', 'Shopping', 'Home', 'Other'],
}

import { openSession, saveSection } from './session.js'
const data = await openSession(true)
let state = data.money ?? { entries: [] }
if (
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !localStorage.getItem('lh-lite') &&
  window.WebGL2RenderingContext
)
  import('./money-3d.js').catch(() => {})

function computeTotals() {
  let income = 0
  let expense = 0
  let inCount = 0
  let outCount = 0

  for (const item of state.entries) {
    const amt = Number(item.amount) || 0
    if (item.type === 'income') {
      income += amt
      inCount++
    } else {
      expense += amt
      outCount++
    }
  }

  const net = income - expense
  const savingsRate =
    income > 0
      ? Math.max(0, Math.round(((income - expense) / income) * 100))
      : 0
  return { income, expense, net, inCount, outCount, savingsRate }
}

async function persistState() {
  await saveSection('money', state)
}

const fmtINR = (n) => {
  const sign = n < 0 ? '-' : ''
  return sign + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
}

let displayedNet = 0
let displayedIncome = 0
let displayedExpense = 0
let animFrameId = null

function renderNumbers(animate = true, duration = 550) {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }

  const { income, expense, net, inCount, outCount, savingsRate } =
    computeTotals()

  const netEl = document.getElementById('hero-net-balance')
  const incEl = document.getElementById('hero-income')
  const expEl = document.getElementById('hero-expense')
  const incSubEl = document.getElementById('hero-income-sub')
  const expSubEl = document.getElementById('hero-expense-sub')
  const savingsPill = document.getElementById('savings-status-pill')

  incSubEl.textContent = `${inCount} ${inCount === 1 ? 'credit' : 'credits'} logged`
  expSubEl.textContent = `${outCount} ${outCount === 1 ? 'debit' : 'debits'} logged`
  savingsPill.textContent = `SAVINGS RATE • ${savingsRate}%`

  const alreadyAtTarget =
    Math.abs(displayedNet - net) < 0.5 &&
    Math.abs(displayedIncome - income) < 0.5 &&
    Math.abs(displayedExpense - expense) < 0.5

  if (!animate || alreadyAtTarget) {
    displayedNet = net
    displayedIncome = income
    displayedExpense = expense
    netEl.textContent = fmtINR(net)
    incEl.textContent = `+${fmtINR(income)}`
    expEl.textContent = `-${fmtINR(expense)}`
    return
  }

  const startNet = displayedNet
  const startInc = displayedIncome
  const startExp = displayedExpense
  const startTime = performance.now()

  function tick(now) {
    const elapsed = now - startTime
    const t = Math.min(1, elapsed / duration)
    const ease = 1 - Math.pow(1 - t, 4)

    displayedNet = startNet + (net - startNet) * ease
    displayedIncome = startInc + (income - startInc) * ease
    displayedExpense = startExp + (expense - startExp) * ease

    netEl.textContent = fmtINR(displayedNet)
    incEl.textContent = `+${fmtINR(displayedIncome)}`
    expEl.textContent = `-${fmtINR(displayedExpense)}`

    if (t < 1) {
      animFrameId = requestAnimationFrame(tick)
    } else {
      displayedNet = net
      displayedIncome = income
      displayedExpense = expense
      netEl.textContent = fmtINR(net)
      incEl.textContent = `+${fmtINR(income)}`
      expEl.textContent = `-${fmtINR(expense)}`
      animFrameId = null
    }
  }

  animFrameId = requestAnimationFrame(tick)
}

function playOpeningCountUp() {
  displayedNet = 0
  displayedIncome = 0
  displayedExpense = 0
  renderNumbers(true, OPENING_COUNT_MS)
}

// Add Income / Expense Modal Controls
const txModal = document.getElementById('tx-modal')
const txAmountInput = document.getElementById('tx-amount')
const txNoteInput = document.getElementById('tx-note')
const chipsContainer = document.getElementById('tx-category-chips')

let activeTxType = 'expense'
let selectedCategory = 'Food'

function renderCategoryChips() {
  const list = CATEGORIES[activeTxType]
  if (!list.includes(selectedCategory)) selectedCategory = list[0]
  chipsContainer.innerHTML = list
    .map(
      (cat) => `
          <button
            type="button"
            class="cat-chip ${cat === selectedCategory ? 'is-selected' : ''}"
            data-cat="${cat}"
          >${cat}</button>
        `,
    )
    .join('')
}

chipsContainer.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-cat]')
  if (!chip) return
  selectedCategory = chip.getAttribute('data-cat')
  renderCategoryChips()
})

function openTxModal(type) {
  activeTxType = type
  document.getElementById('tx-modal-title').textContent =
    type === 'income' ? 'Add Income (₹)' : 'Log Expense (₹)'
  document.getElementById('tx-submit-btn').textContent =
    type === 'income' ? 'Add Income' : 'Save Expense'
  txAmountInput.value = ''
  txNoteInput.value = ''
  selectedCategory = CATEGORIES[type][0]
  renderCategoryChips()
  txModal.hidden = false
  txAmountInput.focus()
}

document
  .getElementById('btn-add-income')
  .addEventListener('click', () => openTxModal('income'))
document
  .getElementById('btn-add-expense')
  .addEventListener('click', () => openTxModal('expense'))
document.getElementById('close-tx-modal').addEventListener('click', () => {
  txModal.hidden = true
})
document.getElementById('cancel-tx-btn').addEventListener('click', () => {
  txModal.hidden = true
})

document.getElementById('tx-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const rawVal = parseFloat(txAmountInput.value)
  if (!Number.isFinite(rawVal) || rawVal < 1 || rawVal >= 1e13) return

  const amount = Math.round(rawVal)
  const note = txNoteInput.value.trim() || selectedCategory

  state.entries.unshift({
    id: Date.now().toString(36),
    type: activeTxType,
    amount,
    category: selectedCategory,
    note,
    ts: new Date().toISOString(),
  })

  txModal.hidden = true
  renderNumbers(true, 550)
  await persistState()
})

// Ledger Modal Controls
const ledgerModal = document.getElementById('ledger-modal')
const filterAllBtn = document.getElementById('filter-all-btn')
const filterInBtn = document.getElementById('filter-in-btn')
const filterOutBtn = document.getElementById('filter-out-btn')
let ledgerFilter = 'all'

function escapeHtml(s) {
  return String(s).replace(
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

function renderLedger() {
  const listEl = document.getElementById('ledger-list')
  filterAllBtn.classList.toggle('ghost', ledgerFilter !== 'all')
  filterInBtn.classList.toggle('ghost', ledgerFilter !== 'income')
  filterOutBtn.classList.toggle('ghost', ledgerFilter !== 'expense')

  const filtered = state.entries.filter((item) =>
    ledgerFilter === 'all' ? true : item.type === ledgerFilter,
  )

  if (!filtered.length) {
    listEl.innerHTML =
      '<div class="mute" style="padding:20px 0; text-align:center;">No transactions in this view yet.</div>'
    return
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const isIncome = item.type === 'income'
      const dateStr = new Date(item.ts).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
      return `
            <div class="li">
              <div class="g">
                <div style="font-weight:600;">${escapeHtml(item.note)}</div>
                <div class="mute">${escapeHtml(item.category)} • ${dateStr}</div>
              </div>
              <div class="${isIncome ? 'pos' : 'neg'}" style="font-weight:700; font-variant-numeric:tabular-nums;">
                ${isIncome ? '+' : '-'}${fmtINR(item.amount)}
              </div>
              <button class="x" type="button" data-del-id="${escapeHtml(item.id)}" title="Remove entry">✕</button>
            </div>
          `
    })
    .join('')
}

document.getElementById('btn-open-ledger').addEventListener('click', () => {
  ledgerFilter = 'all'
  renderLedger()
  ledgerModal.hidden = false
})
document.getElementById('close-ledger-modal').addEventListener('click', () => {
  ledgerModal.hidden = true
})
document.getElementById('done-ledger-btn').addEventListener('click', () => {
  ledgerModal.hidden = true
})

filterAllBtn.addEventListener('click', () => {
  ledgerFilter = 'all'
  renderLedger()
})
filterInBtn.addEventListener('click', () => {
  ledgerFilter = 'income'
  renderLedger()
})
filterOutBtn.addEventListener('click', () => {
  ledgerFilter = 'expense'
  renderLedger()
})

document.getElementById('ledger-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-del-id]')
  if (!btn) return
  const id = btn.getAttribute('data-del-id')
  const idx = state.entries.findIndex((x) => x.id === id)
  if (idx === -1) return

  state.entries.splice(idx, 1)
  renderLedger()
  renderNumbers(true, 500)
  await persistState()
})

document
  .getElementById('reset-money-btn')
  .addEventListener('click', async () => {
    if (!confirm('Delete the entire ledger? Export a backup first.')) return
    state = { ...state, entries: [] }
    renderLedger()
    renderNumbers(true, 450)
    await persistState()
  })

;[txModal, ledgerModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.hidden = true
  })
})

window.addEventListener('pageshow', (e) => {
  if (e.persisted) playOpeningCountUp()
})

playOpeningCountUp()
