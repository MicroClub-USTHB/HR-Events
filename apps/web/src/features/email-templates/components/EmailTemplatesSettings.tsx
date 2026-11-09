import { ChevronRight, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import {
  McCollapsible,
  McCollapsibleContent,
  McCollapsibleTrigger,
} from '@/shared/components/ui/mc-collapsible'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toEmailTemplateError } from '../api/mappers'
import { useDeleteEmailTemplate } from '../api/mutations'
import { useEmailTemplates } from '../api/queries'
import { KIND_LABELS, personTypePhrase } from '../lib/labels'
import { templatesOf } from '../lib/resolve'
import { TEMPLATE_READ_PERMISSIONS } from '../types'
import type {
  EditorTarget,
  EmailTemplate,
  PersonTypeOption,
  TemplateKind,
} from '../types'
import { KindSection } from './KindSection'
import { TemplateEditorDialog } from './TemplateEditorDialog'
import { TemplateListSkeleton } from './TemplateListSkeleton'
import { TemplateRow } from './TemplateRow'

interface EmailTemplatesSettingsProps {
  /** Every person type, archived ones included, from the route; undefined while they load or when they failed. */
  personTypes: readonly PersonTypeOption[] | undefined
  /** The email kind on screen, kept in the URL by the route. */
  kind: TemplateKind
  onKindChange: (kind: TemplateKind) => void
}

// The shared default emails (S14), edited by HR and executives. Only members who may read templates see the
// section: Settings is also open to reviewers and check-in staff, whom the API refuses.
export function EmailTemplatesSettings(props: EmailTemplatesSettingsProps) {
  const canRead = useCan(...TEMPLATE_READ_PERMISSIONS)
  return canRead ? (
    <McCard>
      <DefaultTemplates {...props} />
    </McCard>
  ) : null
}

function DefaultTemplates({
  personTypes,
  kind,
  onKindChange,
}: EmailTemplatesSettingsProps) {
  const templates = useEmailTemplates(null)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')
  const [isOpen, setIsOpen] = useState(false)
  // Kept after closing, so a closing dialog keeps its text during the exit animation; `open` follows isEditing.
  const [target, setTarget] = useState<EditorTarget>()
  const [isEditing, setIsEditing] = useState(false)
  const [removing, setRemoving] = useState<EmailTemplate>()
  const [isRemoving, setIsRemoving] = useState(false)
  const deleteTemplate = useDeleteEmailTemplate()
  // Removing deletes the row whose button opened the dialog, so focus goes to the section's toggle instead.
  const triggerRef = useRef<HTMLButtonElement>(null)
  const removed = useRef(false)

  function open(next: EditorTarget) {
    setTarget(next)
    setIsEditing(true)
  }

  function remove(template: EmailTemplate) {
    deleteTemplate.mutate(template.id, {
      onSuccess: () => {
        removed.current = true
        setIsRemoving(false)
        toast.success(
          `The ${KIND_LABELS[template.kind].toLowerCase()} email for ${personTypePhrase(template.personTypeId, personTypes)} is removed.`,
        )
      },
    })
  }

  const list = templates.data ?? []
  const rows = templatesOf(list, null, kind)
  const taken = new Set(rows.map((row) => row.personTypeId))
  const choices = [
    ...(taken.has(null) ? [] : [null]),
    ...(personTypes ?? [])
      .filter((type) => !type.archived)
      .map(({ id }) => id)
      .filter((id) => !taken.has(id)),
  ]
  const removingName = removing
    ? `the ${KIND_LABELS[removing.kind].toLowerCase()} email for ${personTypePhrase(removing.personTypeId, personTypes)}`
    : 'this email'

  return (
    <section className="flex flex-col gap-3" aria-labelledby="email-templates">
      {/* Closed by default, so Settings stays short. */}
      <McCollapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className="flex flex-col gap-3"
      >
        <h2 className="header-xs text-foreground">
          <McCollapsibleTrigger
            ref={triggerRef}
            className="flex min-h-11 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring [&[data-panel-open]>svg]:rotate-90"
          >
            <ChevronRight
              className="size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none"
              aria-hidden="true"
            />
            <span id="email-templates">Email templates</span>
          </McCollapsibleTrigger>
        </h2>

        {/* Errors show even while the section is closed. */}
        {templates.data === undefined && templates.isError && (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The email templates could not be loaded"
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
        )}

        <McCollapsibleContent className="flex flex-col gap-6">
          <p className="paragraph-sm text-muted-foreground">
            The emails every event sends unless it has its own. Each is written
            once for every person type, and again for a type that needs other
            wording.
          </p>
          {templates.data === undefined ? (
            !templates.isError && (
              <TemplateListSkeleton label="Loading the email templates" />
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
                    aria-label={`Add ${KIND_LABELS[kind] === 'Acceptance' ? 'an' : 'a'} ${KIND_LABELS[kind].toLowerCase()} email`}
                    onClick={() =>
                      open({
                        mode: 'create',
                        eventId: null,
                        kind,
                        choices,
                      })
                    }
                    className="min-h-11"
                  >
                    Add
                  </McButton>
                )
              }
            >
              {!taken.has(null) && (
                <p className="paragraph-sm text-muted-foreground">
                  No default for every person type yet: an event without its own
                  email cannot send this one.
                </p>
              )}
              {rows.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {rows.map((template) => (
                    <TemplateRow
                      key={template.id}
                      template={template}
                      personTypes={personTypes}
                      editable={editable}
                      onOpen={() =>
                        open({
                          mode: editable ? 'edit' : 'view',
                          template,
                        })
                      }
                      // The every-type default is what events fall back to: it is edited, not removed.
                      onRemove={
                        template.personTypeId === null
                          ? undefined
                          : () => {
                              deleteTemplate.reset()
                              removed.current = false
                              setRemoving(template)
                              setIsRemoving(true)
                            }
                      }
                    />
                  ))}
                </ul>
              )}
            </KindSection>
          )}
        </McCollapsibleContent>
      </McCollapsible>

      <TemplateEditorDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        target={target}
        personTypes={personTypes}
        onSaved={(template, created) => {
          // The new template is shown even if the section was closed.
          setIsOpen(true)
          toast.success(
            `The ${KIND_LABELS[template.kind].toLowerCase()} email is ${created ? 'added' : 'saved'}.`,
          )
        }}
      />
      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        title={`Remove ${removingName}?`}
        description="Its text is deleted. People of this type then get the default for every person type, unless an event has its own email."
        confirmLabel="Remove"
        onConfirm={() => {
          if (removing) {
            remove(removing)
          }
        }}
        finalFocus={() => (removed.current ? triggerRef.current : true)}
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
