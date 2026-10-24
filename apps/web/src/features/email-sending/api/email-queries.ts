import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  previewEmail,
  sendEmail,
  listDeliveries,
  resendOne,
  resendFailed,
  getEmailCapabilities,
} from './email-api'

import type {
  EmailPreviewRequest,
  EmailSendRequest,
  EmailListParams,
  ResendFailedRequest,
  DeliveryStatus,
  DeliveryRecord,
} from '../types'

// ─── Query keys ──────────────────────────────────────────────────────

export const emailKeys = {
  all: ['email'] as const,
  preview: (req: EmailPreviewRequest) => [...emailKeys.all, 'preview', req] as const,
  deliveries: (eventId: string, status?: DeliveryStatus, kind?: string) =>
    [...emailKeys.all, 'deliveries', { eventId, status, kind }] as const,
  capabilities: () => [...emailKeys.all, 'capabilities'] as const,
}

// ─── Preview ─────────────────────────────────────────────────────────

export function useEmailPreview(req: EmailPreviewRequest | null) {
  return useQuery({
    queryKey: emailKeys.preview(req!),
    queryFn: () => previewEmail(req!),
    enabled: !!req?.eventId && !!req?.workflowId && !!req?.kind,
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
    enabled: !!params?.eventId,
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
