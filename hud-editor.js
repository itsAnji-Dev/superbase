const $ = (id) => document.getElementById(id)
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
// Centers are fractions of the usable viewport. Size is in touch-friendly CSS pixels.
const controls = {
  stick: ['Move', 94, 12, 69, 17, 69],
  fire: ['Fire', 74, 91, 61, 86, 60],
  jump: ['Jump', 54, 92, 38, 88, 49],
  duck: ['Crouch', 56, 82, 38, 71, 49],
  aux: ['Reload', 59, 80, 62, 66, 61],
  zoom: ['Aim', 52, 69, 62, 50, 61],
  swap: ['Swap', 50, 80, 87, 68, 77],
  switchView: ['View', 48, 91, 87, 86, 77],
  leanLeft: ['Peek L', 46, 62, 85, 52, 40],
  leanRight: ['Peek R', 46, 70, 85, 68, 40],
  showScore: ['Score', 43, 5, 9, 8, 6],
  pingTeam: ['Signal', 46, 12, 9, 8, 14],
  openChat: ['Chat', 43, 4, 40, 8, 31],
  speaker: ['Sound', 43, 10, 40, 21, 31],
  mic: ['Mic', 43, 16, 40, 34, 31],
  pause: ['Pause', 44, 37, 89, 37, 92],
  quit: ['Exit', 43, 46, 89, 52, 92],
  radar: ['Map', 66, 8, 24, 14, 23],
}
const ids = Object.keys(controls)
const portrait = () => innerHeight > innerWidth
const preset = () => $('layout').value
const storageKey = () =>
  'iron:hud:1:' + preset() + ':' + (portrait() ? 'tall' : 'wide')
function defaults(id) {
  const [_, size, x, y, u, v] = controls[id]
  const claw = preset() === 'claw'
  const [cx, cy] =
    claw && id === 'fire'
      ? portrait()
        ? [26, 13]
        : [23, 13]
      : claw && ['jump', 'duck'].includes(id)
        ? [id === 'duck' ? 76 : 92, portrait() ? 33 : 36]
        : portrait()
          ? [u, v]
          : [x, y]
  return { x: cx / 100, y: cy / 100, size, alpha: 100 }
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey()))
    if (
      data &&
      ids.every((id) =>
        ['x', 'y', 'size', 'alpha'].every((k) =>
          Number.isFinite(data[id]?.[k]),
        ),
      )
    )
      return data
  } catch {}
  return null
}
function fresh() {
  return Object.fromEntries(ids.map((id) => [id, defaults(id)]))
}
export function layoutEditor() {
  const dlg = $('hudEditor'),
    bar = $('hudTools'),
    stage = $('hudGrid')
  let selected = 'fire',
    draft,
    drag,
    editingKey
  const orientations = new Map()
  const tiles = {}
  const bounds = () => stage.getBoundingClientRect()
  function place(el, item) {
    const rect = bounds()
    const size = Math.max(
      34,
      (clamp(item.size, 34, 152) * $('touchSize').value) / 100,
    )
    const r = size / 2 + 2
    const x = clamp(item.x * rect.width, r, rect.width - r),
      y = clamp(item.y * rect.height, r, rect.height - r)
    el.style.setProperty('--cx', rect.left + x + 'px')
    el.style.setProperty('--cy', rect.top + y + 'px')
    el.style.setProperty('--diameter', size + 'px')
    el.style.setProperty(
      '--strength',
      ((clamp(item.alpha, 20, 100) / 100) * $('opacity').value) / 100,
    )
  }
  function apply() {
    const data = load()
    document.body.classList.toggle('customHUD', !!data)
    if (data) for (const id of ids) place($(id), data[id])
    $('editLayout').textContent =
      (data ? 'Edit saved HUD' : 'Customize HUD') +
      ' · ' +
      (portrait() ? 'Portrait' : 'Landscape')
  }
  function paint() {
    const current = draft[selected]
    for (const id of ids) {
      place(tiles[id], draft[id])
      tiles[id].classList.toggle('selected', id === selected)
    }
    $('pickControl').value = selected
    $('diameter').value = current.size
    $('strength').value = current.alpha
    $('diameterOut').textContent = current.size
    $('strengthOut').textContent = current.alpha + '%'
  }
  for (const id of ids) {
    const real = $(id),
      name = controls[id][0]
    real.classList.add('hudPiece')
    const tile = document.createElement('button')
    tile.type = 'button'
    tile.className = 'hudPiece'
    tile.dataset.control = id
    tile.textContent = name
    tile.setAttribute('aria-label', 'Move ' + name)
    if (real.querySelector('svg'))
      tile.replaceChildren(real.querySelector('svg').cloneNode(true))
    if (id === 'stick') tile.replaceChildren(document.createElement('i'))
    tiles[id] = tile
    dlg.append(tile)
    $('pickControl').add(new Option(name, id))
    tile.onpointerdown = (e) => {
      if (drag) return
      e.preventDefault()
      selected = id
      const rect = tile.getBoundingClientRect()
      drag = {
        id,
        pointer: e.pointerId,
        x: e.clientX - rect.left - rect.width / 2,
        y: e.clientY - rect.top - rect.height / 2,
      }
      tile.setPointerCapture(e.pointerId)
      paint()
      dlg.classList.add('moving')
    }
    tile.onpointermove = (e) => {
      if (drag?.id !== id || drag.pointer !== e.pointerId) return
      const rect = bounds(),
        item = draft[id]
      item.x = clamp((e.clientX - drag.x - rect.left) / rect.width, 0, 1)
      item.y = clamp((e.clientY - drag.y - rect.top) / rect.height, 0, 1)
      place(tile, item)
    }
    tile.onlostpointercapture = () => {
      drag = null
      dlg.classList.remove('moving')
    }
    tile.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      selected = id
      const item = draft[id]
      item.x = clamp(
        item.x +
          (((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')) * 2) /
            innerWidth,
        0,
        1,
      )
      item.y = clamp(
        item.y +
          (((e.key === 'ArrowDown') - (e.key === 'ArrowUp')) * 2) / innerHeight,
        0,
        1,
      )
      paint()
    }
  }
  $('pickControl').onchange = (e) => {
    selected = e.target.value
    paint()
  }
  $('diameter').oninput = (e) => {
    draft[selected].size = +e.target.value
    paint()
  }
  $('strength').oninput = (e) => {
    draft[selected].alpha = +e.target.value
    paint()
  }
  $('undoControl').onclick = () => {
    draft[selected] = defaults(selected)
    paint()
  }
  $('undoAll').onclick = () => {
    draft = fresh()
    paint()
  }
  $('moveTools').onclick = () => bar.classList.toggle('below')
  $('cancelHUD').onclick = () => dlg.close()
  $('saveHUD').onclick = () => {
    try {
      localStorage.setItem(editingKey, JSON.stringify(draft))
      dlg.close()
      apply()
    } catch {
      $('hudHint').textContent = 'Cannot save. Check browser storage.'
    }
  }
  $('clearLayout').onclick = () => {
    try {
      localStorage.removeItem(storageKey())
      apply()
    } catch {
      $('clearLayout').textContent = 'Storage unavailable'
    }
  }
  function open() {
    editingKey = storageKey()
    draft = orientations.get(editingKey) || load() || fresh()
    $('hudHint').textContent = 'Drag to move'
    for (const id of ['openChat', 'speaker', 'mic']) {
      const icon = $(id).querySelector('svg')
      if (icon) tiles[id].replaceChildren(icon.cloneNode(true))
    }
    if (!dlg.open) dlg.showModal()
    paint()
  }
  $('editLayout').onclick = open
  dlg.onclose = () => {
    orientations.clear()
    drag = null
    dlg.classList.remove('moving')
  }
  addEventListener('resize', () => {
    apply()
    if (dlg.open) {
      if (editingKey !== storageKey()) {
        orientations.set(editingKey, draft)
        drag = null
        dlg.classList.remove('moving')
        open()
      } else paint()
    }
  })
  for (const id of ['layout', 'touchSize', 'opacity'])
    $(id).addEventListener('input', apply)
  $('restoreDefaults').addEventListener('click', apply)
  apply()
  return { apply, close: () => dlg.close() }
}
