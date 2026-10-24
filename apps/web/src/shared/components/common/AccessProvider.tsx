import type { ReactNode } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { AccessContext, type AccessContextValue } from '@/shared/lib/access'

interface AccessProviderProps {
  permissions?: readonly EventPermission[]
  isLoading?: boolean
  error?: Error | null
  children: ReactNode
}

export function AccessProvider({
  permissions = [],
  isLoading = false,
  error = null,
  children,
}: AccessProviderProps) {
  const value: AccessContextValue = {
    permissions,
    isLoading,
    error,
  }

  return <AccessContext value={value}>{children}</AccessContext>
}
