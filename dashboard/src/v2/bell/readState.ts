// Which notices a person has read: the server keeps it for the person (the ids marked one by one, and the time up to which
// everything was marked read); this page keeps only what it has been told since it opened. Nothing is kept in this browser.
import { useCallback, useEffect, useRef, useState } from 'react'
import { more } from '../../lib/apiMore'

export interface ReadState {
  ids: ReadonlySet<string>
  /** Unix seconds: everything the person marked read up to then (0 when never). */
  upto: number
}

const NONE: ReadState = { ids: new Set(), upto: 0 }

/** The account's read state; null when the server cannot be reached. */
export async function syncRead(): Promise<ReadState | null> {
  try {
    const { read, upto } = await more.bellRead()
    return { ids: new Set(read), upto: upto ?? 0 }
  } catch {
    return null
  }
}

// What this page last knew, for a bell that mounts again in it; whether the account's state has been asked for once in this page.
let held: ReadState | null = null
let askedOnce = false

/** Forgets what this page knows (another person signs in). */
export function forgetRead() {
  held = null
  askedOnce = false
}

/**
 * The read state a bell shows: the account's once the server answers, joined with every mark made here (a row is read before
 * the server has answered, and a mark the server did not take is told again at the next read of the list). "Mark all" is one
 * request that the server keeps as a time; if it fails the rows it showed read go back to unread.
 */
export function useReadSet(on: boolean, delay = 3000) {
  const [state, setState] = useState<ReadState>(() => held ?? NONE)
  const [synced, setSynced] = useState(askedOnce)
  const latest = useRef(state)
  const put = useCallback((next: ReadState) => {
    latest.current = next
    held = next
    setState(next)
  }, [])
  /** Adds ids and moves the time forward (it never goes back). */
  const join = useCallback(
    (ids: Iterable<string>, upto = 0) => {
      const cur = latest.current
      const add = [...ids].filter((id) => !cur.ids.has(id))
      if (!add.length && upto <= cur.upto) return
      put({ ids: new Set([...cur.ids, ...add]), upto: Math.max(cur.upto, upto) })
    },
    [put],
  )
  const started = useRef(false)
  const failed = useRef(new Set<string>())
  const tell = useCallback((ids: string[]) => {
    void more.markBellRead(ids).catch(() => ids.forEach((id) => failed.current.add(id)))
  }, [])
  /** Asks for the account's state, once: at the delay below, or sooner when the bell is about to be opened. `synced` says it has answered (or could not). Later it tells again what the server did not take. */
  const sync = useCallback(() => {
    if (started.current) {
      if (failed.current.size) {
        const ids = [...failed.current]
        failed.current.clear()
        tell(ids)
      }
      return
    }
    started.current = true
    void syncRead().then((all) => {
      if (all) join(all.ids, all.upto)
      askedOnce = true
      setSynced(true)
    })
  }, [join, tell])
  useEffect(() => {
    if (!on) return
    // After the first paint has had its reads: the bell is not what the page is waiting for.
    const first = setTimeout(sync, delay)
    return () => clearTimeout(first)
  }, [on, delay, sync])
  const mark = useCallback(
    (ids: string[]) => {
      const fresh = ids.filter((id) => !latest.current.ids.has(id))
      if (!fresh.length) return
      join(fresh)
      tell(fresh)
    },
    [join, tell],
  )
  /** Reads `ids` (every row the bell has) at once and asks the server to keep it as one time; false when it did not take it, and then they are unread again. */
  const markAll = useCallback(
    async (ids: string[]): Promise<boolean> => {
      const fresh = new Set(ids.filter((id) => !latest.current.ids.has(id)))
      join(fresh)
      try {
        const { upto } = await more.markAllBellRead()
        join([], upto)
        return true
      } catch {
        const cur = latest.current
        put({ ids: new Set([...cur.ids].filter((id) => !fresh.has(id))), upto: cur.upto })
        return false
      }
    },
    [join, put],
  )
  return { read: state.ids, upto: state.upto, mark, markAll, synced, sync }
}
