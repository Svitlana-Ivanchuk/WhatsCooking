import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAsync } from './useAsync'

describe('useAsync', () => {
  it('shows cached data at once, without calling load or rendering again', async () => {
    const load = vi.fn(async () => ['fresh'])
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useAsync('catalog', load, ['cached'])
    })

    expect(result.current.state).toEqual({ status: 'success', data: ['cached'] })
    // Give a started load the time to resolve and trigger a render.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(load).not.toHaveBeenCalled()
    expect(renders).toBe(1)
  })

  it('without cached data, shows loading and then the loaded data', async () => {
    const load = vi.fn(async () => ['fresh'])
    const { result } = renderHook(() => useAsync('catalog', load))

    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: ['fresh'] }))
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('does not load again when data becomes cached for the same key', async () => {
    const load = vi.fn(async () => ['fresh'])
    const { result, rerender } = renderHook(({ cached }: { cached?: string[] }) => useAsync('catalog', load, cached), {
      initialProps: {},
    })
    await waitFor(() => expect(result.current.state.status).toBe('success'))

    rerender({ cached: ['fresh'] })
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(load).toHaveBeenCalledTimes(1)
    expect(result.current.state).toEqual({ status: 'success', data: ['fresh'] })
  })

  it('loads a new key that has no cached data', async () => {
    const load = vi.fn(async (signal: AbortSignal) => (signal.aborted ? [] : ['beef']))
    const { result, rerender } = renderHook(
      ({ key, cached }: { key: string; cached?: string[] }) => useAsync(key, load, cached),
      { initialProps: { key: 'search:', cached: ['catalog'] } as { key: string; cached?: string[] } },
    )
    expect(load).not.toHaveBeenCalled()

    rerender({ key: 'search:beef', cached: undefined })
    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: ['beef'] }))
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('reports an error, and retry loads again', async () => {
    const load = vi
      .fn<(signal: AbortSignal) => Promise<string[]>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(['fresh'])
    const { result } = renderHook(() => useAsync('catalog', load))

    await waitFor(() => expect(result.current.state.status).toBe('error'))
    expect(result.current.state).toMatchObject({ error: { message: 'Failed to fetch' } })

    act(() => result.current.retry())
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: ['fresh'] }))
    expect(load).toHaveBeenCalledTimes(2)
  })
})
