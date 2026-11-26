import type { EmailTemplate, TemplateKind } from '../types'

// Lower is more specific: the event's own template for the type, the event's for every type,
// the default for the type, then the default. Same order as the API's resolve (email.template.domain.ts).
const rank = (template: EmailTemplate) =>
  (template.eventId ? 0 : 2) + (template.personTypeId ? 0 : 1)

/**
 * The template a send of this kind uses for a person of this type in this event (null type: a person whose type
 * has no template of its own), or undefined when none exists yet.
 */
export function resolveTemplate(
  templates: readonly EmailTemplate[],
  eventId: string,
  kind: TemplateKind,
  personTypeId: string | null,
): EmailTemplate | undefined {
  return templates
    .filter(
      (template) =>
        template.kind === kind &&
        (template.eventId === null || template.eventId === eventId) &&
        (template.personTypeId === null ||
          template.personTypeId === personTypeId),
    )
    .reduce<EmailTemplate | undefined>(
      (best, template) =>
        best === undefined || rank(template) < rank(best) ? template : best,
      undefined,
    )
}

/** Templates of one scope (the defaults when eventId is null), the every-type one first. */
export function templatesOf(
  templates: readonly EmailTemplate[],
  eventId: string | null,
  kind: TemplateKind,
): EmailTemplate[] {
  return templates
    .filter(
      (template) => template.eventId === eventId && template.kind === kind,
    )
    .sort(
      (a, b) =>
        Number(a.personTypeId !== null) - Number(b.personTypeId !== null),
    )
}
