import { queryOptions, useQuery } from '@tanstack/react-query'
import { emailTemplatesKeys } from './keys'
import { toEmailTemplate } from './mappers'
import { emailTemplatesService } from './service'

// The cache holds the wire data; select maps it for each reader. Every change made here refreshes the lists,
// and templates are edited rarely, so a list stays fresh for a while.
export const emailTemplateListOptions = (eventId: string | null) =>
  queryOptions({
    queryKey: emailTemplatesKeys.list(eventId),
    queryFn: () => emailTemplatesService.list(eventId),
    staleTime: 60 * 1000,
    select: (templates) => templates.map(toEmailTemplate),
  })

/** The shared defaults (eventId null), or the defaults plus that event's overrides. */
export const useEmailTemplates = (eventId: string | null) =>
  useQuery(emailTemplateListOptions(eventId))
