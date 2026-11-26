import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { McInput } from '@/shared/components/ui/mc-input'
import { toDiscordError } from '../api/mappers'
import {
  useCreateDiscordLayout,
  useUpdateDiscordLayout,
} from '../api/mutations'
import {
  countChannels,
  newCategory,
  toLayoutDraft,
  validateLayoutDraft,
} from '../lib/layout-form'
import type {
  CategoryDraft,
  LayoutDraft,
  LayoutErrors,
} from '../lib/layout-form'
import {
  EVENT_NAME_TOKEN,
  LAYOUT_CATEGORIES_MAX,
  LAYOUT_CHANNELS_PER_CATEGORY_MAX,
  LAYOUT_CHANNELS_TOTAL_MAX,
  LAYOUT_NAME_MAX,
} from '../lib/limits'
import type { DiscordLayout } from '../types'
import { DiscordLayoutCategoryFields } from './DiscordLayoutCategoryFields'
import { DiscordLayoutRoleFields } from './DiscordLayoutRoleFields'

interface DiscordLayoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The template to edit; none creates a new one. Kept by the caller during the closing animation. */
  layout?: DiscordLayout
  /** Called once the API saved the template; the dialog then closes. */
  onSaved?: (layout: DiscordLayout, created: boolean) => void
}

export function DiscordLayoutDialog({
  open,
  onOpenChange,
  layout,
  onSaved,
}: DiscordLayoutDialogProps) {
  return (
    <McDialog open={open} onOpenChange={onOpenChange}>
      <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100%-2rem))] overflow-y-auto">
        {/* Mounted only while open, so every opening starts from the template as saved. */}
        <LayoutForm
          layout={layout}
          onSaved={(saved, created) => {
            onOpenChange(false)
            onSaved?.(saved, created)
          }}
        />
      </McDialogContent>
    </McDialog>
  )
}

function LayoutForm({
  layout,
  onSaved,
}: {
  layout: DiscordLayout | undefined
  onSaved: (layout: DiscordLayout, created: boolean) => void
}) {
  const [draft, setDraft] = useState<LayoutDraft>(() => toLayoutDraft(layout))
  const [errors, setErrors] = useState<LayoutErrors>({})
  const [formError, setFormError] = useState<string>()
  // The row added last: its name field takes focus when it appears.
  const [focusKey, setFocusKey] = useState<string>()
  const createLayout = useCreateDiscordLayout()
  const updateLayout = useUpdateDiscordLayout()
  const isPending = createLayout.isPending || updateLayout.isPending
  // Removing a category removes the button that had focus; focus goes to "Add category".
  const addCategoryRef = useRef<HTMLButtonElement>(null)

  const channelCount = countChannels(draft)

  function changeCategory(category: CategoryDraft) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.map((item) =>
        item.key === category.key ? category : item,
      ),
    }))
  }

  function addCategory() {
    const category = newCategory()
    setDraft((current) => ({
      ...current,
      categories: [...current.categories, category],
    }))
    setFocusKey(category.key)
  }

  function removeCategory(key: string) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.filter((item) => item.key !== key),
    }))
    addCategoryRef.current?.focus()
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setFormError(undefined)

    const result = validateLayoutDraft(draft)
    if (!result.ok) {
      setErrors(result.errors)
      setFormError('Check the highlighted fields.')
      return
    }
    setErrors({})

    try {
      const saved = layout
        ? await updateLayout.mutateAsync({ id: layout.id, input: result.input })
        : await createLayout.mutateAsync(result.input)
      onSaved(saved, !layout)
    } catch (error) {
      const { message, fields } = toDiscordError(error)
      // The form checks what the API checks, so a refusal is nearly always the name being taken.
      // Any other field the API names is quoted in the alert: its path does not match a row here.
      const other = Object.entries(fields).find(([field]) => field !== 'name')
      setErrors(fields.name ? { name: fields.name } : {})
      setFormError(other?.[1] ? `${message} ${other[1]}` : message)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <McDialogHeader>
        <McDialogTitle>
          {layout ? 'Edit the layout template' : 'New layout template'}
        </McDialogTitle>
        <McDialogDescription>
          The categories, channels and roles created on an event’s Discord
          server. Write <code className="font-mono">{EVENT_NAME_TOKEN}</code> in
          a name to put the event’s name there.
        </McDialogDescription>
      </McDialogHeader>

      {formError && (
        <McAlert
          variant="destructive"
          title="The template was not saved"
          description={formError}
        />
      )}

      <McInput
        name="name"
        label="Template name"
        required
        maxLength={LAYOUT_NAME_MAX}
        autoComplete="off"
        value={draft.name}
        onChange={(e) =>
          setDraft((current) => ({ ...current, name: e.target.value }))
        }
        error={errors.name}
      />

      <div className="flex flex-col gap-3">
        {draft.categories.map((category, index) => (
          <DiscordLayoutCategoryFields
            key={category.key}
            category={category}
            position={index + 1}
            errors={errors}
            focusKey={focusKey}
            canAddChannel={
              category.channels.length < LAYOUT_CHANNELS_PER_CATEGORY_MAX &&
              channelCount < LAYOUT_CHANNELS_TOTAL_MAX
            }
            canRemove={draft.categories.length > 1}
            onChange={changeCategory}
            onAdded={setFocusKey}
            onRemove={() => removeCategory(category.key)}
          />
        ))}
        {errors.categories && (
          <p role="alert" className="paragraph-sm text-destructive">
            {errors.categories}
          </p>
        )}
        <McButton
          ref={addCategoryRef}
          type="button"
          variant="secondary"
          size="sm"
          icon="leading"
          iconDefinition={<Plus aria-hidden="true" />}
          disabled={
            draft.categories.length >= LAYOUT_CATEGORIES_MAX ||
            channelCount >= LAYOUT_CHANNELS_TOTAL_MAX
          }
          onClick={addCategory}
          className="min-h-11 self-start"
        >
          Add category
        </McButton>
      </div>

      <DiscordLayoutRoleFields
        roles={draft.roles}
        errors={errors}
        focusKey={focusKey}
        onChange={(roles) => setDraft((current) => ({ ...current, roles }))}
        onAdded={setFocusKey}
      />

      <McDialogFooter className="pb-0">
        <McDialogClose
          render={
            <McButton type="button" variant="secondary" className="min-h-11">
              Cancel
            </McButton>
          }
        />
        <McButton type="submit" disabled={isPending} className="min-h-11">
          {isPending ? 'Saving…' : 'Save template'}
        </McButton>
      </McDialogFooter>
    </form>
  )
}
