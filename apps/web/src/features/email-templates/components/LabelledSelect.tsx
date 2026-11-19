import { useId } from 'react'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { cn } from '@/shared/lib/utils'

export interface SelectItem<T extends string> {
  value: T
  label: string
}

interface LabelledSelectProps<T extends string> {
  label: string
  items: readonly SelectItem<T>[]
  /** null shows the placeholder. */
  value: T | null
  placeholder?: string
  onChange: (value: T) => void
  disabled?: boolean
  /** A line under the picker, read with it by screen readers. */
  hint?: string
  className?: string
}

// One labelled picker of the sending screen: the visible label names the trigger, the hint describes it.
export function LabelledSelect<T extends string>({
  label,
  items,
  value,
  placeholder,
  onChange,
  disabled = false,
  hint,
  className,
}: LabelledSelectProps<T>) {
  const labelId = useId()
  const hintId = useId()
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span
        id={labelId}
        className="paragraph-sm font-medium text-muted-foreground"
      >
        {label}
      </span>
      <McSelect
        items={items}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          const item = items.find((candidate) => candidate.value === next)
          if (item) {
            onChange(item.value)
          }
        }}
      >
        <McSelectTrigger
          aria-labelledby={labelId}
          aria-describedby={hint ? hintId : undefined}
          className="min-h-11 w-full"
        >
          <McSelectValue placeholder={placeholder} />
        </McSelectTrigger>
        <McSelectContent>
          {items.map((item) => (
            <McSelectItem key={item.value} value={item.value}>
              {item.label}
            </McSelectItem>
          ))}
        </McSelectContent>
      </McSelect>
      {hint && (
        <p id={hintId} className="paragraph-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
