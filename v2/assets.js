const OPENING_COUNT_MS = 1200

import { openSession, saveSection, isDemoMode } from './session.js'
const data = await openSession(true)
let state = data.assets ?? { assets: [] }
if (
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !localStorage.getItem('lh-lite') &&
  window.WebGL2RenderingContext
)
  import('./signal-map.js').catch(() => {})

function computeTotals() {
  let totalCurrent = 0
  let totalBuy = 0
  for (const a of state.assets) {
    totalCurrent += Number(a.predictedValue) || 0
    totalBuy += Number(a.buyValue) || 0
  }
  const gain = totalCurrent - totalBuy
  const growthPct = totalBuy > 0 ? (gain / totalBuy) * 100 : 0
  return { totalCurrent, totalBuy, gain, growthPct }
}

async function persistState() {
  await saveSection('assets', state)
}

const fmtINR = (n) => {
  const sign = n < 0 ? '-' : ''
  return sign + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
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

function getCategoryCoverDataUri(category) {
  const themes = {
    House: {
      c1: '#1e293b',
      c2: '#0f172a',
      accent: '#38bdf8',
      icon: '⌂',
      label: 'RESIDENTIAL PROPERTY',
    },
    Land: {
      c1: '#142921',
      c2: '#091310',
      accent: '#34d399',
      icon: '◈',
      label: 'LAND & PLOT PARCEL',
    },
    Gold: {
      c1: '#2d2210',
      c2: '#120d06',
      accent: '#fbbf24',
      icon: '✦',
      label: 'GOLD & BULLION RESERVE',
    },
    Commercial: {
      c1: '#1f1b33',
      c2: '#0d0b18',
      accent: '#a78bfa',
      icon: '❖',
      label: 'COMMERCIAL ASSET',
    },
    Other: {
      c1: '#231f2e',
      c2: '#0e0c14',
      accent: '#f472b6',
      icon: '❖',
      label: 'VALUABLE HOLDING',
    },
  }
  const t = themes[category] || themes.Other
  const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="${t.c1}"/>
              <stop offset="100%" stop-color="${t.c2}"/>
            </linearGradient>
            <radialGradient id="r" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="900" height="600" fill="url(#g)"/>
          <rect width="900" height="600" fill="url(#r)"/>
          <circle cx="450" cy="270" r="110" fill="none" stroke="${t.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
          <circle cx="450" cy="270" r="155" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>
          <text x="450" y="292" text-anchor="middle" fill="${t.accent}" font-family="sans-serif" font-size="68">${t.icon}</text>
          <text x="450" y="425" text-anchor="middle" fill="#ffffff" fill-opacity="0.55" font-family="sans-serif" font-size="15" letter-spacing="5">${t.label}</text>
        </svg>
      `
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

function compressImageFile(file, maxWidth = 1280, quality = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        let w = img.width
        let h = img.height
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w)
          w = maxWidth
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => resolve(ev.target.result)
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })
}

let displayedTotal = 0
let displayedBuy = 0
let displayedGain = 0
let animFrameId = null

function renderHeroNumbers(animate = true, duration = 550) {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }

  const { totalCurrent, totalBuy, gain, growthPct } = computeTotals()
  const totalEl = document.getElementById('hero-total-assets')
  const buyEl = document.getElementById('hero-buy-total')
  const gainEl = document.getElementById('hero-gain-total')
  const countSubEl = document.getElementById('hero-count-sub')
  const growthSubEl = document.getElementById('hero-growth-sub')
  const viewBtn = document.getElementById('btn-view-assets')
  const mixPill = document.getElementById('assets-mix-pill')

  gainEl.classList.remove('pos', 'neg')
  gainEl.classList.add(gain >= 0 ? 'pos' : 'neg')

  const count = state.assets.length
  countSubEl.textContent = `${count} ${count === 1 ? 'asset' : 'assets'} recorded`
  growthSubEl.textContent = `${gain >= 0 ? '+' : ''}${growthPct.toFixed(1)}% overall growth`
  viewBtn.textContent = `View Assets (${count}) ↓`

  const uniqueCats = [
    ...new Set(state.assets.map((a) => a.category.toUpperCase())),
  ]
  mixPill.textContent = uniqueCats.length
    ? uniqueCats.join(' • ')
    : 'HOUSE • LAND • GOLD'

  const alreadyAtTarget =
    Math.abs(displayedTotal - totalCurrent) < 0.5 &&
    Math.abs(displayedBuy - totalBuy) < 0.5 &&
    Math.abs(displayedGain - gain) < 0.5

  if (!animate || alreadyAtTarget) {
    displayedTotal = totalCurrent
    displayedBuy = totalBuy
    displayedGain = gain
    totalEl.textContent = fmtINR(totalCurrent)
    buyEl.textContent = fmtINR(totalBuy)
    gainEl.textContent = `${gain >= 0 ? '+' : ''}${fmtINR(gain)}`
    return
  }

  const startTotal = displayedTotal
  const startBuy = displayedBuy
  const startGain = displayedGain
  const startTime = performance.now()

  function tick(now) {
    const elapsed = now - startTime
    const t = Math.min(1, elapsed / duration)
    const ease = 1 - Math.pow(1 - t, 4)

    displayedTotal = startTotal + (totalCurrent - startTotal) * ease
    displayedBuy = startBuy + (totalBuy - startBuy) * ease
    displayedGain = startGain + (gain - startGain) * ease

    totalEl.textContent = fmtINR(displayedTotal)
    buyEl.textContent = fmtINR(displayedBuy)
    gainEl.textContent = `${displayedGain >= 0 ? '+' : ''}${fmtINR(displayedGain)}`

    if (t < 1) {
      animFrameId = requestAnimationFrame(tick)
    } else {
      displayedTotal = totalCurrent
      displayedBuy = totalBuy
      displayedGain = gain
      totalEl.textContent = fmtINR(totalCurrent)
      buyEl.textContent = fmtINR(totalBuy)
      gainEl.textContent = `${gain >= 0 ? '+' : ''}${fmtINR(gain)}`
      animFrameId = null
    }
  }

  animFrameId = requestAnimationFrame(tick)
}

function playOpeningCountUp() {
  displayedTotal = 0
  displayedBuy = 0
  displayedGain = 0
  renderHeroNumbers(true, OPENING_COUNT_MS)
}

const showcaseLayer = document.getElementById('assets-showcase-layer')
const showcaseStack = document.getElementById('showcase-cards-stack')
const showcaseTotalBadge = document.getElementById('showcase-total-badge')
const filterGroup = document.getElementById('showcase-filter-group')
let activeFilter = 'all'

function renderShowcase() {
  const { totalCurrent } = computeTotals()
  showcaseTotalBadge.textContent = `Combined Value: ${fmtINR(totalCurrent)}`

  Array.from(filterGroup.querySelectorAll('[data-filter]')).forEach((btn) => {
    btn.classList.toggle(
      'is-active',
      btn.getAttribute('data-filter') === activeFilter,
    )
  })

  const filtered = state.assets.filter((item) => {
    if (activeFilter === 'all') return true
    if (activeFilter === 'Other')
      return !['House', 'Land', 'Gold'].includes(item.category)
    return item.category === activeFilter
  })

  if (!filtered.length) {
    showcaseStack.innerHTML = `
          <div class="card" style="text-align:center; padding:54px 24px;">
            <div style="font-size:20px; font-weight:700; margin-bottom:8px;">No assets in this view yet</div>
            <div class="mute" style="margin-bottom:18px;">Add your house, land plots, gold reserves, or other holdings with photos and valuations.</div>
            <button type="button" id="empty-showcase-add-btn">+ Add Your First Asset</button>
          </div>
        `
    document
      .getElementById('empty-showcase-add-btn')
      ?.addEventListener('click', () => openAssetModal())
    return
  }

  showcaseStack.innerHTML = filtered
    .map((asset) => {
      const photos =
        Array.isArray(asset.photos) && asset.photos.length
          ? asset.photos
          : [getCategoryCoverDataUri(asset.category)]
      const buy = Number(asset.buyValue) || 0
      const pred = Number(asset.predictedValue) || 0
      const diff = pred - buy
      const pct = buy > 0 ? ((diff / buy) * 100).toFixed(1) : '0.0'
      const mapsQuery = encodeURIComponent(asset.location || asset.title)

      const thumbsHtml =
        photos.length > 1
          ? `<div class="asset-gallery-thumbs" data-asset-id="${escapeHtml(asset.id)}">
                ${photos
                  .map(
                    (src, idx) => `
                    <button type="button" class="asset-gallery-thumb ${idx === 0 ? 'is-current' : ''}" data-photo-idx="${idx}">
                      <img src="${escapeHtml(src)}" alt="Photo ${idx + 1}" />
                    </button>
                  `,
                  )
                  .join('')}
              </div>`
          : ''

      return `
            <article class="asset-editorial-card" data-card-id="${escapeHtml(asset.id)}">
              <div class="asset-media-stage" data-zoom-src="${escapeHtml(photos[0])}">
                <img class="asset-main-photo" src="${escapeHtml(photos[0])}" alt="${escapeHtml(asset.title)}" />
                <div class="asset-media-vignette"></div>
                <span class="asset-category-badge">${escapeHtml(asset.category)}</span>
                <span class="asset-zoom-hint">⤢ Expand Photo</span>
                ${thumbsHtml}
              </div>

              <div class="asset-side-info">
                <div>
                  <a
                    class="asset-location-row"
                    href="https://www.google.com/maps/search/?api=1&query=${mapsQuery}"
                    target="_blank"
                    rel="noopener"
                  >
                    <span>📍 ${escapeHtml(asset.location)}</span>
                    <span style="opacity:0.7;">↗</span>
                  </a>
                  <h2 class="asset-card-title">${escapeHtml(asset.title)}</h2>
                  ${asset.purchaseDate ? `<div class="mute" style="margin-top:4px;">Acquired • ${escapeHtml(asset.purchaseDate)}</div>` : ''}
                </div>

                <div class="asset-valuation-grid">
                  <div class="asset-val-box">
                    <div class="k">Predicted Value</div>
                    <div class="v">${fmtINR(pred)}</div>
                  </div>
                  <div class="asset-val-box">
                    <div class="k">Value at Buy</div>
                    <div class="v" style="color:rgba(243,245,248,0.82);">${fmtINR(buy)}</div>
                  </div>
                </div>

                <div class="asset-growth-bar">
                  <span class="mute">Net Appreciation</span>
                  <strong class="${diff >= 0 ? 'pos' : 'neg'}" style="font-variant-numeric:tabular-nums;">
                    ${diff >= 0 ? '+' : ''}${fmtINR(diff)} (${diff >= 0 ? '+' : ''}${pct}%)
                  </strong>
                </div>

                ${
                  asset.specs || asset.notes
                    ? `<div class="asset-specs-text">
                        ${asset.specs ? `<div style="font-weight:600; color:#fff; margin-bottom:2px;">${escapeHtml(asset.specs)}</div>` : ''}
                        ${asset.notes ? `<div>${escapeHtml(asset.notes)}</div>` : ''}
                      </div>`
                    : ''
                }

                <div class="asset-card-actions">
                  <button type="button" class="ghost" style="flex:1;" data-edit-id="${escapeHtml(asset.id)}">Edit / Update Value</button>
                  <button type="button" class="ghost" style="color:var(--bad);" data-remove-id="${escapeHtml(asset.id)}">Remove</button>
                </div>
              </div>
            </article>
          `
    })
    .join('')
}

function openShowcase() {
  renderShowcase()
  showcaseLayer.hidden = false
  showcaseLayer.scrollTop = 0
}

function closeShowcase() {
  showcaseLayer.hidden = true
}

document
  .getElementById('btn-view-assets')
  .addEventListener('click', openShowcase)
document
  .getElementById('btn-close-showcase')
  .addEventListener('click', closeShowcase)
document
  .getElementById('btn-showcase-add')
  .addEventListener('click', () => openAssetModal())

window.addEventListener(
  'wheel',
  (e) => {
    if (!showcaseLayer.hidden || !assetModal.hidden || !lightbox.hidden) return
    if (e.deltaY > 45) openShowcase()
  },
  { passive: true },
)

filterGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]')
  if (!btn) return
  activeFilter = btn.getAttribute('data-filter')
  renderShowcase()
})

const lightbox = document.getElementById('photo-lightbox')
const lightboxImg = document.getElementById('lightbox-img')

showcaseStack.addEventListener('click', async (e) => {
  const thumbBtn = e.target.closest('[data-photo-idx]')
  if (thumbBtn) {
    e.stopPropagation()
    const card = thumbBtn.closest('.asset-editorial-card')
    const assetId = card?.getAttribute('data-card-id')
    const asset = state.assets.find((x) => x.id === assetId)
    const idx = Number(thumbBtn.getAttribute('data-photo-idx'))
    if (asset && asset.photos?.[idx]) {
      const mainImg = card.querySelector('.asset-main-photo')
      const stage = card.querySelector('.asset-media-stage')
      mainImg.src = asset.photos[idx]
      stage.setAttribute('data-zoom-src', asset.photos[idx])
      card.querySelectorAll('.asset-gallery-thumb').forEach((t, i) => {
        t.classList.toggle('is-current', i === idx)
      })
    }
    return
  }

  const mediaStage = e.target.closest('.asset-media-stage')
  if (mediaStage) {
    const src = mediaStage.getAttribute('data-zoom-src')
    if (src) {
      lightboxImg.src = src
      lightbox.hidden = false
    }
    return
  }

  const editBtn = e.target.closest('[data-edit-id]')
  if (editBtn) {
    const id = editBtn.getAttribute('data-edit-id')
    const asset = state.assets.find((x) => x.id === id)
    if (asset) openAssetModal(asset)
    return
  }

  const removeBtn = e.target.closest('[data-remove-id]')
  if (removeBtn) {
    if (removeBtn.dataset.armed !== '1') {
      removeBtn.dataset.armed = '1'
      removeBtn.textContent = 'Confirm Remove?'
      setTimeout(() => {
        if (removeBtn) {
          removeBtn.dataset.armed = ''
          removeBtn.textContent = 'Remove'
        }
      }, 3000)
      return
    }
    const id = removeBtn.getAttribute('data-remove-id')
    state.assets = state.assets.filter((x) => x.id !== id)
    renderShowcase()
    renderHeroNumbers(true, 500)
    await persistState()
  }
})

lightbox.addEventListener('click', () => {
  lightbox.hidden = true
  lightboxImg.removeAttribute('src')
})

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!lightbox.hidden) {
      lightbox.hidden = true
      lightboxImg.removeAttribute('src')
      return
    }
    if (!assetModal.hidden) {
      assetModal.hidden = true
      return
    }
    if (!showcaseLayer.hidden) {
      closeShowcase()
    }
  }
})

const assetModal = document.getElementById('asset-modal')
const modalTypeRow = document.getElementById('modal-type-row')
const titleInput = document.getElementById('asset-title')
const locationInput = document.getElementById('asset-location')
const buyValInput = document.getElementById('asset-buy-val')
const predValInput = document.getElementById('asset-pred-val')
const dateInput = document.getElementById('asset-date')
const specsInput = document.getElementById('asset-specs')
const notesInput = document.getElementById('asset-notes')
const fileInput = document.getElementById('asset-photo-files')
const urlInput = document.getElementById('asset-photo-url')
const previewStrip = document.getElementById('modal-photo-previews')

let editingAssetId = null
let selectedCategory = 'House'
let draftPhotos = []

function renderModalPhotoPreviews() {
  previewStrip.innerHTML = draftPhotos
    .map(
      (src, idx) => `
          <div class="photo-thumb-item">
            <img src="${escapeHtml(src)}" alt="Preview ${idx + 1}" />
            <button type="button" class="photo-thumb-del" data-del-photo="${idx}" title="Remove photo">✕</button>
          </div>
        `,
    )
    .join('')
}

previewStrip.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del-photo]')
  if (!del) return
  const idx = Number(del.getAttribute('data-del-photo'))
  draftPhotos.splice(idx, 1)
  renderModalPhotoPreviews()
})

modalTypeRow.addEventListener('click', (e) => {
  const pill = e.target.closest('[data-type]')
  if (!pill) return
  selectedCategory = pill.getAttribute('data-type')
  Array.from(modalTypeRow.querySelectorAll('[data-type]')).forEach((el) => {
    el.classList.toggle(
      'is-active',
      el.getAttribute('data-type') === selectedCategory,
    )
  })
})

if (!isDemoMode()) {
  const zone = fileInput.closest('label')
  zone.textContent = 'File uploads paused until private storage is configured.'
  zone.removeAttribute('for')
}
fileInput.addEventListener('change', async (e) => {
  if (!isDemoMode()) {
    fileInput.value = ''
    return alert(
      'New file uploads are paused until private storage is configured. Existing photos are preserved.',
    )
  }
  const files = Array.from(e.target.files || [])
  for (const f of files.slice(0, 6)) {
    if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 5000000) continue
    const compressed = await compressImageFile(f, 1280, 0.82)
    draftPhotos.push(compressed)
  }
  fileInput.value = ''
  renderModalPhotoPreviews()
})

document.getElementById('btn-add-photo-url').addEventListener('click', () => {
  const url = urlInput.value.trim()
  if (!/^https:\/\//i.test(url)) return alert('Use an HTTPS image URL.')
  draftPhotos.push(url)
  urlInput.value = ''
  renderModalPhotoPreviews()
})

function openAssetModal(assetToEdit = null) {
  editingAssetId = assetToEdit ? assetToEdit.id : null
  document.getElementById('asset-modal-title').textContent = assetToEdit
    ? 'Edit Asset'
    : 'Add New Asset'
  document.getElementById('btn-save-asset').textContent = assetToEdit
    ? 'Update Asset'
    : 'Save Asset'

  selectedCategory = assetToEdit?.category || 'House'
  Array.from(modalTypeRow.querySelectorAll('[data-type]')).forEach((el) => {
    el.classList.toggle(
      'is-active',
      el.getAttribute('data-type') === selectedCategory,
    )
  })

  titleInput.value = assetToEdit?.title || ''
  locationInput.value = assetToEdit?.location || ''
  buyValInput.value = assetToEdit?.buyValue ?? ''
  predValInput.value = assetToEdit?.predictedValue ?? ''
  dateInput.value = assetToEdit?.purchaseDate || ''
  specsInput.value = assetToEdit?.specs || ''
  notesInput.value = assetToEdit?.notes || ''
  urlInput.value = ''
  draftPhotos = Array.isArray(assetToEdit?.photos)
    ? [...assetToEdit.photos]
    : []

  renderModalPhotoPreviews()
  assetModal.hidden = false
  titleInput.focus()
}

document
  .getElementById('btn-open-add-asset')
  .addEventListener('click', () => openAssetModal())
document.getElementById('close-asset-modal').addEventListener('click', () => {
  assetModal.hidden = true
})
document.getElementById('btn-cancel-asset').addEventListener('click', () => {
  assetModal.hidden = true
})

assetModal.addEventListener('click', (e) => {
  if (e.target === assetModal) assetModal.hidden = true
})

document.getElementById('asset-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const title = titleInput.value.trim()
  const location = locationInput.value.trim()
  const buyValue = Math.round(parseFloat(buyValInput.value) || 0)
  const predictedValue = Math.round(parseFloat(predValInput.value) || 0)
  if (!title || !location) return

  const record = {
    id: editingAssetId || Date.now().toString(36),
    category: selectedCategory,
    title,
    location,
    buyValue,
    predictedValue,
    purchaseDate: dateInput.value.trim(),
    specs: specsInput.value.trim(),
    notes: notesInput.value.trim(),
    photos: [...draftPhotos],
    updatedAt: new Date().toISOString(),
  }

  if (editingAssetId) {
    const idx = state.assets.findIndex((x) => x.id === editingAssetId)
    if (idx !== -1) state.assets[idx] = record
  } else {
    state.assets.unshift(record)
  }

  assetModal.hidden = true
  renderHeroNumbers(true, 600)
  if (!showcaseLayer.hidden) renderShowcase()
  await persistState()
})

window.addEventListener('pageshow', (e) => {
  if (e.persisted) playOpeningCountUp()
})

playOpeningCountUp()
