import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialogDescription,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { toast } from '@/shared/components/ui/mc-sonner'
import { isParticipantType, optionName } from '../lib/options'
import type { EventPerson } from '../types'
import type { PersonLists } from './PersonDetail'
import { PersonFormDialog } from './PersonFormDialog'
import { PersonTeamSection } from './PersonTeamSection'

// One event person's details, the edit button and the team (inside the drawer).
interface PersonSummaryProps extends PersonLists {
  person: EventPerson
  editable: boolean
}

export function PersonSummary({
  person,
  editable,
  teams,
  teamsFailed,
  personTypes,
  personTypesFailed,
}: PersonSummaryProps) {
  const [isEditing, setIsEditing] = useState(false)
  const details = [
    { term: 'Email', value: person.email },
    { term: 'Discord ID', value: person.discordId },
    { term: 'Organization', value: person.organization },
    { term: 'Phone', value: person.phone },
    {
      term: 'Type',
      value: optionName(
        person.typeId,
        personTypes,
        personTypesFailed,
        'Unknown type',
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <McDialogHeader>
        <McDialogTitle className="break-words">{person.name}</McDialogTitle>
        <McDialogDescription>
          Their details are shared by every event they join.
        </McDialogDescription>
      </McDialogHeader>

      {person.hasUnresolvedMismatch && (
        <McAlert
          variant="destructive"
          title="Identity mismatch"
          description="Their email or Discord ID also matched another person. The mismatch is listed above the people: correct the details here, then mark it resolved there."
        />
      )}

      {editable && (
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<Pencil aria-hidden="true" />}
          onClick={() => setIsEditing(true)}
          className="min-h-11 self-start"
        >
          Edit details
        </McButton>
      )}

      {/* Plain text, never HTML. */}
      {/* Only what is known: an empty field is left out instead of a placeholder. The form answers are below. */}
      <dl className="grid gap-3 sm:grid-cols-2">
        {details
          .filter((detail) => detail.value)
          .map(({ term, value }) => (
            <div key={term} className="flex flex-col gap-0.5">
              <dt className="paragraph-sm text-muted-foreground">{term}</dt>
              <dd className="paragraph-md break-words text-foreground">
                {value}
              </dd>
            </div>
          ))}
      </dl>

      <PersonTeamSection
        person={person}
        editable={editable}
        isParticipant={isParticipantType(person.typeId, personTypes)}
        teams={teams}
        teamsFailed={teamsFailed}
      />

      <PersonFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        person={person}
        onSaved={() => toast.success('The changes are saved.')}
      />
    </div>
  )
}
