import { McButton } from '@/shared/components/ui/mc-button'
import {
  McTooltip,
  McTooltipContent,
  McTooltipTrigger,
} from '@/shared/components/ui/mc-tooltip'
import { formatVariable } from '../api/mappers'
import { VARIABLE_HINTS, allowedVariables } from '../lib/variables'
import type { TemplateKind, TemplateVariable } from '../types'

interface VariablePickerProps {
  kind: TemplateKind
  /** Inserts the variable where the caret was in the subject or the body (the last one focused). */
  onInsert: (variable: TemplateVariable) => void
}

// The only way to write a variable without typing it: one button per allowed name, with what it becomes.
export function VariablePicker({ kind, onInsert }: VariablePickerProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="paragraph-sm mb-2 font-medium text-muted-foreground">
        Insert a variable at the cursor
      </legend>
      <ul className="flex flex-wrap gap-2">
        {allowedVariables(kind).map((variable) => (
          <li key={variable}>
            {/* The hint shows on hover and on keyboard focus; screen readers get it in the name. */}
            <McTooltip>
              <McTooltipTrigger
                render={
                  <McButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    aria-label={`Insert ${formatVariable(variable)}: ${VARIABLE_HINTS[variable]}`}
                    // Keeps the caret in the field: the button would otherwise take focus before the click.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onInsert(variable)}
                    className="min-h-11 font-mono"
                  >
                    {formatVariable(variable)}
                  </McButton>
                }
              />
              <McTooltipContent>{VARIABLE_HINTS[variable]}</McTooltipContent>
            </McTooltip>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}
