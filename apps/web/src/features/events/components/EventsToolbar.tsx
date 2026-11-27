import { Search, X } from 'lucide-react'
import { useId } from 'react'
import type { FormEvent } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import type { EventFilters } from '../types'

// Select values are strings; these stand for the status filter.
const STATUS = { active: 'active', all: 'all' } as const

export type EventFiltersChange = Partial<
  Pick<EventFilters, 'search' | 'includeArchived'>
>

interface EventsToolbarProps {
  filters: EventFilters
  onChange: (change: EventFiltersChange) => void
}

export function EventsToolbar({ filters, onChange }: EventsToolbarProps) {
  const statusLabelId = useId()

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
    // One line only on wide screens: from md the sidebar leaves too little room for search and the filter.
    <McCard className="gap-3 p-3 lg:flex-row lg:items-end">
      <search className="min-w-0 flex-1">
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
            // Without min-w-0 the field keeps the input's natural width and overflows a phone.
            className="min-w-0 flex-1"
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
                  className="min-h-11 min-w-11"
                />
              ) : undefined
            }
          />
          <McButton type="submit" variant="secondary" className="min-h-11">
            Search
          </McButton>
        </form>
      </search>

      {/* Stacked on phones; side by side from sm up. */}
      <div className="flex flex-col gap-3 sm:flex-row">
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
              className="min-h-11 w-full sm:w-48"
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
    </McCard>
  )
}
