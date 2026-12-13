import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './api'
import { serverStatus } from './serverStatus'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('apiRequest', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('retries a read while the server is starting and says it is waking', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve(new Response('', { status: 503 })), 5_000)),
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(json(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    const result = apiRequest<{ ok: boolean }>('/api/places/search')
    await vi.advanceTimersByTimeAsync(4_500)
    expect(serverStatus.get()).toBe('waking')
    await vi.advanceTimersByTimeAsync(15_000)

    await expect(result).resolves.toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(serverStatus.get()).toBe('ok')
  })

  it('never repeats a write', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(503, { message: 'Ocupado' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest('/api/trips', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      status: 503,
      message: 'Ocupado',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not retry when the caller cancels', async () => {
    const fetchMock = vi.fn().mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()

    const result = apiRequest('/api/places/search', { signal: controller.signal })
    controller.abort()

    await expect(result).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
