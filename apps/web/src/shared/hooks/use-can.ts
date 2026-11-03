import { useContext } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { AccessContext } from '@/shared/lib/access'

/** The signed-in member's permissions; check several paths with canOpen() from route-access. */
export function usePermissions(): readonly EventPermission[] {
  return useContext(AccessContext)
}

/** True when the member holds at least one of the given permissions. Cosmetic: the server still decides. */
export function useCan(...permissions: EventPermission[]): boolean {
  const granted = usePermissions()
  return permissions.some((permission) => granted.includes(permission))
}
