import { createContext } from 'react'
import type { EventPermission } from '@hr-event/contracts'

// The signed-in member's permissions, provided by the dashboard route. Without a provider nothing is allowed.
export const AccessContext = createContext<readonly EventPermission[]>([])
