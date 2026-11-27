import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { useWorkflows } from '../api/queries'

interface WorkflowsSetupCardProps {
  eventId: string
  /** HR accepts the workflows as they are. */
  onConfirm: () => void
  /** HR wants to change them: the route opens the Workflows tab. */
  onEdit: () => void
}

// Shown once, right after an event is created: the workflows the event started with (copied from the club
// defaults), and the question whether they need a change. Nothing is saved by answering; it only goes away.
export function WorkflowsSetupCard({
  eventId,
  onConfirm,
  onEdit,
}: WorkflowsSetupCardProps) {
  const workflows = useWorkflows(eventId)

  return (
    <McCard className="flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-base font-semibold text-foreground">
          Your event starts with these workflows
        </h2>
        <p className="paragraph-sm text-muted-foreground">
          They are copied from the club defaults. People move through these
          stages after they register. Does this need any change?
        </p>
      </div>

      {workflows.data === undefined ? (
        <output className="paragraph-sm text-muted-foreground">
          {workflows.isError
            ? 'The workflows could not be loaded. Open the Workflows tab to check them.'
            : 'Loading the workflows…'}
        </output>
      ) : workflows.data.length === 0 ? (
        <p className="paragraph-sm text-muted-foreground">
          No workflow was copied yet. Open the Workflows tab to start from a
          default.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {workflows.data.map((workflow) => (
            <li key={workflow.id} className="flex flex-col gap-1.5">
              <span className="paragraph-sm font-medium text-foreground">
                {workflow.name}
              </span>
              <ol
                aria-label={`Stages of ${workflow.name}`}
                className="flex flex-wrap gap-1.5"
              >
                {workflow.stages.map((stage) => (
                  <li key={stage.id}>
                    <McBadge variant="tag">{stage.name}</McBadge>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <McButton onClick={onConfirm} className="min-h-11">
          Looks good
        </McButton>
        <McButton variant="secondary" onClick={onEdit} className="min-h-11">
          Change the workflows
        </McButton>
      </div>
    </McCard>
  )
}
