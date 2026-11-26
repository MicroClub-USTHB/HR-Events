import { Archive, Lock, Pencil } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { cn } from '@/shared/lib/utils'
import { toPersonTypeError } from '../api/mappers'
import { useRenamePersonType } from '../api/mutations'
import { PERSON_TYPE_NAME_MAX, personTypeNameSchema } from '../lib/name'
import type { PersonType } from '../types'

interface PersonTypeRowProps {
  type: PersonType
  /** Shows Rename and Archive (events.create); built-in types never get them. */
  editable: boolean
  onRenamed: (name: string) => void
  onArchive: () => void
}

// One active type. Built-in types (staff, participant) show a lock instead of actions: the API refuses
// to rename or archive them (51202).
export function PersonTypeRow({
  type,
  editable,
  onRenamed,
  onArchive,
}: PersonTypeRowProps) {
  const renamePersonType = useRenamePersonType()
  const [isRenaming, setIsRenaming] = useState(false)
  const [draft, setDraft] = useState(type.name)
  const [error, setError] = useState<string>()
  // Closing the rename form brings the Rename button back; focus returns to it.
  const focusRenameButton = useRef(false)

  // The rename field, focused when it opens and again after a failed save: the Save button is disabled
  // while the request runs, which drops focus to the page.
  const inputRef = useRef<HTMLInputElement | null>(null)
  // Called once per mount, unlike an inline callback which re-runs on every render.
  const focusOnMount = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node
    node?.focus()
  }, [])
  const renameButtonRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && focusRenameButton.current) {
      focusRenameButton.current = false
      node.focus()
    }
  }, [])

  function closeRename() {
    focusRenameButton.current = true
    setIsRenaming(false)
  }

  function startRename() {
    setDraft(type.name)
    setError(undefined)
    setIsRenaming(true)
  }

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = personTypeNameSchema.safeParse(draft)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    if (parsed.data === type.name) {
      closeRename()
      return
    }
    renamePersonType.mutate(
      { id: type.id, name: parsed.data },
      {
        onSuccess: (renamed) => {
          closeRename()
          onRenamed(renamed.name)
        },
        onError: (failure) => {
          const { message, fields } = toPersonTypeError(failure)
          setError(fields.name ?? message)
          inputRef.current?.focus()
        },
      },
    )
  }

  return (
    <li
      className={cn(
        'flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-0.5',
        // The rename field and its buttons need the whole row.
        isRenaming &&
          'flex-col items-stretch py-2 sm:col-span-full sm:flex-row sm:items-start',
      )}
    >
      {isRenaming ? (
        <form
          noValidate
          onSubmit={submitRename}
          className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start"
        >
          <McInput
            // Opened on purpose by the Rename button, so focus goes straight to the field.
            ref={focusOnMount}
            aria-label={`New name for ${type.name}`}
            required
            maxLength={PERSON_TYPE_NAME_MAX}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                closeRename()
              }
            }}
            error={error}
            className="min-w-0 flex-1"
          />
          <div className="flex gap-2">
            <McButton
              type="submit"
              disabled={renamePersonType.isPending}
              className="min-h-11"
            >
              {renamePersonType.isPending ? 'Saving…' : 'Save'}
            </McButton>
            <McButton
              type="button"
              variant="secondary"
              onClick={closeRename}
              className="min-h-11"
            >
              Cancel
            </McButton>
          </div>
        </form>
      ) : (
        <>
          <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2">
            <span className="paragraph-sm min-w-0 break-words text-foreground">
              {type.name}
            </span>
            {type.builtin && (
              // The words say it too, so the icon is never the only signal.
              <McBadge variant="secondary" className="gap-1">
                <Lock className="size-3" aria-hidden="true" />
                Built in
              </McBadge>
            )}
          </div>
          {editable && !type.builtin && (
            <div className="flex shrink-0">
              <McButton
                variant="tertiary"
                size="sm"
                icon="only"
                iconDefinition={<Pencil aria-hidden="true" />}
                ref={renameButtonRef}
                aria-label={`Rename ${type.name}`}
                onClick={startRename}
                className="min-h-11 min-w-11"
              />
              <McButton
                variant="tertiary"
                size="sm"
                icon="only"
                iconDefinition={<Archive aria-hidden="true" />}
                aria-label={`Archive ${type.name}`}
                onClick={onArchive}
                className="min-h-11 min-w-11"
              />
            </div>
          )}
        </>
      )}
    </li>
  )
}
