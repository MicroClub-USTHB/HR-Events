import { useContext } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { AccessContext } from '@/shared/lib/access'

/**
 * Access the signed-in user's permission state.
 */
export function useAccess() {
  return useContext(AccessContext)
}

/**
 * The signed-in member's granted permissions.
 */
export function usePermissions(): readonly EventPermission[] {
  const { permissions } = useContext(AccessContext)
  return permissions
}

/**
 * True when permissions have loaded and the member holds at least one of the given permissions.
 * If permissions are currently loading or in error state, returns false (never grant prematurely).
 */
export function useCan(...permissions: EventPermission[]): boolean {
  const { permissions: granted, isLoading, error } = useContext(AccessContext)
  if (isLoading || error) return false
  return permissions.some((permission) => granted.includes(permission))
}
