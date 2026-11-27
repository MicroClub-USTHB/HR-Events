import type { Team } from '../types'

/** How far a team's review is. The route builds it from the people feature; teams only reads the numbers. */
export interface TeamProgress {
  total: number
  /** Accepted, waitlisted, rejected or checked in. */
  decided: number
  accepted: number
  waitlisted: number
  rejected: number
}

export type QueueFilter = 'all' | 'waiting' | 'decided'

export const QUEUE_FILTER_LABELS: Record<QueueFilter, string> = {
  all: 'All',
  waiting: 'To decide',
  decided: 'Done',
}

/** Teams whose name or description holds the search (any case) and that match the filter. A team without members is "all" only. */
export function filterTeams(
  teams: Team[],
  progress: Record<string, TeamProgress> | undefined,
  search: string,
  filter: QueueFilter,
): Team[] {
  const needle = search.trim().toLowerCase()
  return teams.filter((team) => {
    if (
      needle !== '' &&
      !`${team.name} ${team.description}`.toLowerCase().includes(needle)
    ) {
      return false
    }
    if (filter === 'all' || progress === undefined) {
      return true
    }
    const stats = progress[team.id]
    if (!stats || stats.total === 0) {
      return false
    }
    return filter === 'waiting'
      ? stats.decided < stats.total
      : stats.decided === stats.total
  })
}

/** How many teams have every member decided, out of the teams that have members. */
export function decidedTeams(
  teams: Team[],
  progress: Record<string, TeamProgress>,
): { done: number; withMembers: number } {
  let done = 0
  let withMembers = 0
  for (const team of teams) {
    const stats = progress[team.id]
    if (stats && stats.total > 0) {
      withMembers += 1
      if (stats.decided === stats.total) {
        done += 1
      }
    }
  }
  return { done, withMembers }
}
