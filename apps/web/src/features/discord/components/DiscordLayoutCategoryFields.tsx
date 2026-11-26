import { Plus, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { focusOnMount, newChannel } from '../lib/layout-form'
import type {
  CategoryDraft,
  ChannelDraft,
  LayoutErrors,
} from '../lib/layout-form'
import { DISCORD_NAME_MAX } from '../lib/limits'
import type { DiscordChannelType } from '../types'

const CHANNEL_TYPES: { value: DiscordChannelType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'voice', label: 'Voice' },
]

interface DiscordLayoutCategoryFieldsProps {
  category: CategoryDraft
  /** 1-based, for the legend and the accessible names. */
  position: number
  errors: LayoutErrors
  /** The key of the row added last: its name field takes focus. */
  focusKey: string | undefined
  /** False when the template is at its channel limit. */
  canAddChannel: boolean
  /** False for the only category: a template needs one. */
  canRemove: boolean
  onChange: (category: CategoryDraft) => void
  onAdded: (key: string) => void
  onRemove: () => void
}

// One category of a layout template: its name and its channels.
export function DiscordLayoutCategoryFields({
  category,
  position,
  errors,
  focusKey,
  canAddChannel,
  canRemove,
  onChange,
  onAdded,
  onRemove,
}: DiscordLayoutCategoryFieldsProps) {
  // Removing a channel removes the button that had focus; focus goes to "Add channel".
  const addButtonRef = useRef<HTMLButtonElement>(null)

  function changeChannel(key: string, change: Partial<ChannelDraft>) {
    onChange({
      ...category,
      channels: category.channels.map((channel) =>
        channel.key === key ? { ...channel, ...change } : channel,
      ),
    })
  }

  function addChannel() {
    const channel = newChannel()
    onChange({ ...category, channels: [...category.channels, channel] })
    onAdded(channel.key)
  }

  function removeChannel(key: string) {
    onChange({
      ...category,
      channels: category.channels.filter((channel) => channel.key !== key),
    })
    addButtonRef.current?.focus()
  }

  const channelsError = errors[`${category.key}.channels`]

  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-lg border border-border p-3">
      <legend className="paragraph-sm px-1 font-medium text-foreground">
        Category {position}
      </legend>

      <div className="flex items-start gap-2">
        <McInput
          ref={category.key === focusKey ? focusOnMount : undefined}
          aria-label={`Name of category ${position}`}
          placeholder="Category name"
          required
          maxLength={DISCORD_NAME_MAX}
          autoComplete="off"
          value={category.name}
          onChange={(e) => onChange({ ...category, name: e.target.value })}
          error={errors[category.key]}
          className="min-w-0 flex-1"
        />
        {canRemove && (
          <McButton
            type="button"
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<Trash2 aria-hidden="true" />}
            aria-label={`Remove category ${position}`}
            onClick={onRemove}
            className="min-h-11 min-w-11"
          />
        )}
      </div>

      <ul className="flex flex-col gap-2 border-l-2 border-border pl-3">
        {category.channels.map((channel, index) => (
          <li key={channel.key} className="flex items-start gap-2">
            <McInput
              ref={channel.key === focusKey ? focusOnMount : undefined}
              aria-label={`Name of channel ${index + 1} in category ${position}`}
              placeholder="Channel name"
              required
              maxLength={DISCORD_NAME_MAX}
              autoComplete="off"
              value={channel.name}
              onChange={(e) =>
                changeChannel(channel.key, { name: e.target.value })
              }
              error={errors[channel.key]}
              className="min-w-0 flex-1"
            />
            <McSelect
              items={CHANNEL_TYPES}
              value={channel.type}
              onValueChange={(value) => {
                if (value) {
                  changeChannel(channel.key, { type: value })
                }
              }}
            >
              <McSelectTrigger
                aria-label={`Type of channel ${index + 1} in category ${position}`}
                className="min-h-11 w-24 shrink-0"
              >
                <McSelectValue />
              </McSelectTrigger>
              <McSelectContent>
                {CHANNEL_TYPES.map((type) => (
                  <McSelectItem key={type.value} value={type.value}>
                    {type.label}
                  </McSelectItem>
                ))}
              </McSelectContent>
            </McSelect>
            {category.channels.length > 1 && (
              <McButton
                type="button"
                variant="tertiary"
                size="sm"
                icon="only"
                iconDefinition={<Trash2 aria-hidden="true" />}
                aria-label={`Remove channel ${index + 1} from category ${position}`}
                onClick={() => removeChannel(channel.key)}
                className="min-h-11 min-w-11"
              />
            )}
          </li>
        ))}
      </ul>

      {channelsError && (
        <p role="alert" className="paragraph-sm text-destructive">
          {channelsError}
        </p>
      )}

      <McButton
        ref={addButtonRef}
        type="button"
        variant="secondary"
        size="sm"
        icon="leading"
        iconDefinition={<Plus aria-hidden="true" />}
        disabled={!canAddChannel}
        onClick={addChannel}
        className="min-h-11 self-start"
      >
        Add channel
      </McButton>
    </fieldset>
  )
}
