import { Check, LayoutGrid, Rows3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import type { EventsView } from '../types'

const OPTIONS: ReadonlyArray<{
  view: EventsView
  label: string
  icon: ReactNode
}> = [
  { view: 'grid', label: 'Grid', icon: <LayoutGrid aria-hidden="true" /> },
  { view: 'table', label: 'Table', icon: <Rows3 aria-hidden="true" /> },
]

interface EventsViewSwitchProps {
  view: EventsView
  onChange: (view: EventsView) => void
}

// Two toggle buttons. The pressed one gets a check mark (and aria-pressed), so colour is not the only signal.
export function EventsViewSwitch({ view, onChange }: EventsViewSwitchProps) {
  return (
    <fieldset className="flex gap-2 self-start sm:self-end">
      <legend className="sr-only">Events view</legend>
      {OPTIONS.map((option) => (
        <McButton
          key={option.view}
          type="button"
          size="sm"
          variant={option.view === view ? 'primary' : 'secondary'}
          icon="leading"
          iconDefinition={
            option.view === view ? <Check aria-hidden="true" /> : option.icon
          }
          aria-pressed={option.view === view}
          onClick={() => onChange(option.view)}
          className="min-h-11"
        >
          {option.label}
        </McButton>
      ))}
    </fieldset>
  )
}
