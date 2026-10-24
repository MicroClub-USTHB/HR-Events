import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  previewEmail,
  sendEmail,
  listDeliveries,
  resendOne,
  resendFailed,
  getEmailCapabilities,
} from './email-api'
import { eventWorkflowApi } from './event-workflow-api'
import { authApi } from './auth-api'

import type {
  EmailPreviewRequest,
  EmailSendRequest,
  EmailListParams,
  ResendFailedRequest,
  DeliveryStatus,
  DeliveryRecord,
} from '../types'
import type { EventDto, WorkflowDto, MeDto } from '@hr-event/contracts'
import { ApiError } from '@/shared/types'

// ─── Query keys ──────────────────────────────────────────────────────

export const emailKeys = {
  all: ['email'] as const,
  preview: (req: EmailPreviewRequest) => [...emailKeys.all, 'preview', req] as const,
  deliveries: (eventId: string, status?: DeliveryStatus, kind?: string) =>
    [...emailKeys.all, 'deliveries', { eventId, status, kind }] as const,
  capabilities: () => [...emailKeys.all, 'capabilities'] as const,
  events: () => ['events', 'list'] as const,
  workflows: (eventId: string) => ['workflows', 'list', eventId] as const,
  me: () => ['auth', 'me'] as const,
}

// ─── Events & Workflows Queries ──────────────────────────────────────

export function useEmailEvents() {
  return useQuery({
    queryKey: emailKeys.events(),
    queryFn: async () => {
      const res = await eventWorkflowApi.listEvents()
      // Supports either PaginatedResponse { data: EventDto[] } or ApiResponse { data: EventDto[] }
      if (Array.isArray(res.data)) {
        return res.data as EventDto[]
      }
      return ((res as any).data?.data ?? []) as EventDto[]
    },
    staleTime: 60 * 1000,
  })
}

export function useEmailWorkflows(eventId: string) {
  return useQuery({
    queryKey: emailKeys.workflows(eventId),
    queryFn: async () => {
      const res = await eventWorkflowApi.listWorkflows(eventId)
      return res.data as WorkflowDto[]
    },
    enabled: Boolean(eventId),
    staleTime: 60 * 1000,
  })
}

// ─── Session & Permission Query ──────────────────────────────────────

export function useAuthMe() {
  return useQuery({
    queryKey: emailKeys.me(),
    queryFn: async () => {
      const res = await authApi.me()
      return res.data as MeDto
    },
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error) =>
      error instanceof ApiError &&
      (error.status === 0 || error.status >= 500) &&
      failureCount < 2,
  })
}

// ─── Preview ─────────────────────────────────────────────────────────

export function useEmailPreview(req: EmailPreviewRequest | null) {
  return useQuery({
    queryKey: emailKeys.preview(req!),
    queryFn: () => previewEmail(req!),
    enabled: Boolean(req?.eventId && req?.workflowId && req?.kind),
    staleTime: 0,
  })
}

// ─── Send ────────────────────────────────────────────────────────────

export function useSendEmail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: EmailSendRequest) => sendEmail(body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: emailKeys.deliveries(variables.eventId),
      })
    },
  })
}

// ─── Delivery list ───────────────────────────────────────────────────

export function useDeliveries(
  params: EmailListParams | null,
  opts?: {
    refetchInterval?:
      | number
      | false
      | ((query: { state: { data?: { data: DeliveryRecord[] } } }) => number | false)
  },
) {
  return useQuery({
    queryKey: emailKeys.deliveries(params?.eventId ?? '', params?.status, params?.kind),
    queryFn: () => listDeliveries(params!),
    enabled: Boolean(params?.eventId),
    refetchInterval: opts?.refetchInterval as any,
  })
}

// ─── Resend one ──────────────────────────────────────────────────────

export function useResendOne() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (deliveryId: string) => resendOne(deliveryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: emailKeys.all })
    },
  })
}

// ─── Resend failed (bulk) ────────────────────────────────────────────

export function useResendFailed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ResendFailedRequest) => resendFailed(body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: emailKeys.deliveries(variables.eventId),
      })
    },
  })
}

// ─── Capabilities ────────────────────────────────────────────────────

export function useEmailCapabilities() {
  return useQuery({
    queryKey: emailKeys.capabilities(),
    queryFn: getEmailCapabilities,
    staleTime: 5 * 60 * 1000,
  })
}
