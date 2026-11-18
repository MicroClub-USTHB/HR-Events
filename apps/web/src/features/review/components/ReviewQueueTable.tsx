import { FileText } from 'lucide-react'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import type { ReviewQueueItem } from '../types'

interface ReviewQueueTableProps {
  people: ReviewQueueItem[]
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
  onReviewPerson: (person: ReviewQueueItem) => void
  canReview: boolean
  canReadAnswers?: boolean
  onViewAnswers?: (person: ReviewQueueItem) => void
}

export function ReviewQueueTable({
  people,
  selectedIds,
  onSelectionChange,
  onReviewPerson,
  canReview,
  canReadAnswers = false,
  onViewAnswers,
}: ReviewQueueTableProps) {
  const allSelected =
    people.length > 0 && people.every((p) => selectedIds.includes(p.id))
  const someSelected =
    people.some((p) => selectedIds.includes(p.id)) && !allSelected

  function toggleAll() {
    if (allSelected) {
      onSelectionChange([])
    } else {
      onSelectionChange(people.map((p) => p.id))
    }
  }

  function toggleOne(id: string) {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="paragraph-sm w-full text-left">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            {canReview && (
              <th className="w-12 px-4 py-2">
                <input
                  type="checkbox"
                  aria-label="Select all people on this page"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) {
                      input.indeterminate = someSelected
                    }
                  }}
                  onChange={toggleAll}
                  className="size-4 rounded border-border text-primary focus:ring-ring"
                />
              </th>
            )}
            <th className="paragraph-xs px-4 py-2 font-semibold tracking-wider uppercase">
              Name
            </th>
            <th className="paragraph-xs px-4 py-2 font-semibold tracking-wider uppercase">
              Email
            </th>
            <th className="paragraph-xs px-4 py-2 font-semibold tracking-wider uppercase">
              Application
            </th>
            {canReview && (
              <th className="paragraph-xs px-4 py-2 text-right font-semibold tracking-wider uppercase">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {people.map((person) => {
            const isSelected = selectedIds.includes(person.id)
            return (
              <tr
                key={person.id}
                className={`border-t border-border transition-colors duration-75 hover:bg-primary/5 ${
                  isSelected ? 'bg-primary/5' : ''
                }`}
              >
                {canReview && (
                  <td className="px-4 py-2">
                    <input
                      type="checkbox"
                      aria-label={`Select ${person.name}`}
                      checked={isSelected}
                      onChange={() => toggleOne(person.id)}
                      className="size-4 rounded border-border text-primary focus:ring-ring"
                    />
                  </td>
                )}
                <td className="px-4 py-2">
                  <div className="flex flex-col gap-0.5">
                    <div className="inline-flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">
                        {person.name}
                      </span>
                      {person.hasUnresolvedMismatch && (
                        <McBadge variant="destructive">
                          Identity mismatch
                        </McBadge>
                      )}
                    </div>
                    {person.discordId && (
                      <span className="paragraph-xs text-muted-foreground">
                        Discord: {person.discordId}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <span className="break-all text-muted-foreground">
                    {person.email}
                  </span>
                </td>
                <td className="px-4 py-2">
                  {person.sourceSubmissionId ? (
                    canReadAnswers && onViewAnswers ? (
                      <button
                        type="button"
                        onClick={() => onViewAnswers(person)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <FileText className="size-3.5" />
                        <span className="paragraph-xs font-medium">
                          View answers
                        </span>
                      </button>
                    ) : (
                      <span className="paragraph-xs inline-flex items-center gap-1 text-muted-foreground">
                        <FileText className="size-3.5" />
                        Submitted form
                      </span>
                    )
                  ) : (
                    <span className="paragraph-xs text-muted-foreground">
                      Direct add
                    </span>
                  )}
                </td>
                {canReview && (
                  <td className="px-4 py-2 text-right">
                    <McButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onReviewPerson(person)}
                      className="min-h-11"
                    >
                      Review
                    </McButton>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
