import { radio } from './radio.js'
import { rosterChange, guestPreview, applyChange } from './career.js'
import { modes, kits, arenas, match } from './battle.js'
const $ = (id) => document.getElementById(id)
function el(tag, str, cls = '') {
  const item = document.createElement(tag)
  item.textContent = str
  item.className = cls
  return item
}
function button(label, click) {
  const b = el('button', label)
  b.onclick = click
  return b
}
const sides = ['Falcon', 'Raven']
const calls = [
  'On my way',
  'Need help',
  'Hold here',
  'Push now',
  'Nice shot',
  'Good game',
]
function scores(root, m, i) {
  root.replaceChildren()
  const head = el('div', '', 'scorer')
  head.append(
    el('small', 'Operator'),
    el('small', 'K'),
    el('small', 'D'),
    el('small', 'Pts'),
  )
  root.append(head)
  for (const p of [...m.players].sort(
    (a, b) => m.teams[b.team] - m.teams[a.team] || b.kills - a.kills,
  )) {
    const row = el(
      'div',
      '',
      'scorer ' + (p.team === m.players[i].team ? 'ally' : 'enemy'),
    )
    row.append(
      el(
        'span',
        (p === m.players[i] ? 'You' : p.name) + (p.bot ? ' · AI' : ''),
      ),
      el('span', p.kills),
      el('span', p.deaths),
      el('strong', Math.floor(m.teams[p.team])),
    )
    root.append(row)
  }
}
function guestKey() {
  let key = localStorage.getItem('iron:session')
  if (!/^[a-f0-9]{64}$/.test(key || '')) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('')
    localStorage.setItem('iron:session', key)
  }
  return key
}
export function createLobby({
  local,
  build,
  casual,
  read,
  begin,
  snapshot,
  exit,
  unlock,
}) {
  const url = new URL(location.href),
    invite = url.searchParams.get('room')?.toUpperCase()

  const key = guestKey(),
    path = local
      ? 'ws://127.0.0.1:8787/play'
      : 'wss://lifehub-iron-relay.onrender.com/play'
  let name =
    localStorage.getItem('iron:callsign') ||
    'Scout ' + key.slice(0, 4).toUpperCase()
  let kit = Number(localStorage.getItem('iron:kit')) === 1 ? 1 : 0
  let mode = 'duel',
    active = 'play',
    socket,
    me,
    r,
    friendInvite,
    direct,
    seat = 0,
    timeout,
    retry,
    retries = 0,
    online = false,
    solo = false,
    lastResult,
    latency = 0,
    lastPong,
    requestTime = 0,
    kills = 0,
    medalUntil = 0,
    attempt = 0,
    signal = '',
    signalUntil = 0,
    quiet = localStorage.getItem('iron:quiet') === 'yes'
  let account,
    career,
    xpKey = 'relay:guest',
    busy = false
  const game = () => ({
    mode,
    map: $('map').selectedIndex,
    level: $('difficulty').selectedIndex,
  })
  const send = (type, data = {}) => {
    if (socket?.readyState === 1 && (type === 'hello' || me)) {
      if (['create', 'join', 'queue'].includes(type)) busy = true
      socket.send(JSON.stringify({ type, ...data }))
      return true
    }
    return false
  }

  const teamSend = (type, data) =>
    r?.teamRadio && send(type, { ...data, code: r.code, seat })
  const audioRoom = radio(teamSend)
  const icons = {
    play: 'M4 3l16 9L4 21z',
    armory: 'M3 6h16l3 3v2H13l1 6H9l-1-6H3z M17 6V3h-5v3',
    career: 'M5 3h14v12l-7 6-7-6z M9 10l2 2 4-5',
    settings:
      'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M13 4h4v4h-4zM7 10h4v4H7zM13 16h4v4h-4z',
    mic: 'M9 5a3 3 0 016 0v7a3 3 0 01-6 0zM5 10v2a7 7 0 0014 0v-2M12 19v3',
    speaker: 'M3 9h4l6-5v16l-6-5H3z M17 8q4 4 0 8 M20 5q6 7 0 14',
    openChat: 'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
    toggleSocial:
      'M3 20a7 7 0 0114 0M6 7a4 4 0 108 0 4 4 0 10-8 0M20 7v7m-3-4h6',
  }
  function icon(b) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('stroke-width', '1.9')
    path.setAttribute('d', icons[b.dataset.panel || b.id])
    svg.append(path)
    if (b.id === 'mic' || b.id === 'speaker') {
      const slash = path.cloneNode()
      slash.setAttribute('d', 'M2 2L22 22')
      slash.setAttribute('class', 'mutedSlash')
      svg.append(slash)
    }
    b.prepend(svg)
  }
  for (const b of document.querySelectorAll('#tabs button,#radio button'))
    icon(b)
  const identity = $('identity')
  identity.append(
    document.querySelector('.idcard'),
    $('progress'),
    $('accountBox'),
  )
  const card = identity.querySelector('.idcard')
  card.tabIndex = 0
  card.setAttribute('role', 'button')
  card.title = 'Open career'
  card.onclick = () => panel('career')
  card.onkeydown = (e) => {
    if (e.key === 'Enter') card.click()
  }
  $('inviteButton').onclick = () => $('social').classList.toggle('show')
  $('radio').hidden = !r?.teamRadio
  const note = (str) => {
    $('message').textContent = str
    clearTimeout(timeout)
    timeout = setTimeout(() => ($('message').textContent = ''), 4400)
  }
  async function copy(str) {
    try {
      await navigator.clipboard.writeText(str)
      note('Copied to clipboard')
    } catch {
      prompt('Copy this text', str)
    }
  }
  function panel(id) {
    if (r && !['party', 'result', 'settings'].includes(id))
      id = r.phase === 'end' ? 'result' : 'party'
    active = id
    $('menu').dataset.screen = id
    for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== id
    for (const b of document.querySelectorAll('#tabs button'))
      b.classList.toggle(
        'active',
        id === b.dataset.panel ||
          (b.dataset.panel === 'play' && ['party', 'result'].includes(id)),
      )
    $('panels').scrollTop = 0
    $('social').classList.remove('show')
    $('menu').classList.toggle('gear', id === 'armory')
  }
  for (const b of document.querySelectorAll('[data-panel]'))
    b.onclick = () => panel(b.dataset.panel)
  $('toggleSocial').onclick = () => $('social').classList.toggle('show')
  $('dismiss').onclick = () => $('social').classList.remove('show')
  function profile() {
    const xp = career?.xp ?? (Number(localStorage.getItem(xpKey)) || 0)
    $('playerName').textContent = name
    $('handle').value = name
    $('crest').textContent = String(1 + Math.floor(xp / 300)).padStart(2, '0')
    $('profile').textContent =
      xp + ' XP   /   ' + (300 - (xp % 300)) + ' to rank up'
    $('progress').firstElementChild.style.width = (xp % 300) / 3 + '%'
    let records = []
    try {
      records =
        career?.history ??
        JSON.parse(localStorage.getItem(xpKey + ':history') || '[]')
    } catch {}
    $('history').replaceChildren(
      el(
        'p',
        records.length
          ? 'Recent matches'
          : 'Finish your first match to see your combat record.',
      ),
    )
    if (career)
      $('history').prepend(
        el(
          'p',
          'Rank ' +
            (1 + Math.floor(career.xp / 300)) +
            ' · ' +
            career.xp +
            ' XP · ' +
            career.wins +
            (career.wins === 1 ? ' win / ' : ' wins / ') +
            career.matches +
            (career.matches === 1 ? ' match · ' : ' matches · ') +
            career.kills +
            ' K / ' +
            career.deaths +
            ' D',
        ),
      )
    for (const rec of records) {
      const line = el('div', '', 'record')
      line.append(
        el(
          'strong',
          rec.outcome + '  ·  ' + rec.kills + ' K / ' + rec.deaths + ' D',
        ),
        el('div', rec.label + ' · +' + rec.pts + ' XP'),
      )
      $('history').append(line)
    }
    return records
  }
  function locationChoice(index) {
    $('map').selectedIndex = index
    $('arenaIndex').textContent = '0' + (index + 1) + ' / 0' + arenas.length
    $('arenaName').textContent = arenas[index]
    $('location').style.setProperty(
      '--scene',
      'url(./' +
        ['dusk', 'yard', 'hangar', 'sunset', 'sunset'][index] +
        '.webp)',
    )
    build(index).catch(() => note('Map texture unavailable. Refresh to retry.'))
  }
  $('previous').onclick = () =>
    locationChoice((game().map + arenas.length - 1) % arenas.length)
  $('forward').onclick = () => locationChoice((game().map + 1) % arenas.length)
  $('map').onchange = () => locationChoice(game().map)
  function choose(id) {
    mode = id
    const data = modes[mode]
    $('eyebrow').textContent =
      'MULTIPLAYER　 /　 ' +
      (mode === 'ffa' ? '4 SOLO' : data.seats === 2 ? '1 V 1' : '2 V 2')
    $('modeTitle').textContent = data.label
    $('modeTitle').classList.toggle('long', id !== 'duel')
    $('briefing').textContent = data.hint
    for (const b of $('modes').children)
      b.classList.toggle('selected', b.dataset.mode === mode)
  }
  for (const [id, label] of Object.entries({
    duel: 'Duel',
    team: 'Team',
    ffa: 'FFA',
    point: 'Point',
    flag: 'Flag',
  })) {
    const b = button(label, () => choose(id))
    b.dataset.mode = id
    b.title = modes[id].label
    $('modes').append(b)
  }
  function equip() {
    $('kits').replaceChildren()
    for (const [i, w] of kits.entries()) {
      const b = button('', () => {
        kit = i
        if (account) save({ type: 'kit', value: i })
        else localStorage.setItem('iron:kit', i)
        send('kit', { kit })
        equip()
      })
      b.classList.toggle('selected', kit === i)
      b.append(
        el('strong', w.name),
        el('small', kit === i ? 'Equipped' : 'Equip'),
      )
      for (const [label, value, max] of [
        ['Damage', w.damage, 50],
        ['RPM', Math.round(60 / w.cadence), 500],
        ['Magazine', w.capacity, 30],
      ]) {
        const meter = el('meter', '')
        meter.max = max
        meter.value = value
        const row = el('div', '', 'row')
        row.append(el('span', label + ' ' + value), meter)
        b.append(row)
      }
      $('kits').append(b)
    }
  }
  $('rename').onclick = () => {
    if (r) return note('Leave your room to change callsign.')
    const next = $('handle')
      .value.replace(/[^a-zA-Z0-9_ -]/g, '')
      .trim()
      .slice(0, 16)
    if (!next) return note('Use letters or numbers in your callsign.')
    name = next
    if (account) save({ type: 'name', value: name })
    else localStorage.setItem('iron:callsign', name)
    send('name', { name })
    profile()
    note('Callsign saved')
  }
  $('eco').onclick = () => {
    $('quality').click()
    syncQuality()
  }
  function syncQuality() {
    $('eco').textContent = 'Graphics · ' + $('quality').textContent
  }
  $('quality').addEventListener('click', syncQuality)
  $('fov').value = localStorage.getItem('iron:fov') || 68
  $('fov').oninput = () => localStorage.setItem('iron:fov', $('fov').value)
  syncQuality()
  locationChoice(0)
  choose(mode)
  equip()
  profile()
  function connection(str) {
    $('connect').textContent = str
    $('connect').classList.toggle('connected', !!me)
    $('myTag').textContent = me
      ? 'ID   ' + me.tag + '   ⧉'
      : str === 'Connecting…'
        ? 'Waking server…'
        : 'Offline · practice available'
    $('myTag').dataset.tag = me?.tag || ''
    for (const id of ['myTag', 'queue', 'create', 'join', 'friendId'])
      $(id).disabled = !me
    $('addFriend').lastElementChild.disabled = !me
    $('syncLogin').disabled = !!r || signing
  }

  function readFriends() {
    if (career) return { names: career.friends, blocked: career.blocked }
    try {
      return JSON.parse(localStorage.getItem(xpKey + ':contacts')) || {}
    } catch {
      return {}
    }
  }
  function social({ friends, requests, saved, blocked }) {
    if (saved) {
      const cache = readFriends(),
        names = {}
      for (const tag of saved) {
        const f = friends.find((x) => x.tag === tag)
        names[tag] = f?.name || cache.names?.[tag] || tag
        if (!f) friends.push({ name: names[tag], tag, status: 'Offline' })
      }
      if (account) save(rosterChange(cache, { names, blocked }))
      else
        localStorage.setItem(
          xpKey + ':contacts',
          JSON.stringify({ names, blocked }),
        )
    }

    $('requests').replaceChildren()
    $('friends').replaceChildren()
    $('friendCount').textContent =
      friends.filter((f) => f.status !== 'Offline').length +
      ' / ' +
      friends.length
    $('toggleSocial').textContent =
      'Friends' + (requests.length ? ' (' + requests.length + ')' : '')
    icon($('toggleSocial'))
    for (const f of [...requests, ...friends]) {
      const req = !f.status
      const row = el('div', '', 'person')
      const words = el('div', '')
      words.append(
        el('strong', f.name),
        el('div', req ? 'Request · ' + f.tag : f.status),
      )
      row.append(words)
      const action = (label, cmd) =>
        button(label, () => send(cmd, { tag: f.tag }))
      if (req) row.append(action('Accept', 'accept'), action('Pass', 'decline'))
      else {
        const invite = button('Invite', () => {
          if (r) send('invite', { tag: f.tag })
          else {
            direct = f.tag
            send('create', game())
          }
        })
        invite.disabled = f.status !== 'Online' || !!(r && r.phase !== 'wait')
        const more = el('details', '')
        more.append(
          el('summary', '•••'),
          el('p', f.tag),
          action('Remove', 'remove'),
          action('Block', 'block'),
        )
        if (f.status === 'Offline') more.append(action('Request again', 'add'))
        row.append(invite, more)
      }
      $(req ? 'requests' : 'friends').append(row)
    }
  }
  $('myTag').onclick = () => me && copy(me.tag)
  $('addFriend').onsubmit = (e) => {
    e.preventDefault()
    const tag = $('friendId').value.trim().toUpperCase()
    if (!/^[A-F0-9]{10}$/.test(tag))
      return note('Enter the 10-character player ID.')
    send('add', { tag })
    $('friendId').value = ''
  }
  function clearParty(message = '') {
    online = solo = busy = false
    direct = null
    r = null
    audioRoom.room(null)
    $('comms').hidden = true
    $('log').replaceChildren()
    signalUntil = 0
    $('incoming').hidden = true
    lastResult = null
    exit()
    panel('play')
    connection($('connect').textContent)
    if (message) note(message)
  }
  function leave() {
    if (r && me) {
      send('leave')
      return
    }
    clearParty()
  }
  function startSolo() {
    if (r || busy || signing) return
    $('radio').hidden = true
    solo = true
    kills = 0
    medalUntil = 0
    seat = 0
    lastResult = null
    $('incoming').hidden = true
    begin(match(game(), [{ name, bot: false, kit }]), 0, false)
  }
  $('start').disabled = false
  $('start').textContent = '▷　Practice with bots'
  $('start').onclick = startSolo
  for (const id of ['queue', 'create']) $(id).onclick = () => send(id, game())
  $('peerHost').onclick = () => {
    if (!r) casual('host')
    else note('Leave the current room first.')
  }
  $('peerJoin').onclick = () => {
    if (!r) casual('join')
    else note('Leave the current room first.')
  }
  function showJoin(code = '') {
    $('joinCode').value = code.trim()
    $('loginJoin').hidden = !!account || local
    $('groupInfo').textContent = account
      ? 'Joining as ' + name + ' · Cloud saves on'
      : 'Join as a guest or sign in to save your progress.'
    $('joinDialog').showModal()
  }
  $('join').onclick = () => showJoin()
  $('joinForm').onsubmit = (e) => {
    e.preventDefault()
    const code = $('joinCode').value.trim().toUpperCase()
    if (!me) {
      $('groupInfo').textContent =
        'Waiting for the server. Try again when connected.'
      return
    }
    if (!/^[0-9A-F]{10}$/.test(code)) {
      $('groupInfo').textContent = 'Check the 10-character room code.'
      return
    }
    send('join', { code })
    $('joinDialog').close()
  }
  $('cancelJoin').onclick = () => $('joinDialog').close()
  $('shareRoom').onclick = () => {
    if (!r) return
    const share = new URL(location.pathname, location.origin)
    share.searchParams.set('room', r.code)

    copy(share.href)
  }
  $('acceptInvite').onclick = () => {
    send('join', { code: friendInvite })
    $('incoming').hidden = true
  }
  $('rejectInvite').onclick = () => {
    $('incoming').hidden = true
  }
  $('leave').onclick = $('return').onclick = leave
  $('again').onclick = () => (r ? send('rematch') : startSolo())
  $('readyBtn').onclick = () => send('ready')
  $('switchTeam').onclick = () => send('team')
  $('launch').onclick = () => send('start')
  function party(data) {
    if (solo) {
      exit()
      solo = false
    }
    busy = false
    $('comms').hidden = !data.teamRadio
    r = data
    const self = r.list.find((p) => p.tag === me.tag),
      host = r.list[0] === self,
      settings = r.settings,
      info = modes[settings.mode]
    if (seat !== self.seat) {
      signalUntil = 0
      audioRoom.close()
    }
    seat = self.seat
    audioRoom.room(r.teamRadio ? data.code : null, sides[seat % 2])
    $('radio').hidden = !r.teamRadio
    $('syncLogin').disabled = true
    $('incoming').hidden = true
    if ($('joinDialog').open) $('joinDialog').close()
    if (r.phase === 'end') {
      finish(r.result)
      $('again').textContent =
        (self.ready ? 'Cancel vote' : 'Rematch') +
        '  ·  ' +
        r.list.filter((f) => f.ready).length +
        ' / ' +
        r.list.length
      return
    }
    if (r.phase === 'match') {
      if (!online) call = 0
      return
    }
    if (active !== 'party' && (active !== 'settings' || r.phase === 'count'))
      panel('party')
    locationChoice(settings.map)
    $('partyTitle').textContent =
      r.phase === 'count'
        ? 'Deploy in ' + r.seconds
        : r.quick
          ? 'Searching'
          : info.label
    $('partyMap').textContent =
      arenas[settings.map] +
      '   /   ' +
      (r.phase === 'wait'
        ? ['Recruit', 'Regular', 'Veteran'][settings.level] + ' bots'
        : info.label)
    $('partyTitle').classList.toggle(
      'long',
      settings.mode !== 'duel' || r.phase === 'count' || r.quick,
    )
    $('roomType').textContent = r.quick
      ? 'Matchmaking'
      : 'Private room   /   Round ' +
        (r.phase === 'wait' ? r.round + 1 : r.round)
    $('code').textContent = r.code
    $('share').hidden = r.phase !== 'wait'
    $('members').replaceChildren()
    for (let i = 0; i < info.seats; i++) {
      const p = r.list.find((f) => f.seat === i)
      const row = el(
        'div',
        '',
        'member ' +
          (settings.mode === 'ffa'
            ? i === seat
              ? 'ally'
              : 'enemy'
            : i % 2 === seat % 2
              ? 'ally'
              : 'enemy'),
      )
      row.append(
        el('small', settings.mode === 'ffa' ? '0' + (i + 1) : sides[i % 2]),
        el('strong', p ? p.name + (p === self ? ' · You' : '') : 'Open'),
        el(
          'span',
          p
            ? !p.online
              ? 'Rejoining'
              : p.ready
                ? 'Ready'
                : 'Waiting'
            : 'Bot fill',
        ),
      )
      if (p && p !== self)
        row.append(button('+', () => send('add', { tag: p.tag })))
      $('members').append(row)
    }
    $('partyHint').textContent =
      r.phase === 'count'
        ? info.hint
        : r.quick
          ? 'Waiting for a second player. You can also send an invite link.'
          : host
            ? 'Ready up and launch. Bots take any open slots.'
            : 'Ready up to let the host launch.'
    $('readyBtn').hidden = r.quick || r.phase !== 'wait'
    $('readyBtn').textContent = self.ready ? 'Cancel ready' : 'Ready up'
    $('launch').hidden = !host || r.quick || r.phase !== 'wait'
    $('launch').disabled = !r.list.every((p) => p.ready && p.online)
    $('switchTeam').hidden =
      r.quick ||
      self.ready ||
      info.seats === 2 ||
      settings.mode === 'ffa' ||
      r.phase !== 'wait'
    if (direct) {
      send('invite', { tag: direct })
      direct = null
    }
  }

  function finish(m) {
    $('radio').hidden = !r?.teamRadio
    const id = r ? r.code + ':' + r.round : 'practice'
    if (lastResult === id) return
    lastResult = id
    online = solo = false
    const p = m.players[seat]
    const outcome =
      m.winner === -1 ? 'Draw' : m.winner === p.team ? 'Victory' : 'Defeat'
    const pts = 20 + p.kills * 10 + (outcome === 'Victory' ? 50 : 0)
    const rec = {
      outcome,
      kills: p.kills,
      deaths: p.deaths,
      pts,
      label: modes[m.mode].label + (r ? ' · Online' : ' · Practice'),
    }
    if (account) {
      save({
        type: 'result',
        id: r ? r.code + '-' + r.round : crypto.randomUUID(),
        row: rec,
      })
    } else if (!r || localStorage.getItem(xpKey + ':last') !== id) {
      const history = profile()
      localStorage.setItem(
        xpKey,
        (Number(localStorage.getItem(xpKey)) || 0) + pts,
      )
      localStorage.setItem(
        xpKey + ':history',
        JSON.stringify([rec, ...history].slice(0, 20)),
      )
      if (r) localStorage.setItem(xpKey + ':last', id)
    }
    exit()
    $('outcome').textContent = outcome
    $('award').textContent = rec.label + ' · +' + pts + ' XP'
    scores($('finalScores'), m, seat)
    $('syncLogin').disabled = !!r
    $('again').textContent = 'Play again'
    panel('result')
  }
  function ping() {
    send('ping', { t: performance.now() })
  }
  function event(d) {
    switch (d.type) {
      case 'me':
        me = d
        name = me.name
        lastPong = performance.now()
        retries = 0
        if (d.inRoom === false && r)
          clearParty('The server could not restore this room.')
        connection('Singapore · Online')
        ping()
        profile()
        break
      case 'pong':
        lastPong = performance.now()
        latency = Math.round(lastPong - d.t)
        connection('SG   ·   ' + latency + ' ms')
        break
      case 'roster':
        social(d)
        break
      case 'error':
        busy = false
        direct = null
        note(d.message)
        break
      case 'note':
        note(d.message)
        break
      case 'invite':
        if (!r && !solo && !$('menu').hidden) {
          friendInvite = d.code
          $('incoming').querySelector('p').textContent =
            d.from.name +
            ' invited you to ' +
            modes[d.settings.mode].label +
            ' at ' +
            arenas[d.settings.map] +
            '.'
          $('incoming').hidden = false
        }
        break
      case 'room':
        party(d)
        break
      case 'frame':
        if (!r || r.phase !== 'match') return
        if (!online) {
          online = true
          kills = d.game.players[seat].kills
          medalUntil = 0
          lastResult = null
          solo = false
          begin(d.game, seat, true)
        } else snapshot(d.game)
        break
      case 'voice':
        audioRoom.hear(d)
        break
      case 'chat':
        if (quiet) break
        if (!$('chatDialog').open) $('openChat').classList.add('newChat')
        $('log').append(el('div', d.from.name + ' · ' + d.text))
        if ($('log').childElementCount > 24) $('log').firstChild.remove()
        $('log').scrollTop = $('log').scrollHeight
        if (online) {
          signal = d.from.name + ' · ' + d.text
          signalUntil = performance.now() + 4000
        }
        break
      case 'signal':
        if (quiet) break
        signal = d.from + ' · ' + calls[d.index]
        signalUntil = performance.now() + 2600
        break
      case 'left':
        clearParty(d.message)
        break
    }
  }

  $('talk').onsubmit = (e) => {
    e.preventDefault()
    if (teamSend('chat', { text: $('say').value })) $('say').value = ''
  }
  function mute() {
    $('silence').textContent = quiet ? 'Unmute' : 'Mute'
    $('talk').hidden = $('log').hidden = quiet
  }
  mute()
  $('silence').onclick = () => {
    quiet = !quiet
    localStorage.setItem('iron:quiet', quiet ? 'yes' : 'no')
    mute()
  }
  async function connect() {
    const generation = ++attempt
    clearTimeout(retry)
    const old = socket
    socket = null
    old?.close()
    me = null
    busy = false
    social({ friends: [], requests: [] })
    connection('Connecting…')
    const auth = { key }
    if (account) {
      try {
        auth.identity = await account.token()
        auth.synced = true
        delete auth.key
      } catch {
        connection('Reconnect')
        note('Sign in again to reconnect.')
        return
      }
    }
    if (generation !== attempt) return
    const cache = readFriends()
    auth.saved = Object.keys(cache.names || {})
    auth.blocked = cache.blocked || []
    const ws = (socket = new WebSocket(path))
    ws.onopen = () => {
      if (ws === socket) send('hello', { name, kit, ...auth })
    }
    ws.onmessage = (e) => {
      if (ws === socket) event(JSON.parse(e.data))
    }
    ws.onclose = (e) => {
      if (ws !== socket) return
      audioRoom.close()
      me = null
      connection('Reconnect')
      if (e.code === 4004) {
        if (r) clearParty()
        note('Game moved to another device. Reload here to resume.')
        $('connect').textContent = 'Other device'
        $('connect').disabled = true
        return
      }
      if (e.code >= 4001 && e.code <= 4003) {
        if (r) clearParty()
        note(
          e.code === 4001
            ? 'Already online in another tab. Close that game and reconnect.'
            : e.reason || 'Connection unavailable.',
        )
        return
      }
      if (online) $('count').textContent = 'Reconnecting…'
      if (++retries <= 8)
        retry = setTimeout(connect, Math.min(750 * retries, 5000))
      else if (r) clearParty('Disconnected. Reconnect to play online.')
    }
  }
  $('connect').onclick = () => {
    if (signing) return
    if (!me && socket?.readyState !== 0) connect()
    else ping()
  }
  // Import Firebase only after an account opt-in. Invite links never switch identities.
  const remember = 'iron:sync'

  let authApi,
    signing = false,
    joinAfterAuth,
    authTimer,
    retrySave,
    authVersion = 0
  function lockAccount(yes) {
    signing = yes
    for (const id of [
      'resumeAccount',
      'googleLogin',
      'gameEmail',
      'gamePassword',
      'closeAccount',
      'signOutGame',
      'start',
      'syncLogin',
      'peerJoin',
      'peerHost',
      'rename',
    ])
      $(id).disabled = yes
    $('signinForm').querySelector('button:not([type])').disabled = yes
    $('closeAccount').disabled = false
    $('syncLogin').disabled = yes || !!r
  }
  function status(state) {
    const status = $('cloudStatus')
    status.dataset.state = state
    status.textContent = {
      saving: 'Saving…',
      pending: 'Save pending',
      saved: 'Cloud saved',
      loading: 'Loading career…',
      guest: 'Guest · This device',
    }[state]
    $('saveRetry').hidden = state !== 'pending'
    clearTimeout(retrySave)
    if (state === 'pending' && account)
      retrySave = setTimeout(() => account?.flush(), 20000)
  }
  function notifyCareer(data, state) {
    if (account && data) {
      career = data
      const changedKit = data.kit !== kit
      name = data.name
      kit = data.kit
      if (changedKit) equip()
      profile()
    }
    status(state)
  }
  function save(op) {
    if (!op || !account) return
    try {
      account.change(op)
    } catch {
      note('Storage unavailable. Keep this tab open and free up browser space.')
      status('pending')
    }
  }
  $('saveRetry').onclick = () => account?.flush()
  addEventListener('online', () => {
    if (account && $('cloudStatus').dataset.state === 'pending') account.flush()
  })
  let leaving = false
  function signedOut() {
    if (leaving) return
    leaving = true
    account?.close()
    localStorage.removeItem(remember)
    location.reload()
  }
  function disposeGuest() {
    clearTimeout(retry)
    const previous = socket
    socket = null
    previous?.close()
    me = null
    attempt++
    friendInvite = null
    $('incoming').hidden = true
    social({ friends: [], requests: [] })
    connection('Connecting…')
  }
  async function useAccount(method) {
    if (signing || r || solo || online || busy || account) return
    const version = ++authVersion
    lockAccount(true)
    disposeGuest()
    status('loading')
    $('authMessage').textContent = 'Opening your LifeHub career…'
    try {
      authApi ??= await import('./arena-cloud.js')
      if (method === 'google' || method === 'email') {
        await authApi.login(
          method,
          $('gameEmail').value.trim(),
          $('gamePassword').value,
        )
      }
      const uid = await authApi.session()
      if (version !== authVersion) return
      if (!uid) throw Error('Signed out')
      const cloud = await authApi.openCareer(
        uid,
        (data, state) => {
          if (version === authVersion) notifyCareer(data, state)
        },
        signedOut,
      )
      if (version !== authVersion) {
        cloud.close()
        return
      }
      account = cloud
      xpKey = cloud.key
      notifyCareer(cloud.profile, 'saved')
      localStorage.setItem(remember, 'yes')
      $('careerLabel').textContent = 'LifeHub · Synced career'
      $('syncLogin').textContent = 'My account'
      $('socialHelp').textContent =
        'Friends sync with LifeHub. Use your account ID when adding friends on another device.'
      if ($('accountDialog').open) $('accountDialog').close()
      if ($('joinDialog').open) {
        $('loginJoin').hidden = true
        $('groupInfo').textContent = 'Joining as ' + name + ' · Cloud saves on'
      }
      note('LifeHub career loaded')
    } catch (err) {
      if (version !== authVersion) return
      const message =
        err.code === 'permission-denied'
          ? 'Cloud saves are unavailable. Check the Firestore game rules.'
          : err.code === 'auth/popup-blocked'
            ? 'Allow the Google sign-in popup or use email.'
            : err.code === 'auth/invalid-credential'
              ? 'Check your LifeHub email and password.'
              : err.message === 'Signed out'
                ? 'Sign in to load your LifeHub career.'
                : 'Could not load your account. Try again or play as a guest.'
      $('authMessage').textContent = message
      if (!$('accountDialog').open) note(message)
      status('guest')
      if (err.message === 'Signed out') localStorage.removeItem(remember)
    } finally {
      if (version === authVersion) {
        clearTimeout(authTimer)
        lockAccount(false)
        $('gamePassword').value = ''
        connect()
      }
    }
  }
  let guestOffer
  function offerImport() {
    $('guestImport').hidden = true
    guestOffer = null
    if (!account || !me || localStorage.getItem('iron:imported')) return
    try {
      const data = guestPreview(localStorage)
      const merged = applyChange(career, { type: 'guest', data, self: me.tag })
      const added =
        Object.keys(merged.friends).length - Object.keys(career.friends).length
      if (!data.xp && !data.matches && !added) return
      guestOffer = data
      $('guestPreview').textContent =
        'Only import your own guest play. Add ' +
        data.xp +
        ' XP, ' +
        data.matches +
        ' match results and ' +
        added +
        ' contacts once. Friends may need a new request. Guest data stays on this device.'
      $('guestImport').hidden = false
    } catch {
      $('authMessage').textContent += ' Guest data could not be read.'
    }
  }
  $('importGuest').onclick = async () => {
    if (
      !guestOffer ||
      !account ||
      signing ||
      r ||
      localStorage.getItem('iron:imported')
    )
      return
    if (!me || $('cloudStatus').dataset.state !== 'saved') {
      $('authMessage').textContent =
        'Wait for the connection and cloud save, then try again.'
      return
    }
    const self = me.tag
    lockAccount(true)
    $('closeAccount').disabled = $('importGuest').disabled = true
    $('authMessage').textContent = 'Saving your guest career…'
    disposeGuest()
    try {
      await account.importGuest(guestOffer, key, self)
      localStorage.setItem('iron:imported', 'yes')
      location.reload()
    } catch {
      $('authMessage').textContent =
        'Import could not be confirmed. It is safe to retry.'
      lockAccount(false)
      $('importGuest').disabled = false
      connect()
    }
  }
  async function showAccount() {
    if (signing || r || busy) return
    $('authOptions').hidden = true
    $('signOutGame').hidden = !account
    $('authMessage').textContent = account
      ? 'Signed in as ' +
        name +
        '. Signing out also signs you out of LifeHub on this browser.'
      : 'Checking LifeHub…'
    offerImport()
    $('accountDialog').showModal()
    if (account) return
    if (local) {
      $('authMessage').textContent = 'Use the public site for LifeHub sign-in.'
      return
    }
    try {
      authApi ??= await import('./arena-cloud.js')
      const uid = await authApi.session()
      $('resumeAccount').hidden = !uid
      $('authOptions').hidden = false
      $('authMessage').textContent = uid
        ? 'Continue with the LifeHub account already signed in here, or sign in with another account.'
        : ''
    } catch {
      $('authMessage').textContent =
        'Sign-in service unavailable. Check your connection.'
    }
  }
  $('syncLogin').onclick = showAccount
  $('signinForm').onsubmit = (e) => {
    e.preventDefault()
    useAccount('email')
  }
  $('googleLogin').onclick = () => useAccount('google')
  $('resumeAccount').onclick = () => useAccount('resume')
  $('signOutGame').onclick = async () => {
    if (!account) return
    if ($('cloudStatus').dataset.state !== 'saved') {
      $('authMessage').textContent =
        'Wait for the save to finish before signing out.'
      account.flush()
      return
    }
    try {
      await authApi.logout()
      signedOut()
    } catch {
      $('authMessage').textContent = 'Sign-out failed. Try again.'
    }
  }
  $('closeAccount').onclick = () => {
    if (signing) {
      authVersion++
      lockAccount(false)
      status('guest')
      connect()
    }
    $('accountDialog').close()
  }
  $('accountDialog').oncancel = (e) => {
    if (account && signing) return e.preventDefault()
    if (signing) {
      authVersion++
      lockAccount(false)
      status('guest')
      connect()
    }
  }
  $('accountDialog').onclose = () => {
    $('gamePassword').value = ''
    if (joinAfterAuth) {
      showJoin(joinAfterAuth)
      joinAfterAuth = null
    }
  }
  $('loginJoin').onclick = () => {
    if (signing) return
    joinAfterAuth = $('joinCode').value || ' '
    $('joinDialog').close()
    showAccount()
  }
  $('openChat').addEventListener('click', () =>
    $('openChat').classList.remove('newChat'),
  )
  function boot() {
    if (
      !local &&
      localStorage.getItem(remember) === 'yes' &&
      sessionStorage.getItem('lh-demo-tab-v3') !== 'yes'
    ) {
      authTimer = setTimeout(() => {
        if (!signing) return
        ++authVersion
        lockAccount(false)
        status('guest')
        note(
          'Career load timed out. Guest mode is active. Retry sign-in to sync.',
        )
        connect()
      }, 18000)
      useAccount('restore')
    } else connect()
  }

  setInterval(() => {
    if (me) {
      if (performance.now() - lastPong > 24000) socket.close()
      else ping()
    }
  }, 7500)
  setInterval(() => {
    if (online && me) send('input', read())
  }, 33)
  addEventListener('pagehide', () => {
    clearTimeout(retry)
    const old = socket
    socket = null
    old?.close()
  })
  addEventListener('pageshow', (e) => {
    if (e.persisted) connect()
  })
  function showBoard(value) {
    $('board').hidden = !value
  }
  $('showScore').onclick = () => showBoard($('board').hidden)
  let call = 0
  $('pingTeam').onclick = () => {
    if (online) {
      teamSend('signal', { index: call })
      call = (call + 1) % calls.length
      $('pingTeam').textContent = calls[call]
    }
  }
  addEventListener('keydown', (e) => {
    if ((!online && !solo) || $('chatDialog').open) return
    if (e.code === 'Tab') {
      e.preventDefault()
      showBoard(true)
    }
    if (e.code === 'KeyG' && online && !e.repeat) $('pingTeam').click()
    if (online && e.altKey && /^Digit[1-6]$/.test(e.code))
      teamSend('signal', { index: +e.code.at(-1) - 1 })
  })
  addEventListener('keyup', (e) => {
    if (e.code === 'Tab') showBoard(false)
  })
  addEventListener('blur', () => showBoard(false))
  function hud(m, i) {
    const p = m.players[i],
      t = Math.max(0, Math.ceil(m.duration - m.elapsed)),
      cfg = modes[m.mode]
    const set = (id, str) => {
      if ($(id).textContent !== str) $(id).textContent = str
    }
    const s = Math.floor(m.teams[p.team]),
      other = Math.floor(Math.max(...m.teams.filter((_, k) => k !== p.team)))
    set(
      'matchTime',
      s +
        '　 /　' +
        Math.floor(t / 60) +
        ':' +
        String(t % 60).padStart(2, '0') +
        '　 /　' +
        other,
    )
    set(
      'feed',
      (signalUntil > performance.now() ? signal + '\n' : '') +
        m.feed
          .filter((x) => m.elapsed - x.time < 5)
          .map((x) => x.text)
          .join('\n'),
    )
    set(
      'vital',
      '✚  ' +
        p.hp +
        (p.shield > 0
          ? '  ·  Shield'
          : p.med > 0
            ? '  ·  Healed'
            : p.streak > 1
              ? '  ·  ' + p.streak + ' streak'
              : ''),
    )
    $('vital').classList.toggle('hurt', p.hp < 35)
    set(
      'mag',
      kits[p.slot].name +
        '   ' +
        (p.reload > 0 ? 'Reloading' : p.ammo + ' / ' + kits[p.slot].capacity),
    )
    const obj =
      m.mode === 'point'
        ? (m.owner === -1
            ? 'Capture zone'
            : m.owner === -2
              ? 'Contested'
              : m.owner === p.team
                ? 'Defend zone'
                : 'Retake zone') +
          '   ·   ' +
          Math.ceil(24 - (m.elapsed % 24)) +
          's'
        : m.mode === 'flag'
          ? m.flags[p.team] >= 0
            ? 'Recover your flag'
            : m.flags[1 - p.team] === i
              ? 'Return to base'
              : m.flags[1 - p.team] >= 0
                ? 'Escort carrier'
                : 'Steal the flag'
          : cfg.label + '   ·   First to ' + cfg.goal

    if (p.kills > kills) {
      kills = p.kills
      medalUntil = performance.now() + 1250
    }
    set(
      'medal',
      medalUntil > performance.now()
        ? (p.streak > 1 ? p.streak + ' KILL STREAK' : 'ELIMINATION') +
            '    +10 XP'
        : '',
    )
    set('objective', obj)
    set(
      'count',
      online && !me
        ? 'Reconnecting…'
        : !p.alive
          ? 'Respawn in ' + Math.ceil(p.down)
          : '',
    )
    $('pingTeam').hidden = !online || !r?.teamRadio
    if (!$('board').hidden && performance.now() > requestTime) {
      scores($('board'), m, i)
      requestTime = performance.now() + 150
    }
  }
  if (invite && /^[0-9A-F]{10}$/.test(invite)) {
    showJoin(invite)
    history.replaceState(null, '', location.pathname)
  }
  document.addEventListener('pointerdown', unlock, { once: true })
  document.addEventListener('keydown', unlock, { once: true })
  boot()
  return {
    members: () =>
      r?.list?.length
        ? r.list.map((p) => ({ ...p, solo: r.settings.mode === 'ffa' }))
        : [{ tag: me?.tag, name, kit, seat: 0, online: true }],
    finish,
    leave,
    profile,
    hud,
    get latency() {
      return latency
    },
  }
}
