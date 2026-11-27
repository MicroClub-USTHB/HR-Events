import { create } from 'zustand'

interface SidebarGroupsState {
  /** The groups a member opened or closed by hand, by group id. A group not here follows the page on screen. */
  openById: Record<string, boolean>
  setOpen: (id: string, open: boolean) => void
}

// The dashboard layout is swapped for a loading skeleton whenever the session check is stale, which rebuilds the
// whole sidebar. Held here, a member's open and closed groups outlive that rebuild instead of resetting each time.
export const useSidebarGroupsStore = create<SidebarGroupsState>((set) => ({
  openById: {},
  setOpen: (id, open) =>
    set((state) => ({ openById: { ...state.openById, [id]: open } })),
}))
