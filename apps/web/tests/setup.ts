import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { toast } from '@/shared/components/ui/mc-sonner'
import { server } from './mocks/server'

// There is no Start request context in unit tests, so no cookie to forward.
vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeader: () => undefined,
}))

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  // sonner keeps its toasts in a module-level store that a new toaster replays: dismissed, none leak into the next test.
  toast.dismiss()
})
afterAll(() => server.close())
