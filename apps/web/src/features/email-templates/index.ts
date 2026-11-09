// Public API of the email-templates feature. api/service.ts and api/mappers.ts stay internal.
// The person-type names come from the route (route-level composition), never by importing that feature.
export * from './components'
export { emailTemplatesKeys } from './api/keys'
export { emailTemplateListOptions, useEmailTemplates } from './api/queries'
export { TEMPLATE_KINDS, TEMPLATE_READ_PERMISSIONS } from './types'
export type { EmailTemplate, PersonTypeOption, TemplateKind } from './types'
