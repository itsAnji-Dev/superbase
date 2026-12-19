const $ = (id) => document.getElementById(id)
export function radio(send) {
  let code,
    context,
    mic,
    source,
    stream,
    pending = false,
    enabled = false,
    generation = 0,
    toast
  const cursors = new Map()
  function tell(text) {
    clearTimeout(toast)
    $('radioNote').hidden = false
    $('radioNote').textContent = text
    toast = setTimeout(() => ($('radioNote').hidden = true), 3600)
  }
  function refresh() {
    for (const [id, on] of [
      ['mic', !!stream],
      ['speaker', enabled],
    ]) {
      $(id).setAttribute('aria-pressed', String(on))
      $(id).title =
        (id === 'mic' ? 'Team mic' : 'Team speaker') + (on ? ' on' : ' off')
      $(id).setAttribute('aria-label', $(id).title)
    }
  }
  function stop() {
    generation++
    pending = false
    if (mic) {
      mic.port.onmessage = null
      mic.disconnect()
      mic = null
    }
    source?.disconnect()
    source = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    refresh()
  }
  function close() {
    stop()
    enabled = false
    cursors.clear()
    context?.close().catch(() => {})
    context = null
    code = null
    refresh()
    $('chatDialog').close()
    $('say').value = ''
    $('log').replaceChildren()
    $('openChat').classList.remove('newChat')
    $('speaker').classList.remove('receiving')
    $('radioNote').hidden = true
  }
  async function start() {
    if (!code) return tell('Join a team to use voice.')
    if (stream || pending) {
      stop()
      return
    }
    const version = ++generation
    pending = true
    try {
      context ??= new AudioContext()
      await context.resume()
      if (version !== generation) return
      const input = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      if (version !== generation) {
        input.getTracks().forEach((t) => t.stop())
        return
      }
      stream = input
      await context.audioWorklet.addModule('./input-worklet.js')
      if (version !== generation) return
      mic = new AudioWorkletNode(context, 'room-mic')
      source = context.createMediaStreamSource(stream)
      mic.port.onmessage = (e) => {
        if (code && stream && version === generation)
          send('voice', { code, packet: btoa(String.fromCharCode(...e.data)) })
      }
      source.connect(mic).connect(context.destination)
      stream.getAudioTracks()[0].onended = stop
      pending = false
      refresh()
      tell('Mic on · Teammates only')
    } catch {
      if (version === generation) {
        stop()
        tell('Mic unavailable. Check browser permission.')
      }
    }
  }
  $('mic').onclick = start
  $('speaker').onclick = async () => {
    if (!code) return tell('Join a team to listen.')
    try {
      context ??= new AudioContext()
      const version = code
      await context.resume()
      if (version !== code) return
      enabled = !enabled
      cursors.clear()
      refresh()
      tell(enabled ? 'Team speaker on' : 'Team speaker off')
    } catch {
      tell('Voice playback unavailable')
    }
  }
  $('openChat').onclick = () => {
    if (!code) return tell('Join a team to chat.')
    document.exitPointerLock?.()
    $('chatDialog').showModal()
    $('log').scrollTop = $('log').scrollHeight
    $('say').focus()
  }
  $('closeChat').onclick = () => $('chatDialog').close()
  $('roomLog').append($('comms'))
  addEventListener('pagehide', close)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  refresh()
  return {
    room(id, side) {
      $('channel').textContent = side ? side + ' · Team only' : 'Team chat'
      if (code !== id) {
        close()
        code = id
      }
      $('radio').hidden = false
    },
    close,
    hear({ packet, from, code: id }) {
      if (
        !enabled ||
        !context ||
        code !== id ||
        typeof packet !== 'string' ||
        packet.length !== 640
      )
        return
      const data = atob(packet),
        buffer = context.createBuffer(1, 480, 12000),
        audio = buffer.getChannelData(0)
      for (let i = 0; i < 480; i++) {
        const x = (data.charCodeAt(i) - 128) / 127
        audio[i] = (0.75 * Math.sign(x) * (256 ** Math.abs(x) - 1)) / 255
      }
      const now = context.currentTime,
        prev = cursors.get(from) || 0
      if (prev > now + 0.25) return
      const at = prev >= now ? prev : now + 0.065
      const out = context.createBufferSource()
      out.buffer = buffer
      out.connect(context.destination)
      out.start(at)
      cursors.set(from, at + 0.04)
      $('speaker').classList.add('receiving')
      clearTimeout(this.end)
      this.end = setTimeout(
        () => $('speaker').classList.remove('receiving'),
        320,
      )
    },
  }
}
