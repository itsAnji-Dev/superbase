import * as AutomatonMod from './automaton-3d.js'
import { openSession, isDemoMode } from './session.js'
await openSession(true)
document.getElementById('ov-account-chip').textContent = isDemoMode()
  ? 'DEMO · LOCAL'
  : 'LifeHub'
// ======================================================================
// REAL-TIME CLOCK, EDITORIAL DATE & GPS-ACCURATE WEATHER TELEMETRY APIS
// ======================================================================
const hmEl = document.getElementById('chrono-hm')
const secEl = document.getElementById('chrono-sec')
const ampmEl = document.getElementById('chrono-ampm')
const dateEl = document.getElementById('chrono-date-text')
const tzEl = document.getElementById('chrono-tz-label')
const weatherEl = document.getElementById('chrono-weather-label')

let use24Hour = localStorage.getItem('myhub_clock_24h') === '1'
let networkTimeOffsetMs = 0
let detectedCity = ''
let userTouchedEnv = false

document.getElementById('env-btn')?.addEventListener('click', () => {
  userTouchedEnv = true
})

document.getElementById('chrono-time-toggle').addEventListener('click', () => {
  use24Hour = !use24Hour
  localStorage.setItem('myhub_clock_24h', use24Hour ? '1' : '0')
  updateChronoDisplay()
})

function describeWeatherCode(code) {
  if (code === 0) return { label: 'CLEAR', isRain: false }
  if (code >= 1 && code <= 3) return { label: 'CLOUDY', isRain: false }
  if (code === 45 || code === 48) return { label: 'FOG', isRain: false }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
    return { label: 'RAIN', isRain: true }
  if (code >= 95) return { label: 'STORM', isRain: true }
  return { label: 'LIVE', isRain: false }
}

function updateChronoDisplay() {
  const now = new Date(Date.now() + networkTimeOffsetMs)

  let hours = now.getHours()
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')

  if (use24Hour) {
    hmEl.textContent = `${String(hours).padStart(2, '0')}:${minutes}`
    ampmEl.textContent = '24H'
  } else {
    const period = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12 || 12
    hmEl.textContent = `${String(hours).padStart(2, '0')}:${minutes}`
    ampmEl.textContent = period
  }
  secEl.textContent = `:${seconds}`

  const weekday = now.toLocaleDateString('en-IN', { weekday: 'long' })
  const dayNum = now.toLocaleDateString('en-IN', { day: '2-digit' })
  const monthName = now.toLocaleDateString('en-IN', { month: 'long' })
  const yearNum = now.getFullYear()

  dateEl.innerHTML = `<em>${weekday}</em>, ${dayNum} ${monthName} ${yearNum}`

  try {
    const tzParts = Intl.DateTimeFormat('en-IN', {
      timeZoneName: 'short',
    }).formatToParts(now)
    const tzName =
      tzParts.find((p) => p.type === 'timeZoneName')?.value || 'IST'
    tzEl.textContent = detectedCity
      ? `${tzName} • ${detectedCity}`
      : `${tzName} • REAL-TIME`
  } catch (_) {
    tzEl.textContent = detectedCity
      ? `IST • ${detectedCity}`
      : 'IST • REAL-TIME'
  }
}

updateChronoDisplay()
setInterval(updateChronoDisplay, 250)

function getBrowserGPS(timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('No GPS'))
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(err),
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 10 * 60 * 1000,
      },
    )
  })
}

// Location telemetry is opt-in; never fall back to IP tracking automatically.
const weatherButton = document.createElement('button')
weatherButton.type = 'button'
weatherButton.className = 'hud-pill-btn'
weatherButton.textContent = 'Enable local weather'
document.querySelector('.chrono-bottom-chips').prepend(weatherButton)
weatherButton.addEventListener('click', async () => {
  weatherButton.disabled = true
  try {
    const { lat, lon } = await getBrowserGPS()
    const response = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=' +
        lat.toFixed(2) +
        '&longitude=' +
        lon.toFixed(2) +
        '&current=temperature_2m,weather_code',
    )
    if (!response.ok) throw new Error('Weather unavailable')
    const { current } = await response.json()
    weatherEl.textContent =
      Math.round(current.temperature_2m) +
      '°C ' +
      describeWeatherCode(current.weather_code).label
    weatherEl.hidden = false
    weatherButton.textContent = 'Refresh weather'
  } catch (_) {
    weatherButton.textContent = 'Weather unavailable — retry'
  } finally {
    weatherButton.disabled = false
  }
})

// ======================================================================
// BOOT 3D HAT GUY & CANYON BACKDROP
// ======================================================================
const boot3D =
  AutomatonMod.initAutomatonStage ||
  AutomatonMod.initAutomaton3D ||
  AutomatonMod.initAutomaton ||
  AutomatonMod.default
if (typeof boot3D === 'function') {
  boot3D()
}

const installModal = document.getElementById('install-modal')
document
  .getElementById('close-install-modal')
  ?.addEventListener('click', () => {
    installModal.hidden = true
  })
document.getElementById('done-install-btn')?.addEventListener('click', () => {
  installModal.hidden = true
})
