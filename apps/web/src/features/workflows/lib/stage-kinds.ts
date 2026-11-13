import type { StageKind } from '../types'

interface StageKindText {
  label: string
  /** What the platform does with a stage of this kind, shown next to the kind select. */
  description: string
}

// The code relies on these kinds (scope S11); the stage names are free.
export const STAGE_KIND_TEXT: Record<StageKind, StageKindText> = {
  intake: {
    label: 'Intake',
    description:
      'Where people arrive, from a form or an import. Every workflow has exactly one.',
  },
  review: {
    label: 'Review',
    description:
      'A reviewer decides here: accept, waitlist or reject. Required for staff and participants.',
  },
  accepted: {
    label: 'Accepted',
    description:
      'Accepted by a reviewer. People here get their QR code and can check in.',
  },
  waitlisted: {
    label: 'Waitlisted',
    description: 'Put on the waitlist by a reviewer, with a reason.',
  },
  rejected: {
    label: 'Rejected',
    description: 'Rejected by a reviewer, with a reason.',
  },
  checkpoint: {
    label: 'Checkpoint',
    description:
      'A step of your own between the others, such as a briefing or a confirmation.',
  },
  attended: {
    label: 'Attended',
    description: 'Reached when the person’s QR code is scanned at check-in.',
  },
}
