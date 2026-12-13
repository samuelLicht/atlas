/**
 * Tracks whether the API looks asleep. The free server stops after a while without visits
 * and takes up to a couple of minutes to start again, so slow requests flip the state to "waking".
 */
export type ServerState = 'ok' | 'waking'

type Listener = (state: ServerState) => void

const SLOW_AFTER_MS = 4000

let state: ServerState = 'ok'
let slowRequests = 0
const listeners = new Set<Listener>()

function setState(next: ServerState) {
  if (next === state) return
  state = next
  listeners.forEach((listener) => listener(state))
}

export const serverStatus = {
  get: () => state,
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  /** Call when a request starts; call the returned function when it ends. */
  track(): () => void {
    let slow = false
    const timer = setTimeout(() => {
      slow = true
      slowRequests += 1
      setState('waking')
    }, SLOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      if (!slow) return
      slowRequests -= 1
      if (slowRequests === 0) setState('ok')
    }
  },
}
