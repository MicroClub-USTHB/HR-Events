// How a member's workflow stage reads in a team's view: HR wants to see at a glance who is in, who waits, who is out.
// The stage kinds come from the route (the people feature never imports the workflows feature), as plain text.

export type MemberStatus =
  'accepted' | 'waitlisted' | 'rejected' | 'attended' | 'review'

const STATUS_BY_KIND: Record<string, MemberStatus> = {
  accepted: 'accepted',
  waitlisted: 'waitlisted',
  rejected: 'rejected',
  attended: 'attended',
}

/** A stage kind as a status; anything not decided yet (intake, review, a checkpoint) is "in review". */
export function statusOfKind(kind: string | undefined): MemberStatus {
  return (kind && STATUS_BY_KIND[kind]) || 'review'
}

export const STATUS_ORDER: MemberStatus[] = [
  'accepted',
  'attended',
  'waitlisted',
  'review',
  'rejected',
]

export const STATUS_LABELS: Record<MemberStatus, string> = {
  accepted: 'accepted',
  attended: 'checked in',
  waitlisted: 'waitlisted',
  review: 'in review',
  rejected: 'rejected',
}

/** How many members are in each status, for the statuses that have any, in a fixed order. */
export function countByStatus(
  statuses: MemberStatus[],
): { status: MemberStatus; count: number }[] {
  return STATUS_ORDER.map((status) => ({
    status,
    count: statuses.filter((current) => current === status).length,
  })).filter(({ count }) => count > 0)
}
