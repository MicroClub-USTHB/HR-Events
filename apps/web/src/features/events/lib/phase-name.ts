import type { EventPhase } from '../types'

// An event stores only its phase id; the table and the grid show the name read from the phase list.
export function phaseNameOf(
  phaseId: string | null,
  phases: EventPhase[] | undefined,
  phasesFailed: boolean,
): string {
  if (phaseId === null) {
    return 'No phase'
  }
  if (phases === undefined) {
    return phasesFailed ? 'Not available' : 'Loading…'
  }
  return phases.find((phase) => phase.id === phaseId)?.name ?? 'Unknown phase'
}
