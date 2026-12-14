const DEFAULT_FX = 0
const OPENING_COUNT_MS = 1650

let state = {
  usd: 0,
  inr: 0,
  fxRate: DEFAULT_FX,
  customFx: false,
  logs: [],
}

let activeCurrency = 'USD'
let activeMode = 'delta'
let displayedTotalInr = 0
let displayedUsd = 0
let displayedInr = 0
let animFrameId = null
let isAnimating = false

import { openSession, saveSection } from './session.js'
const data = await openSession(true)
state = { ...state, ...data.investEarnings }
async function persistState() {
  await saveSection('investEarnings', state)
}
if (
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !localStorage.getItem('lh-lite') &&
  window.WebGL2RenderingContext
)
  import('./signal-map.js').catch(() => {})

async function refreshLiveFxRate() {
  if (state.customFx) return
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD')
    if (!res.ok) return
    const data = await res.json()
    const rate = Number(data?.rates?.INR)
    if (!state.customFx && rate && rate > 50 && rate < 200) {
      state.fxRate = Number(rate.toFixed(2))
      state.rateSource = ' (Delayed · ER-API)'
      if (!isAnimating) renderNumbers(false)
    }
  } catch (_) {}
}

const fmtINR = (n) => {
  const sign = n < 0 ? '-' : ''
  return sign + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
}

const fmtUSD = (n) => {
  const sign = n < 0 ? '-' : ''
  return (
    sign +
    '$' +
    Math.abs(n).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

function applyColorClass(el, value) {
  el.classList.remove('pos', 'neg')
  if (value > 0.004) el.classList.add('pos')
  else if (value < -0.004) el.classList.add('neg')
}

function renderNumbers(animate = true, duration = 550) {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
    isAnimating = false
  }

  const targetUsd = Number(state.usd) || 0
  const targetInr = Number(state.inr) || 0
  const targetTotalInr = targetInr + targetUsd * state.fxRate

  const totalEl = document.getElementById('hero-total-inr')
  const usdEl = document.getElementById('hero-usd')
  const inrEl = document.getElementById('hero-inr')
  const usdSubEl = document.getElementById('hero-usd-inr-sub')
  const entriesSubEl = document.getElementById('hero-entries-sub')
  const fxPillEl = document.getElementById('fx-status-pill')

  applyColorClass(usdEl, targetUsd)
  applyColorClass(inrEl, targetInr)

  entriesSubEl.textContent = `${state.logs.length} ${state.logs.length === 1 ? 'update' : 'updates'} logged`
  fxPillEl.textContent = !state.fxRate
    ? 'Set FX rate · INR only'
    : `USD/INR • ₹${state.fxRate.toFixed(2)}${state.customFx ? ' (Manual)' : state.rateSource || ' (Saved estimate)'}`

  const isAlreadyAtTarget =
    Math.abs(displayedTotalInr - targetTotalInr) < 0.01 &&
    Math.abs(displayedUsd - targetUsd) < 0.001 &&
    Math.abs(displayedInr - targetInr) < 0.01

  if (!animate || isAlreadyAtTarget) {
    displayedTotalInr = targetTotalInr
    displayedUsd = targetUsd
    displayedInr = targetInr
    totalEl.textContent = fmtINR(targetTotalInr)
    usdEl.textContent = fmtUSD(targetUsd)
    inrEl.textContent = fmtINR(targetInr)
    usdSubEl.textContent = !state.fxRate
      ? 'USD excluded until rate is set'
      : `≈ ${fmtINR(targetUsd * state.fxRate)} @ ₹${state.fxRate.toFixed(2)}/$`
    return
  }

  const startTotal = displayedTotalInr
  const startUsd = displayedUsd
  const startInr = displayedInr
  const startTime = performance.now()
  isAnimating = true

  function tick(now) {
    const elapsed = now - startTime
    const t = Math.min(1, elapsed / duration)
    const ease = 1 - Math.pow(1 - t, 4)

    const liveTargetTotalInr = targetInr + targetUsd * state.fxRate
    displayedTotalInr = startTotal + (liveTargetTotalInr - startTotal) * ease
    displayedUsd = startUsd + (targetUsd - startUsd) * ease
    displayedInr = startInr + (targetInr - startInr) * ease

    totalEl.textContent = fmtINR(displayedTotalInr)
    usdEl.textContent = fmtUSD(displayedUsd)
    inrEl.textContent = fmtINR(displayedInr)
    usdSubEl.textContent = !state.fxRate
      ? 'USD excluded until rate is set'
      : `≈ ${fmtINR(displayedUsd * state.fxRate)} @ ₹${state.fxRate.toFixed(2)}/$`
    fxPillEl.textContent = !state.fxRate
      ? 'Set FX rate · INR only'
      : `USD/INR • ₹${state.fxRate.toFixed(2)}${state.customFx ? ' (Manual)' : state.rateSource || ' (Saved estimate)'}`

    if (t < 1) {
      animFrameId = requestAnimationFrame(tick)
    } else {
      displayedTotalInr = liveTargetTotalInr
      displayedUsd = targetUsd
      displayedInr = targetInr
      totalEl.textContent = fmtINR(liveTargetTotalInr)
      usdEl.textContent = fmtUSD(targetUsd)
      inrEl.textContent = fmtINR(targetInr)
      usdSubEl.textContent = !state.fxRate
        ? 'USD excluded until rate is set'
        : `≈ ${fmtINR(targetUsd * state.fxRate)} @ ₹${state.fxRate.toFixed(2)}/$`
      animFrameId = null
      isAnimating = false
    }
  }

  animFrameId = requestAnimationFrame(tick)
}

function playOpeningCountUp() {
  displayedTotalInr = 0
  displayedUsd = 0
  displayedInr = 0
  renderNumbers(true, OPENING_COUNT_MS)
}

const updateModal = document.getElementById('update-modal')
const historyModal = document.getElementById('history-modal')
const amountInput = document.getElementById('earning-amount')
const noteInput = document.getElementById('earning-note')
const modeDeltaBtn = document.getElementById('mode-delta-btn')
const modeExactBtn = document.getElementById('mode-exact-btn')
const amountLabel = document.getElementById('amount-label')

function setUpdateMode(mode) {
  activeMode = mode
  const sym = activeCurrency === 'USD' ? '$' : '₹'
  if (mode === 'delta') {
    modeDeltaBtn.classList.remove('ghost')
    modeExactBtn.classList.add('ghost')
    amountLabel.textContent = `Amount earned in ${activeCurrency} (${sym}) — use − for loss`
    amountInput.value = ''
    amountInput.placeholder =
      activeCurrency === 'USD' ? 'e.g. 42.50 or -15' : 'e.g. 3500 or -800'
  } else {
    modeExactBtn.classList.remove('ghost')
    modeDeltaBtn.classList.add('ghost')
    amountLabel.textContent = `Set exact cumulative ${activeCurrency} (${sym}) earnings`
    amountInput.value = activeCurrency === 'USD' ? state.usd : state.inr
    amountInput.placeholder = 'Enter total earned'
  }
  amountInput.focus()
  amountInput.select()
}

function openUpdateModal(currency) {
  activeCurrency = currency
  document.getElementById('update-modal-title').textContent =
    currency === 'USD'
      ? 'US Investing Earnings ($)'
      : 'Indian Investing Earnings (₹)'
  noteInput.value = ''
  updateModal.hidden = false
  setUpdateMode('delta')
}

document
  .getElementById('btn-update-usd')
  .addEventListener('click', () => openUpdateModal('USD'))
document
  .getElementById('btn-update-inr')
  .addEventListener('click', () => openUpdateModal('INR'))
document.getElementById('close-update-modal').addEventListener('click', () => {
  updateModal.hidden = true
})
document.getElementById('cancel-update-btn').addEventListener('click', () => {
  updateModal.hidden = true
})
modeDeltaBtn.addEventListener('click', () => setUpdateMode('delta'))
modeExactBtn.addEventListener('click', () => setUpdateMode('exact'))

document.getElementById('update-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const val = parseFloat(amountInput.value)
  if (Number.isNaN(val)) return

  const note = noteInput.value.trim()
  let delta = val

  if (activeCurrency === 'USD') {
    if (activeMode === 'exact') {
      delta = Number((val - state.usd).toFixed(2))
      state.usd = Number(val.toFixed(2))
    } else {
      state.usd = Number((state.usd + val).toFixed(2))
    }
  } else {
    if (activeMode === 'exact') {
      delta = Math.round(val - state.inr)
      state.inr = Math.round(val)
    } else {
      state.inr = Math.round(state.inr + val)
    }
  }

  state.logs.unshift({
    id: Date.now().toString(36),
    currency: activeCurrency,
    mode: activeMode,
    delta,
    totalAfter: activeCurrency === 'USD' ? state.usd : state.inr,
    note:
      note || (activeMode === 'exact' ? 'Total adjusted' : 'Earnings update'),
    ts: new Date().toISOString(),
  })

  updateModal.hidden = true
  renderNumbers(true, 550)
  await persistState()
})

function renderHistoryList() {
  const listEl = document.getElementById('history-list')
  document.getElementById('fx-rate-input').value = state.fxRate

  if (!state.logs.length) {
    listEl.innerHTML =
      '<div class="mute" style="padding:18px 0; text-align:center;">No earnings updates logged yet.</div>'
    return
  }

  listEl.innerHTML = state.logs
    .map((item) => {
      const isUsd = item.currency === 'USD'
      const formattedDelta = isUsd
        ? `${item.delta >= 0 ? '+' : ''}${fmtUSD(item.delta)}`
        : `${item.delta >= 0 ? '+' : ''}${fmtINR(item.delta)}`
      const cls = item.delta >= 0 ? 'pos' : 'neg'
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
              <div class="mute">${escapeHtml(item.currency)} • ${dateStr}</div>
            </div>
            <div class="${cls}" style="font-weight:700; font-variant-numeric:tabular-nums;">
              ${formattedDelta}
            </div>
            <button class="x" type="button" data-del-id="${escapeHtml(item.id)}" title="Remove entry">✕</button>
          </div>
        `
    })
    .join('')
}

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

document.getElementById('btn-open-history').addEventListener('click', () => {
  renderHistoryList()
  historyModal.hidden = false
})
document.getElementById('close-history-modal').addEventListener('click', () => {
  historyModal.hidden = true
})
document.getElementById('done-history-btn').addEventListener('click', () => {
  historyModal.hidden = true
})

document.getElementById('save-fx-btn').addEventListener('click', async () => {
  const r = parseFloat(document.getElementById('fx-rate-input').value)
  if (Number.isFinite(r) && r > 0) {
    state.fxRate = Number(r.toFixed(2))
    state.customFx = true
    renderNumbers(true, 550)
    await persistState()
  }
})

document.getElementById('history-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-del-id]')
  if (!btn) return
  const id = btn.getAttribute('data-del-id')
  const idx = state.logs.findIndex((x) => x.id === id)
  if (idx === -1) return

  const entry = state.logs[idx]
  if (entry.currency === 'USD') {
    state.usd = Number((state.usd - entry.delta).toFixed(2))
  } else {
    state.inr = Math.round(state.inr - entry.delta)
  }
  state.logs.splice(idx, 1)

  renderHistoryList()
  renderNumbers(true, 550)
  await persistState()
})

document.getElementById('reset-all-btn').addEventListener('click', async () => {
  if (!confirm('Delete all earnings and history? Export a backup first.'))
    return
  state = {
    ...state,
    usd: 0,
    inr: 0,
    fxRate: state.fxRate,
    customFx: state.customFx,
    logs: [],
  }
  renderHistoryList()
  renderNumbers(true, 450)
  await persistState()
})

;[updateModal, historyModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.hidden = true
  })
})

window.addEventListener('pageshow', (e) => {
  if (e.persisted) playOpeningCountUp()
})

playOpeningCountUp()
refreshLiveFxRate()
