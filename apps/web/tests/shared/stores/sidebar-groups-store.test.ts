import { beforeEach, describe, expect, it } from 'vitest'
import { useSidebarGroupsStore } from '@/shared/stores/sidebar-groups-store'

describe('useSidebarGroupsStore', () => {
  beforeEach(() => {
    useSidebarGroupsStore.setState({ openById: {} })
  })

  it('starts with no group decided, so each follows the page', () => {
    expect(useSidebarGroupsStore.getState().openById).toEqual({})
  })

  it('remembers a group opened and a group closed, leaving the others alone', () => {
    const { setOpen } = useSidebarGroupsStore.getState()

    setOpen('people', true)
    setOpen('settings', false)
    setOpen('people', true)

    expect(useSidebarGroupsStore.getState().openById).toEqual({
      people: true,
      settings: false,
    })
  })

  it('lets a later choice replace an earlier one', () => {
    const { setOpen } = useSidebarGroupsStore.getState()

    setOpen('people', true)
    setOpen('people', false)

    expect(useSidebarGroupsStore.getState().openById.people).toBe(false)
  })
})
