import type { SubmissionPullResult } from '../types'

const plural = (count: number, singular: string) =>
  `${count} ${singular}${count === 1 ? '' : 's'}`

/** One sentence for the result of a pull or a CSV import, counting every outcome the API reports. */
export function formatPullResult(
  verb: 'Pulled' | 'Imported',
  result: SubmissionPullResult,
): string {
  const parts = [`${verb} ${plural(result.newSubmissions, 'new submission')}.`]
  if (result.skipped > 0) {
    parts.push(`${plural(result.skipped, 'row')} already stored.`)
  }
  if (result.unlinked > 0) {
    parts.push(
      `${plural(result.unlinked, 'submission')} stored but not linked to a person.`,
    )
  }
  return parts.join(' ')
}
