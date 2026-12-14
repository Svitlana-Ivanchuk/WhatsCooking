import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }

const LOADING = { status: 'loading' } as const

/**
 * Runs `load` whenever `key` changes (or `retry` is called).
 * The previous request is aborted, so a slow old response never replaces a newer one.
 */
export function useAsync<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const requestKey = `${attempt}:${key}`
  const [result, setResult] = useState<{ key: string; state: AsyncState<T> } | null>(null)

  const loadRef = useRef(load)
  useLayoutEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    const controller = new AbortController()
    loadRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, state: { status: 'success', data } })
        }
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        const normalized = error instanceof Error ? error : new Error(String(error))
        setResult({ key: requestKey, state: { status: 'error', error: normalized } })
      },
    )
    return () => controller.abort()
  }, [requestKey])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  // A result for an older key is stale: show loading until the new one arrives.
  const state: AsyncState<T> = result?.key === requestKey ? result.state : LOADING
  return { state, retry }
}
