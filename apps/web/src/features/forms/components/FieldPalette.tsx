import {
  AlignLeft,
  CalendarDays,
  CircleDot,
  ChevronDown,
  Hash,
  Link2,
  ListChecks,
  Mail,
  Phone,
  ToggleLeft,
  Type,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'
import { PALETTE_GROUPS } from '../lib/palette'
import type { FormFieldType } from '../types'

const ICONS: Record<FormFieldType, LucideIcon> = {
  short_text: Type,
  long_text: AlignLeft,
  email: Mail,
  phone: Phone,
  single_choice: CircleDot,
  multiple_choice: ListChecks,
  dropdown: ChevronDown,
  team: Users,
  number: Hash,
  date: CalendarDays,
  url: Link2,
  yes_no: ToggleLeft,
  file: Type,
}

const LABELS: Record<FormFieldType, string> = {
  short_text: 'Short text',
  long_text: 'Long text',
  email: 'Email',
  phone: 'Phone',
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  dropdown: 'Dropdown',
  team: 'Team',
  number: 'Number',
  date: 'Date',
  url: 'Web link',
  yes_no: 'Yes / no',
  file: 'File upload',
}

interface FieldPaletteProps {
  /** Adds a ready field of this type at the end of the form. */
  onAdd: (type: FormFieldType) => void
  /** True for read-only members and for a form whose schema is locked (opened once). */
  disabled: boolean
  /** Why the palette is disabled, said in words so nothing is greyed out without a reason. */
  disabledReason?: string
  /** The form may have one team field, on a registration form whose workflow is for participants. */
  teamAllowed: boolean
  /** The type being added right now: only its button waits, the others stay usable. */
  adding?: FormFieldType
}

// The builder's field palette (left of the canvas): one click adds a ready field and opens it in the properties
// panel. The "New field" button of the list stays for a field built from scratch.
export function FieldPalette({
  onAdd,
  disabled,
  disabledReason,
  teamAllowed,
  adding,
}: FieldPaletteProps) {
  return (
    <section
      aria-label="Add a field"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
    >
      <h2 className="font-display text-base font-semibold text-foreground">
        Add a field
      </h2>
      {disabled && disabledReason && (
        <p className="paragraph-sm text-muted-foreground">{disabledReason}</p>
      )}
      {PALETTE_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1.5">
          <h3 className="paragraph-xs font-medium text-muted-foreground">
            {group.label}
          </h3>
          <ul className="grid grid-cols-2 gap-1.5 xl:grid-cols-1">
            {group.types.map((type) => {
              const Icon = ICONS[type]
              const unavailable = type === 'team' && !teamAllowed
              return (
                <li key={type}>
                  <McButton
                    variant="secondary"
                    icon="leading"
                    iconDefinition={<Icon aria-hidden="true" />}
                    isLoading={adding === type}
                    disabled={disabled || unavailable || adding === type}
                    onClick={() => onAdd(type)}
                    className="min-h-11 w-full justify-start"
                  >
                    {LABELS[type]}
                  </McButton>
                  {type === 'team' && unavailable && !disabled && (
                    <p className="paragraph-xs px-1 pt-1 text-muted-foreground">
                      Needs a registration form for participants, once per form.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      <p className="paragraph-xs text-muted-foreground">
        File upload comes once MCID can receive files.
      </p>
    </section>
  )
}
