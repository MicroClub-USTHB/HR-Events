import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { PersonTypeDto } from '@hr-event/contracts'
import { toPersonType } from './mappers'
import { personTypeListOptions } from './queries'
import { personTypesService } from './service'

// The API answers with the type after the change. It goes into the list at once, so the list is already
// right when the caller shows its toast or moves focus; the list is then read again in the background
// (not awaited) in case someone else changed it meanwhile.
function storePersonType(
  queryClient: QueryClient,
  update: (types: PersonTypeDto[]) => PersonTypeDto[],
) {
  const { queryKey } = personTypeListOptions()
  queryClient.setQueryData(queryKey, (types) => types && update(types))
  void queryClient.invalidateQueries({ queryKey })
}

const replace = (dto: PersonTypeDto) => (types: PersonTypeDto[]) =>
  types.map((type) => (type.id === dto.id ? dto : type))

export function useCreatePersonType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const dto = await personTypesService.create({ name })
      storePersonType(queryClient, (types) => [...types, dto])
      return toPersonType(dto)
    },
  })
}

export function useRenamePersonType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const dto = await personTypesService.rename(id, { name })
      storePersonType(queryClient, replace(dto))
      return toPersonType(dto)
    },
  })
}

// An archived type stays in the list (the API returns it, with archivedAt set): it moves to the archived section.
export function useArchivePersonType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await personTypesService.archive(id)
      storePersonType(queryClient, replace(dto))
      return toPersonType(dto)
    },
  })
}
