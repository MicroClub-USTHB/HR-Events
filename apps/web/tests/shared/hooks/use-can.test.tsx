import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { useCan, usePermissions } from '@/shared/hooks/use-can'

function withPermissions(permissions: EventPermission[]) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AccessProvider permissions={permissions}>{children}</AccessProvider>
  }
}

describe('useCan', () => {
  it('is true when the member holds one of the permissions', () => {
    const { result } = renderHook(
      () => useCan('events.review', 'events.checkin'),
      { wrapper: withPermissions(['events.checkin']) },
    )

    expect(result.current).toBe(true)
  })

  it('is false when the member holds none of them', () => {
    const { result } = renderHook(() => useCan('events.create'), {
      wrapper: withPermissions(['events.checkin']),
    })

    expect(result.current).toBe(false)
  })

  it('denies everything outside an AccessProvider', () => {
    const { result } = renderHook(() => useCan('events.create'))

    expect(result.current).toBe(false)
  })
})

describe('usePermissions', () => {
  it('returns the provided permissions', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: withPermissions(['events.checkin']),
    })

    expect(result.current).toEqual(['events.checkin'])
  })
})
