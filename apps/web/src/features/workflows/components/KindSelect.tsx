import { useId } from 'react'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { STAGE_KIND_TEXT } from '../lib/stage-kinds'
import { STAGE_KINDS } from '../types'
import type { StageKind } from '../types'

interface KindSelectProps {
  value: StageKind
  onChange: (kind: StageKind) => void
  /** Kinds that would break an invariant here (a second intake stage): listed, but not selectable. */
  isUnavailable?: (kind: StageKind) => boolean
  disabled?: boolean
  error?: string
}

const items = STAGE_KINDS.map((kind) => ({
  value: kind,
  label: STAGE_KIND_TEXT[kind].label,
}))

function isStageKind(value: unknown): value is StageKind {
  return STAGE_KINDS.some((kind) => kind === value)
}

// The stage kind, with what the chosen kind means right under it (the code relies on the kind, not the name).
export function KindSelect({
  value,
  onChange,
  isUnavailable,
  disabled = false,
  error,
}: KindSelectProps) {
  const labelId = useId()
  const descriptionId = useId()
  const errorId = useId()

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={labelId} className="paragraph-sm font-medium text-foreground">
        Kind
      </span>
      <McSelect
        items={items}
        value={value}
        onValueChange={(next) => {
          if (isStageKind(next)) {
            onChange(next)
          }
        }}
        disabled={disabled}
      >
        <McSelectTrigger
          aria-labelledby={labelId}
          aria-describedby={
            error ? `${descriptionId} ${errorId}` : descriptionId
          }
          aria-invalid={error ? true : undefined}
          className="min-h-11 w-full"
        >
          <McSelectValue />
        </McSelectTrigger>
        <McSelectContent>
          {items.map((item) => (
            <McSelectItem
              key={item.value}
              value={item.value}
              disabled={isUnavailable?.(item.value) ?? false}
            >
              {item.label}
            </McSelectItem>
          ))}
        </McSelectContent>
      </McSelect>
      <p id={descriptionId} className="paragraph-xs text-muted-foreground">
        {STAGE_KIND_TEXT[value].description}
      </p>
      {error && (
        <p id={errorId} className="paragraph-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
