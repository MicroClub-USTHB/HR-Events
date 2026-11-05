import { queryOptions, useQuery } from '@tanstack/react-query'
import { personTypesKeys } from './keys'
import { toPersonType } from './mappers'
import { personTypesService } from './service'

// The cache holds the wire data; select maps it for each reader. The list rarely changes and every
// change made here refreshes it, so it stays fresh for a while (as the phase list does).
export const personTypeListOptions = () =>
  queryOptions({
    queryKey: personTypesKeys.list(),
    queryFn: () => personTypesService.list(),
    staleTime: 5 * 60 * 1000,
    select: (types) => types.map(toPersonType),
  })

export const usePersonTypes = () => useQuery(personTypeListOptions())
