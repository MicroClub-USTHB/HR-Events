import { Search, X } from 'lucide-react'
import { useId } from 'react'
import type { FormEvent } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import type { EventFilters, EventPhase } from '../types'

// Select values are strings; these stand for "no filter".
const ALL_PHASES = 'all'
const STATUS = { active: 'active', all: 'all' } as const

export type EventFiltersChange = Partial<
  Pick<EventFilters, 'search' | 'phaseId' | 'includeArchived'>
>

interface EventsToolbarProps {
  filters: EventFilters
  phases: EventPhase[]
  onChange: (change: EventFiltersChange) => void
}

export function EventsToolbar({
  filters,
  phases,
  onChange,
}: EventsToolbarProps) {
  const phaseLabelId = useId()
  const statusLabelId = useId()

  const phaseItems = [
    { value: ALL_PHASES, label: 'All phases' },
    ...phases.map((phase) => ({ value: phase.id, label: phase.name })),
  ]
  const statusItems = [
    { value: STATUS.active, label: 'Active events' },
    { value: STATUS.all, label: 'All events' },
  ]

  // Searches on submit (Enter or the button), not on every keystroke.
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')
    onChange({ search: typeof value === 'string' ? value : undefined })
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end">
      <search className="flex-1">
        <form onSubmit={submitSearch} className="flex items-end gap-2">
          <McInput
            // A new search in the URL (e.g. "Clear filters") resets the field.
            key={filters.search ?? ''}
            name="search"
            type="search"
            label="Search"
            placeholder="Name or location"
            defaultValue={filters.search}
            maxLength={120}
            addonStart={<Search aria-hidden="true" />}
            addonEnd={
              filters.search ? (
                <McButton
                  type="button"
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<X aria-hidden="true" />}
                  aria-label="Clear the search"
                  onClick={() => onChange({ search: undefined })}
                />
              ) : undefined
            }
          />
          <McButton type="submit" variant="secondary" className="min-h-11">
            Search
          </McButton>
        </form>
      </search>

      <div className="flex gap-3">
        <div className="flex flex-col gap-1.5">
          <span
            id={phaseLabelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Phase
          </span>
          <McSelect
            items={phaseItems}
            value={filters.phaseId ?? ALL_PHASES}
            onValueChange={(value) =>
              onChange({
                phaseId: value && value !== ALL_PHASES ? value : undefined,
              })
            }
          >
            <McSelectTrigger
              aria-labelledby={phaseLabelId}
              className="min-h-11 min-w-40"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {phaseItems.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <span
            id={statusLabelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Status
          </span>
          <McSelect
            items={statusItems}
            value={filters.includeArchived ? STATUS.all : STATUS.active}
            onValueChange={(value) =>
              onChange({ includeArchived: value === STATUS.all })
            }
          >
            <McSelectTrigger
              aria-labelledby={statusLabelId}
              className="min-h-11 min-w-40"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {statusItems.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </div>
      </div>
    </div>
  )
}
