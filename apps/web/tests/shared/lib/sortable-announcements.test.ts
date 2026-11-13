import { describe, expect, it } from 'vitest'
import { sortableAnnouncements } from '@/shared/lib/sortable-announcements'

const names: Record<string, string> = { a: 'Name', b: 'Email', c: 'Phone' }
const announce = sortableAnnouncements(['a', 'b', 'c'], (id) => names[id] ?? '')
const item = (id: string) => ({ id }) as never

describe('sortableAnnouncements', () => {
  it('names the item and its place instead of the raw id', () => {
    expect(announce.onDragStart({ active: item('a') })).toBe(
      'Picked up Name, position 1 of 3.',
    )
    expect(announce.onDragOver({ active: item('a'), over: item('c') })).toBe(
      'Name is over position 3 of 3.',
    )
    expect(announce.onDragEnd({ active: item('a'), over: item('b') })).toBe(
      'Name dropped at position 2 of 3.',
    )
    expect(announce.onDragCancel({ active: item('b'), over: null })).toBe(
      'Moving Email was cancelled. It stays at position 2 of 3.',
    )
  })
})
