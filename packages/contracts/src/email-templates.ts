// Wire shapes of the email templates (S14): camelCase, ISO-8601 strings.
export const EMAIL_TEMPLATE_KINDS = ['accepted', 'waitlisted', 'rejected'] as const

export type EmailTemplateKind = (typeof EMAIL_TEMPLATE_KINDS)[number]

/** The only `{{variables}}` a template may use; `qrCode` is accepted-only. */
export const EMAIL_TEMPLATE_VARIABLES = [
  'name',
  'eventName',
  'eventDate',
  'eventLocation',
  'personType',
  'teamName',
  'qrCode',
] as const

export type EmailTemplateVariable = (typeof EMAIL_TEMPLATE_VARIABLES)[number]

/** `subject` and `body` are stored as plain text with `{{variables}}`; only a render turns the body into HTML. */
export interface EmailTemplateDto {
  id: string
  /** null is the shared default */
  eventId: string | null
  /** null applies to every person type */
  personTypeId: string | null
  kind: EmailTemplateKind
  subject: string
  body: string
  updatedBy: string
}

export interface CreateEmailTemplateDto {
  eventId?: string | null
  personTypeId?: string | null
  kind: EmailTemplateKind
  subject: string
  body: string
}

export type UpdateEmailTemplateDto = Pick<CreateEmailTemplateDto, 'subject' | 'body'>

export interface PreviewEmailTemplateDto {
  kind: EmailTemplateKind
  subject: string
  body: string
  /** Real event whose name, date and location fill the sample; a fixed sample event otherwise. */
  eventId?: string
  /** Overrides of the sample person. */
  sample?: Partial<Record<'name' | 'personType' | 'teamName', string>>
}

export interface EmailTemplatePreviewDto {
  /** plain text */
  subject: string
  /** HTML, everything escaped; line breaks as `<br>` */
  body: string
}

/**
 * `statusCode` in the error body of the email endpoints (51800 block).
 * `unknownVariable` carries the offending and the allowed names in `metadata`.
 * @public
 */
export enum EnumEmailStatusCodeError {
  notFound = 51800,
  unknownVariable = 51801,
  duplicateScope = 51802,
  noRecipients = 51803,
  sendTemplateMissing = 51804,
  sendNotFound = 51805,
  sendNotFailed = 51806,
}
