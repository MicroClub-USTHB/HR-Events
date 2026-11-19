import { Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { OptionFilter } from '@/shared/components/common/OptionFilter'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import type { SubmissionFilters, SubmissionOption } from '../types'

// Same limit as the API (SubmissionStaffListRequestSchema.search).
const SEARCH_MAX = 100

// Select values are strings; this one stands for "no filter".
const ANY_LINK = 'any'

const LINKED_ITEMS = [
  { value: ANY_LINK, label: 'Linked or not' },
  { value: 'linked', label: 'Linked only' },
  { value: 'unlinked', label: 'Unlinked only' },
]

export type ResponsesFiltersChange = Partial<SubmissionFilters>

interface ResponsesToolbarProps {
  filters: SubmissionFilters
  /** Undefined while the list is loading or failed to load. */
  teams: SubmissionOption[] | undefined
  teamsFailed: boolean
  stages: SubmissionOption[] | undefined
  stagesFailed: boolean
  onChange: (change: ResponsesFiltersChange) => void
}

// The filters of a form's responses: search, current only, linked state, stage, team and a date range.
export function ResponsesToolbar({
  filters,
  teams,
  teamsFailed,
  stages,
  stagesFailed,
  onChange,
}: ResponsesToolbarProps) {
  // The field is controlled, so it keeps focus after a search. A search changed from outside
  // ("Clear filters") replaces the text, adjusted during render rather than in an effect.
  const [text, setText] = useState(filters.search ?? '')
  const [syncedSearch, setSyncedSearch] = useState(filters.search)
  if (filters.search !== syncedSearch) {
    setSyncedSearch(filters.search)
    setText(filters.search ?? '')
  }
  const inputRef = useRef<HTMLInputElement>(null)

  // Searches on submit (Enter or the button), not on every keystroke. A blank search is no search.
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange({ search: text.trim() || undefined })
  }

  function clearSearch() {
    setText('')
    if (filters.search) {
      onChange({ search: undefined })
    }
    inputRef.current?.focus()
  }

  // A range that ends before it starts is refused by the API: picking a day that empties the other bound
  // keeps the range valid.
  function changeDateFrom(day: string | undefined) {
    onChange({
      dateFrom: day,
      dateTo:
        day && filters.dateTo && filters.dateTo < day
          ? undefined
          : filters.dateTo,
    })
  }

  function changeDateTo(day: string | undefined) {
    onChange({
      dateTo: day,
      dateFrom:
        day && filters.dateFrom && filters.dateFrom > day
          ? undefined
          : filters.dateFrom,
    })
  }

  const linkedValue =
    filters.linked === undefined
      ? ANY_LINK
      : filters.linked
        ? 'linked'
        : 'unlinked'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <search className="min-w-0 flex-1">
          <form onSubmit={submitSearch} className="flex items-end gap-2">
            <McInput
              ref={inputRef}
              name="search"
              type="search"
              label="Search"
              placeholder="Name, email, Discord ID or an answer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={SEARCH_MAX}
              addonStart={<Search aria-hidden="true" />}
              className="min-w-0 flex-1"
              addonEnd={
                text ? (
                  <McButton
                    type="button"
                    variant="tertiary"
                    size="sm"
                    icon="only"
                    iconDefinition={<X aria-hidden="true" />}
                    aria-label="Clear the search"
                    onClick={clearSearch}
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

        <McButton
          type="button"
          variant={filters.current === true ? 'primary' : 'secondary'}
          aria-pressed={filters.current === true}
          onClick={() =>
            onChange({ current: filters.current === true ? undefined : true })
          }
          className="min-h-11"
        >
          Current only
        </McButton>
      </div>

      {/* Stacked on phones; side by side from sm up. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <LinkedFilter
          value={linkedValue}
          onChange={(next) =>
            onChange({
              linked: next === ANY_LINK ? undefined : next === 'linked',
            })
          }
        />
        <OptionFilter
          label="Stage"
          allLabel="All stages"
          options={stages}
          failed={stagesFailed}
          failedHint="The stages could not be loaded."
          value={filters.stageId}
          onChange={(stageId) => onChange({ stageId })}
        />
        <OptionFilter
          label="Team"
          allLabel="All teams"
          options={teams}
          failed={teamsFailed}
          failedHint="The teams could not be loaded."
          value={filters.teamId}
          onChange={(teamId) => onChange({ teamId })}
        />
        <div className="flex flex-col gap-1.5">
          <span className="paragraph-sm font-medium text-muted-foreground">
            Received between
          </span>
          <div className="flex items-end gap-2">
            <McInput
              type="date"
              label="From"
              aria-label="Received from"
              value={filters.dateFrom ?? ''}
              max={filters.dateTo}
              onChange={(e) => changeDateFrom(e.target.value || undefined)}
              className="min-w-0"
            />
            <McInput
              type="date"
              label="To"
              aria-label="Received to"
              value={filters.dateTo ?? ''}
              min={filters.dateFrom}
              onChange={(e) => changeDateTo(e.target.value || undefined)}
              className="min-w-0"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function LinkedFilter({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="paragraph-sm font-medium text-muted-foreground">
        Person link
      </span>
      <McSelect
        items={LINKED_ITEMS}
        value={value}
        onValueChange={(next) => {
          if (typeof next === 'string') {
            onChange(next)
          }
        }}
      >
        <McSelectTrigger
          aria-label="Person link"
          className="min-h-11 w-full sm:w-40"
        >
          <McSelectValue />
        </McSelectTrigger>
        <McSelectContent>
          {LINKED_ITEMS.map((item) => (
            <McSelectItem key={item.value} value={item.value}>
              {item.label}
            </McSelectItem>
          ))}
        </McSelectContent>
      </McSelect>
    </div>
  )
}
