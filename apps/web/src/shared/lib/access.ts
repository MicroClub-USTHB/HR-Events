import { createContext } from 'react'
import type { EventPermission } from '@hr-event/contracts'

export interface AccessContextValue {
  permissions: readonly EventPermission[]
  isLoading?: boolean
  error?: Error | null
}

// The signed-in member's permissions. Without a provider or permissions, nothing is allowed.
export const AccessContext = createContext<AccessContextValue>({
  permissions: [],
  isLoading: false,
  error: null,
})
