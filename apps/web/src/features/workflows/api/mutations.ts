import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { workflowsKeys } from './keys'
import { toWorkflow, toWorkflowStage } from './mappers'
import { workflowsService } from './service'
import type { CreateWorkflowInput, StageKind } from '../types'

// A change can touch an event's list and the defaults (a copy starts from a default), so every list is
// refreshed. Awaited, so the screen shows the change by the time the caller shows its toast or moves focus.
const refreshLists = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: workflowsKeys.lists() })

export function useCreateWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ fromWorkflowId, ...input }: CreateWorkflowInput) => {
      const dto = await workflowsService.create(
        fromWorkflowId ? { ...input, fromWorkflowId } : input,
      )
      await refreshLists(queryClient)
      return toWorkflow(dto)
    },
  })
}

// A new event starts from the club defaults: the route calls this right after the event is created.
export function useSeedEventWorkflows() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (eventId: string) => {
      const dtos = await workflowsService.seedDefaults({ eventId })
      await refreshLists(queryClient)
      return dtos.map(toWorkflow)
    },
  })
}

export function useRenameWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const dto = await workflowsService.update(id, { name })
      await refreshLists(queryClient)
      return toWorkflow(dto)
    },
  })
}

export function useDeleteWorkflow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await workflowsService.remove(id)
      await refreshLists(queryClient)
    },
  })
}

export function useCreateStage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      workflowId: string
      name: string
      kind: StageKind
    }) => {
      const dto = await workflowsService.createStage(input)
      await refreshLists(queryClient)
      return toWorkflowStage(dto)
    },
  })
}

/** A rename, a new kind, or both. */
export function useUpdateStage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...changes
    }: {
      id: string
      name?: string
      kind?: StageKind
    }) => {
      const dto = await workflowsService.updateStage(id, changes)
      await refreshLists(queryClient)
      return toWorkflowStage(dto)
    },
  })
}

/** `stageIds`: every stage of the workflow, in the new order. */
export function useReorderStages() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      workflowId,
      stageIds,
    }: {
      workflowId: string
      stageIds: string[]
    }) => {
      try {
        const dtos = await workflowsService.reorderStages(workflowId, {
          stageIds,
        })
        return dtos.map(toWorkflowStage)
      } finally {
        // Also after a refusal (the stages changed meanwhile), so the next try starts from the real order.
        await refreshLists(queryClient)
      }
    },
  })
}

export function useDeleteStage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await workflowsService.removeStage(id)
      } finally {
        // A refusal for people in the stage means the count shown was stale.
        await Promise.all([
          refreshLists(queryClient),
          queryClient.invalidateQueries({
            queryKey: workflowsKeys.occupancies(),
          }),
        ])
      }
    },
  })
}
