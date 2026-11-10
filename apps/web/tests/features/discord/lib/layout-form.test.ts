import { describe, expect, it } from 'vitest'
import {
  newCategory,
  newChannel,
  newRole,
  parseHexColor,
  toHexColor,
  toLayoutDraft,
  validateLayoutDraft,
} from '@/features/discord/lib/layout-form'
import type { LayoutDraft } from '@/features/discord/lib/layout-form'
import type { DiscordLayout } from '@/features/discord'

const layout: DiscordLayout = {
  id: '2c71a3e4-5b6c-4d7e-8f90-a1b2c3d4e5f6',
  name: 'Hackathon',
  definition: {
    categories: [
      {
        name: '{event}',
        channels: [
          { name: 'announcements', type: 'text' },
          { name: 'voice-room', type: 'voice' },
        ],
      },
    ],
    roles: [{ name: 'Participant', color: 0x5865f2 }, { name: 'Mentor' }],
  },
  updatedBy: 'Sara B.',
  updatedAt: new Date('2026-11-08T09:00:00.000Z'),
}

function validDraft(): LayoutDraft {
  return toLayoutDraft(layout)
}

describe('layout colours', () => {
  it('writes a colour as six hex digits', () => {
    expect(toHexColor(0x5865f2)).toBe('5865F2')
    expect(toHexColor(0xff)).toBe('0000FF')
  })

  it('reads a colour with or without the leading #', () => {
    expect(parseHexColor('5865f2')).toBe('5865F2')
    expect(parseHexColor(' #5865F2 ')).toBe('5865F2')
    expect(parseHexColor('blue')).toBeUndefined()
    expect(parseHexColor('')).toBeUndefined()
  })
})

describe('toLayoutDraft', () => {
  it('starts a new template with one category holding one empty channel', () => {
    const draft = toLayoutDraft()
    expect(draft.name).toBe('')
    expect(draft.roles).toEqual([])
    expect(draft.categories).toHaveLength(1)
    expect(draft.categories[0]?.channels).toHaveLength(1)
  })

  it('gives every row of a saved template its own key', () => {
    const draft = validDraft()
    const keys = [
      ...draft.categories.map((category) => category.key),
      ...draft.categories.flatMap((category) =>
        category.channels.map((channel) => channel.key),
      ),
      ...draft.roles.map((role) => role.key),
    ]
    expect(new Set(keys).size).toBe(keys.length)
    expect(draft.roles.map((role) => role.color)).toEqual(['5865F2', ''])
  })
})

describe('validateLayoutDraft', () => {
  it('answers what to send: trimmed names, colours as numbers, no colour key without one', () => {
    const draft = validDraft()
    draft.name = '  Hackathon  '
    expect(validateLayoutDraft(draft)).toEqual({
      ok: true,
      input: { name: 'Hackathon', definition: layout.definition },
    })
  })

  it('files a missing name under the row it belongs to', () => {
    const draft = validDraft()
    const category = newCategory()
    const role = newRole()
    draft.name = ' '
    draft.categories.push(category)
    draft.roles.push(role)

    const result = validateLayoutDraft(draft)

    expect(result).toEqual({
      ok: false,
      errors: {
        name: 'Enter the template name.',
        [category.key]: 'Enter the category name.',
        [category.channels[0]?.key ?? '']: 'Enter the channel name.',
        [role.key]: 'Enter the role name.',
      },
    })
  })

  it('refuses names used twice, whatever their case', () => {
    const draft = validDraft()
    const [first] = draft.categories
    const channel = { ...newChannel(), name: 'Announcements' }
    const category = { ...newCategory(), name: '{EVENT}' }
    category.channels = [{ ...newChannel(), name: 'general' }]
    const role = { ...newRole(), name: 'mentor' }
    first?.channels.push(channel)
    draft.categories.push(category)
    draft.roles.push(role)

    const result = validateLayoutDraft(draft)

    expect(result).toEqual({
      ok: false,
      errors: {
        [channel.key]: 'This category already has a channel with this name.',
        [category.key]: 'Another category already has this name.',
        [role.key]: 'Another role already has this name.',
      },
    })
  })

  it('refuses a category without channels, no category at all and a wrong colour', () => {
    const draft = validDraft()
    const [category] = draft.categories
    const [role] = draft.roles
    if (!category || !role) {
      throw new Error('the fixture has a category and a role')
    }
    category.channels = []
    role.color = 'blue'

    expect(validateLayoutDraft(draft)).toEqual({
      ok: false,
      errors: {
        [`${category.key}.channels`]: 'A category needs at least one channel.',
        [`${role.key}.color`]: 'Use six hex digits, like 5865F2.',
      },
    })
    expect(validateLayoutDraft({ ...draft, categories: [] })).toMatchObject({
      ok: false,
      errors: { categories: 'Add at least one category.' },
    })
  })

  it('refuses more channels than a template may hold', () => {
    const draft = validDraft()
    draft.categories = Array.from({ length: 5 }, (_, c) => ({
      ...newCategory(),
      name: `Category ${c}`,
      channels: Array.from({ length: 41 }, (__, n) => ({
        ...newChannel(),
        name: `channel-${n}`,
      })),
    }))

    expect(validateLayoutDraft(draft)).toEqual({
      ok: false,
      errors: { categories: 'At most 200 channels in total.' },
    })
  })
})
