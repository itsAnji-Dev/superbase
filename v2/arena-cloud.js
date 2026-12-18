import { current, login, logout, arenaIdentity } from './firebase-sync.js'
import {
  getAuth,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'
import {
  getFirestore,
  doc,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore-lite.js'
import { arenaStore, seedCareer, pendingCareer } from './career.js'

const auth = getAuth()
export { login, logout }
export async function session() {
  await auth.authStateReady()
  return current()
}
export async function openCareer(uid, notify, changed) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(uid),
  )
  const key =
    'relay:' +
    Array.from(new Uint8Array(hash).slice(0, 12), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('')
  const seed = seedCareer(
    localStorage,
    key,
    localStorage.getItem(key + ':name') ||
      'Scout ' + key.slice(-4).toUpperCase(),
    Number(localStorage.getItem(key + ':kit')),
  )
  const save = arenaStore(
    { doc, runTransaction, serverTimestamp },
    getFirestore(),
    uid,
    current,
  )
  const queue = pendingCareer(localStorage, key, save, notify)
  try {
    const profile = await queue.open(seed)
    if (current() !== uid) throw Error('Session changed')
    const stop = onAuthStateChanged(auth, (user) => {
      if (user?.uid !== uid) changed()
    })
    return {
      ...queue,
      profile,
      key,
      async importGuest(data, guestKey, self) {
        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode('import:' + guestKey),
        )
        const id =
          'guest-' +
          Array.from(new Uint8Array(digest).slice(0, 16), (x) =>
            x.toString(16).padStart(2, '0'),
          ).join('')
        return save(seed, { type: 'guest', id, data, self })
      },
      async token() {
        const token = await arenaIdentity()
        if (!token || current() !== uid) throw Error('Session changed')
        return token
      },
      close() {
        stop()
        queue.close()
      },
    }
  } catch (err) {
    queue.close()
    throw err
  }
}
