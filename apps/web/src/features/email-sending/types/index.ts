// Feature-local type re-exports from the shared contracts package.
export type {
  EmailSendRequest,
  EmailSendResult,
  EmailPreviewRequest,
  EmailPreviewResult,
  DeliveryRecord,
  EmailListParams,
  ResendFailedRequest,
  ResendResult,
  EmailCapabilities,
} from '@hr-event/contracts'

export {
  EmailKind,
  DeliveryStatus,
} from '@hr-event/contracts'

export type EmailKindType = (typeof import('@hr-event/contracts').EmailKind)[keyof typeof import('@hr-event/contracts').EmailKind]
export type DeliveryStatusType = (typeof import('@hr-event/contracts').DeliveryStatus)[keyof typeof import('@hr-event/contracts').DeliveryStatus]
