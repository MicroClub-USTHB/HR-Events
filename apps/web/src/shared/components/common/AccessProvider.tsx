import type { ReactNode } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { AccessContext } from '@/shared/lib/access'

interface AccessProviderProps {
  permissions: readonly EventPermission[]
  children: ReactNode
}

export function AccessProvider({ permissions, children }: AccessProviderProps) {
  return <AccessContext value={permissions}>{children}</AccessContext>
}
