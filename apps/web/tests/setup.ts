import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { toast } from '@/shared/components/ui/mc-sonner'
import { server } from './mocks/server'

// There is no Start request context in unit tests, so no cookie to forward.
vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeader: () => undefined,
}))

// findBy/waitFor give up after 1 s by default, too short when the machine is busy (see testTimeout in vitest.config.ts).
configure({ asyncUtilTimeout: 3_000 })

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  // sonner keeps its toasts in a module-level store that a new toaster replays: dismissed, none leak into the next test.
  toast.dismiss()
})
afterAll(() => server.close())
