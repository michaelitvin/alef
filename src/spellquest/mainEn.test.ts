import { beforeEach, afterEach, expect, it, vi } from 'vitest'

const boot = vi.fn()

beforeEach(() => {
  vi.resetModules()
  boot.mockReset()
  vi.doMock('./boot', () => ({ boot }))
})
afterEach(() => { vi.unstubAllGlobals() })

it('spellquest-en/ boots the English course', async () => {
  await import('./main.en')
  await vi.waitFor(() => expect(boot).toHaveBeenCalledWith('en'))
})
