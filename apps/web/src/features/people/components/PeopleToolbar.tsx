import { Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { OptionFilter } from '@/shared/components/common/OptionFilter'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import type { PeopleFilters, PeopleOption } from '../types'

// Same limit as the API (PersonSearchMaxLength).
const SEARCH_MAX = 120

export type PeopleFiltersChange = Partial<
  Pick<PeopleFilters, 'search' | 'teamId' | 'personTypeId'>
>

interface PeopleToolbarProps {
  filters: PeopleFilters
  /** Undefined while the list is loading or failed to load. */
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
  personTypes: PeopleOption[] | undefined
  personTypesFailed: boolean
  onChange: (change: PeopleFiltersChange) => void
}

export function PeopleToolbar({
  filters,
  teams,
  teamsFailed,
  personTypes,
  personTypesFailed,
  onChange,
}: PeopleToolbarProps) {
  // The field is controlled, so it keeps focus after a search. A search changed from outside
  // (e.g. "Clear filters") replaces the text, adjusted during render rather than in an effect.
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
    // The clear button disappears with the text, so focus goes back to the field.
    inputRef.current?.focus()
  }

  return (
    // One line only on wide screens: next to the sidebar, the search and both filters need the room.
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <search className="min-w-0 flex-1">
        <form onSubmit={submitSearch} className="flex items-end gap-2">
          <McInput
            ref={inputRef}
            name="search"
            type="search"
            label="Search"
            placeholder="Name or email"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={SEARCH_MAX}
            addonStart={<Search aria-hidden="true" />}
            // Without min-w-0 the field keeps the input's natural width and overflows a phone.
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

      {/* Stacked on phones; side by side from sm up. */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <OptionFilter
          label="Type"
          allLabel="All types"
          options={personTypes}
          failed={personTypesFailed}
          failedHint="The types could not be loaded."
          value={filters.personTypeId}
          onChange={(personTypeId) => onChange({ personTypeId })}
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
      </div>
    </div>
  )
}
