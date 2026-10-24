import { DeliveryStatus } from '../types'
import type { DeliveryStatusType } from '../types'

const DS = DeliveryStatus

const STATUS_CONFIG: Record<DeliveryStatus, { label: string; className: string }> = {
  [DS.pending]: {
    label: 'Pending',
    className:
      'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]',
  },
  [DS.sending]: {
    label: 'Sending',
    className:
      'border-[color-mix(in_oklab,var(--lagoon)_30%,var(--line))] bg-[color-mix(in_oklab,var(--lagoon)_12%,transparent)] text-[var(--lagoon-deep)]',
  },
  [DS.sent]: {
    label: 'Sent',
    className:
      'border-[color-mix(in_oklab,var(--palm)_30%,var(--line))] bg-[color-mix(in_oklab,var(--palm)_12%,transparent)] text-[var(--palm)]',
  },
  [DS.failed]: {
    label: 'Failed',
    className:
      'border-[rgba(196,71,71,0.28)] bg-[rgba(196,71,71,0.1)] text-[#9f3030]',
  },
}

export default function DeliveryStatusBadge({ status }: { status: DeliveryStatusType }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG[DS.pending]
  return (
    <span
      role="status"
      aria-label={`Delivery status: ${cfg.label}`}
      className={`demo-pill ${cfg.className}`}
    >
      {status === DS.sending && (
        <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      )}
      {cfg.label}
    </span>
  )
}
