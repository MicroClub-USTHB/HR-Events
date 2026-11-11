import { z } from 'zod'
import type {
  DiscordChannelType,
  DiscordLayout,
  DiscordLayoutInput,
} from '../types'
import {
  DISCORD_NAME_MAX,
  LAYOUT_CATEGORIES_MAX,
  LAYOUT_CHANNELS_PER_CATEGORY_MAX,
  LAYOUT_CHANNELS_TOTAL_MAX,
  LAYOUT_NAME_MAX,
  LAYOUT_ROLES_MAX,
} from './limits'

// What the layout editor holds while the member types. Every item carries a `key`: a stable React key,
// and the name its error message is filed under (rows are added and removed, so an index would drift).
export interface ChannelDraft {
  key: string
  name: string
  type: DiscordChannelType
}

export interface CategoryDraft {
  key: string
  name: string
  channels: ChannelDraft[]
}

export interface RoleDraft {
  key: string
  name: string
  /** Six hex digits as typed, with or without a leading `#`; empty means Discord's default colour. */
  color: string
}

export interface LayoutDraft {
  name: string
  categories: CategoryDraft[]
  roles: RoleDraft[]
}

/** Messages by field: `name`, `categories`, `roles`, an item's key (its name), `<key>.channels`, `<key>.color`. */
export type LayoutErrors = Partial<Record<string, string>>

let lastKey = 0
const nextKey = (): string => `item-${++lastKey}`

export const newChannel = (): ChannelDraft => ({
  key: nextKey(),
  name: '',
  type: 'text',
})

// A category needs at least one channel, so a new one starts with an empty channel row.
export const newCategory = (): CategoryDraft => ({
  key: nextKey(),
  name: '',
  channels: [newChannel()],
})

export const newRole = (): RoleDraft => ({
  key: nextKey(),
  name: '',
  color: '',
})

// A stable ref callback: React calls it once, when the field appears, so a row just added takes focus.
export const focusOnMount = (node: HTMLInputElement | null): void =>
  node?.focus()

const HEX_COLOR_PATTERN = /^#?[0-9a-f]{6}$/i

/** `0x5865f2` becomes `5865F2`, the form the colour field shows. */
export function toHexColor(color: number): string {
  return color.toString(16).padStart(6, '0').toUpperCase()
}

/** The colour as six hex digits when the field holds a valid one, for the preview swatch. */
export function parseHexColor(value: string): string | undefined {
  const trimmed = value.trim()
  return HEX_COLOR_PATTERN.test(trimmed)
    ? trimmed.replace('#', '').toUpperCase()
    : undefined
}

/** The editor's starting point: the template being edited, or one empty category for a new template. */
export function toLayoutDraft(layout?: DiscordLayout): LayoutDraft {
  if (!layout) {
    return { name: '', categories: [newCategory()], roles: [] }
  }
  return {
    name: layout.name,
    categories: layout.definition.categories.map((category) => ({
      key: nextKey(),
      name: category.name,
      channels: category.channels.map((channel) => ({
        key: nextKey(),
        name: channel.name,
        type: channel.type,
      })),
    })),
    roles: layout.definition.roles.map((role) => ({
      key: nextKey(),
      name: role.name,
      color: role.color === undefined ? '' : toHexColor(role.color),
    })),
  }
}

export function countChannels(draft: LayoutDraft): number {
  return draft.categories.reduce(
    (total, category) => total + category.channels.length,
    0,
  )
}

const itemName = (what: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${what} name.`)
    .max(DISCORD_NAME_MAX, `At most ${DISCORD_NAME_MAX} characters.`)

// Names are compared without case, as the API does. The second of two equal names gets the message.
function refuseDuplicates(
  items: { name: string }[],
  message: string,
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>()
  items.forEach((item, index) => {
    const name = item.name.trim().toLowerCase()
    if (name === '') {
      return
    }
    if (seen.has(name)) {
      ctx.addIssue({ code: 'custom', message, path: [index, 'name'] })
    }
    seen.add(name)
  })
}

// Same rules as the API (apps/api discord.layout-definition.dto.ts), so a mistake is caught before a request.
const layoutDraftSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the template name.')
    .max(LAYOUT_NAME_MAX, `At most ${LAYOUT_NAME_MAX} characters.`),
  categories: z
    .array(
      z.object({
        name: itemName('category'),
        channels: z
          .array(
            z.object({
              name: itemName('channel'),
              type: z.enum(['text', 'voice']),
            }),
          )
          .min(1, 'A category needs at least one channel.')
          .max(
            LAYOUT_CHANNELS_PER_CATEGORY_MAX,
            `At most ${LAYOUT_CHANNELS_PER_CATEGORY_MAX} channels in a category.`,
          )
          .superRefine((channels, ctx) =>
            refuseDuplicates(
              channels,
              'This category already has a channel with this name.',
              ctx,
            ),
          ),
      }),
    )
    .min(1, 'Add at least one category.')
    .max(LAYOUT_CATEGORIES_MAX, `At most ${LAYOUT_CATEGORIES_MAX} categories.`)
    .superRefine((categories, ctx) => {
      refuseDuplicates(
        categories,
        'Another category already has this name.',
        ctx,
      )
      const total = categories.reduce(
        (sum, category) => sum + category.channels.length,
        0,
      )
      if (total > LAYOUT_CHANNELS_TOTAL_MAX) {
        ctx.addIssue({
          code: 'custom',
          message: `At most ${LAYOUT_CHANNELS_TOTAL_MAX} channels in total.`,
        })
      }
    }),
  roles: z
    .array(
      z.object({
        name: itemName('role'),
        color: z
          .string()
          .trim()
          .refine(
            (value) => value === '' || HEX_COLOR_PATTERN.test(value),
            'Use six hex digits, like 5865F2.',
          ),
      }),
    )
    .max(LAYOUT_ROLES_MAX, `At most ${LAYOUT_ROLES_MAX} roles.`)
    .superRefine((roles, ctx) =>
      refuseDuplicates(roles, 'Another role already has this name.', ctx),
    ),
})

// Where a problem is shown: the path of a zod issue (indexes) turned into the field it belongs to (keys).
function errorField(
  draft: LayoutDraft,
  path: PropertyKey[],
): string | undefined {
  const [list, index, field, channelIndex, channelField] = path
  if (list === 'name') {
    return 'name'
  }
  if (list === 'roles') {
    const role = typeof index === 'number' ? draft.roles[index] : undefined
    if (!role) {
      return 'roles'
    }
    return field === 'color' ? `${role.key}.color` : role.key
  }
  if (list !== 'categories') {
    return undefined
  }
  const category =
    typeof index === 'number' ? draft.categories[index] : undefined
  if (!category) {
    return 'categories'
  }
  if (field !== 'channels') {
    return category.key
  }
  const channel =
    typeof channelIndex === 'number'
      ? category.channels[channelIndex]
      : undefined
  return channel && channelField === 'name'
    ? channel.key
    : `${category.key}.channels`
}

export type LayoutDraftResult =
  { ok: true; input: DiscordLayoutInput } | { ok: false; errors: LayoutErrors }

/** Checks the draft; answers what to send, or one message per field that needs a change. */
export function validateLayoutDraft(draft: LayoutDraft): LayoutDraftResult {
  const result = layoutDraftSchema.safeParse(draft)
  if (!result.success) {
    const errors: LayoutErrors = {}
    for (const issue of result.error.issues) {
      const field = errorField(draft, issue.path)
      if (field) {
        // The first message per field is the one shown.
        errors[field] ??= issue.message
      }
    }
    return { ok: false, errors }
  }
  const { name, categories, roles } = result.data
  return {
    ok: true,
    input: {
      name,
      definition: {
        categories,
        roles: roles.map((role) => {
          const color = parseHexColor(role.color)
          return color === undefined
            ? { name: role.name }
            : { name: role.name, color: Number.parseInt(color, 16) }
        }),
      },
    },
  }
}
