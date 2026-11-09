import { useId } from 'react'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import type { PeopleOption } from '../types'

// Select values are strings; this one stands for "no filter".
const ALL = 'all'

// One list filter of the People tab (type or team), with "All" first.
interface PeopleOptionFilterProps {
  label: string
  allLabel: string
  options: PeopleOption[] | undefined
  /** The list failed to load: the filter stays off and says why. */
  failed: boolean
  failedHint: string
  value: string | undefined
  onChange: (value: string | undefined) => void
}

export function PeopleOptionFilter({
  label,
  allLabel,
  options,
  failed,
  failedHint,
  value,
  onChange,
}: PeopleOptionFilterProps) {
  const labelId = useId()
  const hintId = useId()
  const items = [
    { value: ALL, label: allLabel },
    ...(options ?? []).map((option) => ({
      value: option.id,
      label: option.name,
    })),
  ]
  // A filter from the URL that is not in the list (not loaded yet, or archived) still needs a label.
  if (value && !items.some((item) => item.value === value)) {
    items.push({
      value,
      label: options
        ? `Unknown ${label.toLowerCase()}`
        : failed
          ? 'Not available'
          : 'Loading…',
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span
        id={labelId}
        className="paragraph-sm font-medium text-muted-foreground"
      >
        {label}
      </span>
      <McSelect
        items={items}
        value={value ?? ALL}
        disabled={options === undefined}
        onValueChange={(next) =>
          onChange(next && next !== ALL ? next : undefined)
        }
      >
        <McSelectTrigger
          aria-labelledby={labelId}
          aria-describedby={failed ? hintId : undefined}
          className="min-h-11 w-full sm:w-48"
        >
          <McSelectValue />
        </McSelectTrigger>
        <McSelectContent>
          {items.map((item) => (
            <McSelectItem key={item.value} value={item.value}>
              {item.label}
            </McSelectItem>
          ))}
        </McSelectContent>
      </McSelect>
      {failed && (
        <p id={hintId} className="paragraph-sm text-muted-foreground">
          {failedHint}
        </p>
      )}
    </div>
  )
}
