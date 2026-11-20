import { Plus } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toEmailTemplateError } from '../api/mappers'
import { useDeleteEmailTemplate } from '../api/mutations'
import { useEmailTemplates } from '../api/queries'
import { KIND_LABELS, personTypePhrase } from '../lib/labels'
import { resolveTemplate, templatesOf } from '../lib/resolve'
import type {
  EditorTarget,
  EmailTemplate,
  PersonTypeOption,
  TemplateKind,
} from '../types'
import { AppliedTemplates } from './AppliedTemplates'
import { KindSection } from './KindSection'
import { TemplateEditorDialog } from './TemplateEditorDialog'
import { TemplateListSkeleton } from './TemplateListSkeleton'
import { TemplateRow } from './TemplateRow'

interface EventEmailsPanelProps {
  eventId: string
  eventArchived: boolean
  /** Every person type, archived ones included, from the route; undefined while they load or when they failed. */
  personTypes: readonly PersonTypeOption[] | undefined
  /** The email kind on screen, kept in the URL by the route. */
  kind: TemplateKind
  onKindChange: (kind: TemplateKind) => void
}

// The event's Emails tab (S14): which template each email uses here, and this event's own overrides.
// Removing an override falls back to the shared default.
export function EventEmailsPanel({
  eventId,
  eventArchived,
  personTypes,
  kind,
  onKindChange,
}: EventEmailsPanelProps) {
  const templates = useEmailTemplates(eventId)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create') && !eventArchived
  const [target, setTarget] = useState<EditorTarget>()
  const [isEditing, setIsEditing] = useState(false)
  const [removing, setRemoving] = useState<EmailTemplate>()
  const [isRemoving, setIsRemoving] = useState(false)
  const deleteTemplate = useDeleteEmailTemplate()
  const headingId = useId()
  // Removing deletes the row whose button opened the dialog, so focus goes to the heading instead.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const removed = useRef(false)

  const list = templates.data ?? []
  const overrides = templatesOf(list, eventId, kind)
  const taken = new Set(overrides.map((row) => row.personTypeId))
  const choices = [
    ...(taken.has(null) ? [] : [null]),
    ...(personTypes ?? [])
      .filter((type) => !type.archived)
      .map(({ id }) => id)
      .filter((id) => !taken.has(id)),
  ]

  function open(next: EditorTarget) {
    setTarget(next)
    setIsEditing(true)
  }

  function startOverride() {
    // Starts from the text the event uses now for the chosen type, so HR changes only what differs.
    open({
      mode: 'create',
      eventId,
      kind,
      choices,
      initialFor: (personTypeId) => {
        const current = resolveTemplate(list, eventId, kind, personTypeId)
        return current && { subject: current.subject, body: current.body }
      },
    })
  }

  function remove(template: EmailTemplate) {
    deleteTemplate.mutate(template.id, {
      onSuccess: () => {
        removed.current = true
        setIsRemoving(false)
        toast.success(
          `This event now uses the default ${KIND_LABELS[template.kind].toLowerCase()} email for ${personTypePhrase(template.personTypeId, personTypes)}.`,
        )
      },
    })
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="header-xs text-foreground outline-none"
        >
          Templates
        </h2>
        <p className="paragraph-sm text-muted-foreground">
          Each email uses the shared default from Settings unless this event has
          its own.
        </p>
      </div>

      {templates.data === undefined ? (
        templates.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The emails could not be loaded"
              description={toEmailTemplateError(templates.error).message}
            />
            <McButton
              variant="secondary"
              isLoading={templates.isFetching}
              onClick={() => void templates.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <TemplateListSkeleton label="Loading the emails" />
        )
      ) : (
        <KindSection
          kind={kind}
          onKindChange={onKindChange}
          action={
            editable &&
            choices.length > 0 && (
              <McButton
                variant="secondary"
                size="sm"
                icon="leading"
                iconDefinition={<Plus aria-hidden="true" />}
                aria-label={`Override the ${KIND_LABELS[kind].toLowerCase()} email for this event`}
                onClick={startOverride}
                className="min-h-11"
              >
                Override
              </McButton>
            )
          }
        >
          <AppliedTemplates
            templates={list}
            eventId={eventId}
            kind={kind}
            personTypes={personTypes}
          />
          {overrides.length > 0 && (
            <ul
              aria-label={`This event’s own ${KIND_LABELS[kind].toLowerCase()} emails`}
              className="flex flex-col gap-2"
            >
              {overrides.map((template) => (
                <TemplateRow
                  key={template.id}
                  template={template}
                  personTypes={personTypes}
                  editable={editable}
                  onOpen={() =>
                    open({ mode: editable ? 'edit' : 'view', template })
                  }
                  removeLabel="Remove override"
                  onRemove={() => {
                    deleteTemplate.reset()
                    removed.current = false
                    setRemoving(template)
                    setIsRemoving(true)
                  }}
                />
              ))}
            </ul>
          )}
        </KindSection>
      )}

      <TemplateEditorDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        target={target}
        personTypes={personTypes}
        onSaved={(template, created) =>
          toast.success(
            created
              ? `This event now has its own ${KIND_LABELS[template.kind].toLowerCase()} email.`
              : `The ${KIND_LABELS[template.kind].toLowerCase()} email is saved.`,
          )
        }
      />
      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        title={`Remove this event’s ${removing ? KIND_LABELS[removing.kind].toLowerCase() : ''} email for ${personTypePhrase(removing?.personTypeId ?? null, personTypes)}?`}
        description="Its text is deleted and the event falls back to the shared default."
        confirmLabel="Remove override"
        onConfirm={() => {
          if (removing) {
            remove(removing)
          }
        }}
        finalFocus={() => (removed.current ? headingRef.current : true)}
        isPending={deleteTemplate.isPending}
        error={
          deleteTemplate.isError
            ? toEmailTemplateError(deleteTemplate.error).message
            : undefined
        }
      />
    </section>
  )
}
