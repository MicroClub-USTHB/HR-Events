import { queryOptions, useQuery } from '@tanstack/react-query'
import { formsKeys } from './keys'
import { toEventForm, toEventFormDetail } from './mappers'
import { formsService } from './service'

// The cache holds the wire data; select maps it for each reader. Archived forms stay out of the list.
export const formListOptions = (eventId: string) =>
  queryOptions({
    queryKey: formsKeys.list(eventId),
    queryFn: () => formsService.list(eventId),
    select: (forms) => forms.map(toEventForm).filter((form) => !form.archived),
  })

export const useForms = (eventId: string) => useQuery(formListOptions(eventId))

export const formDetailOptions = (id: string) =>
  queryOptions({
    queryKey: formsKeys.detail(id),
    queryFn: () => formsService.get(id),
    select: toEventFormDetail,
  })

export const useForm = (id: string) => useQuery(formDetailOptions(id))
