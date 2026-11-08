import { McAlert } from '@/shared/components/ui/mc-alert'
import { personTypeLabel } from '../lib/labels'
import { resolveTemplate } from '../lib/resolve'
import type { EmailTemplate, PersonTypeOption, TemplateKind } from '../types'

interface AppliedTemplatesProps {
  /** The shared defaults plus this event's overrides. */
  templates: readonly EmailTemplate[]
  eventId: string
  kind: TemplateKind
  personTypes: readonly PersonTypeOption[] | undefined
}

const source = (template: EmailTemplate) =>
  template.eventId === null
    ? template.personTypeId === null
      ? 'the shared default'
      : 'the shared default for this type'
    : template.personTypeId === null
      ? 'this event’s own email'
      : 'this event’s own email for this type'

// The banner of one kind: what a send uses here for most people, then for each type that has its own wording.
export function AppliedTemplates({
  templates,
  eventId,
  kind,
  personTypes,
}: AppliedTemplatesProps) {
  const general = resolveTemplate(templates, eventId, kind, null)
  // Types with wording of their own (default or override) may get something else than the general one.
  const typeIds = [
    ...new Set(
      templates
        .filter(
          (template) =>
            template.kind === kind &&
            template.personTypeId !== null &&
            (template.eventId === null || template.eventId === eventId),
        )
        .map((template) => template.personTypeId ?? ''),
    ),
  ]

  return (
    <McAlert
      variant="default"
      // Information, not an alarm: read in place, not announced on every render.
      role="note"
      className="w-full max-w-none"
      title={
        general
          ? `Uses ${source(general)}`
          : 'No email for every person type yet'
      }
      description={
        general
          ? `Subject: ${general.subject}`
          : 'Write a shared default in Settings, or this event’s own email.'
      }
      items={typeIds.map((typeId) => {
        const applied = resolveTemplate(templates, eventId, kind, typeId)
        return `${personTypeLabel(typeId, personTypes)}: ${applied ? source(applied) : 'no email'}`
      })}
    />
  )
}
