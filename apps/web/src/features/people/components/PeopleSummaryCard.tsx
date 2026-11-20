import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { cn } from '@/shared/lib/utils'
import { usePeopleSummary } from '../api/queries'
import type { PeopleOption, SummaryWorkflow } from '../types'

// Person types take the theme's chart colours in order; the accent (coral) is never one of them.
const TYPE_COLOURS = ['bg-chart-1', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5']
const typeColour = (index: number) =>
  TYPE_COLOURS[index] ?? 'bg-muted-foreground'

interface PeopleSummaryCardProps {
  eventId: string
  /** Read by the route from the person-types feature; undefined while loading. */
  personTypes: PeopleOption[] | undefined
  /** The event's workflows and their stages in order, read by the route from the workflows feature. */
  workflows: SummaryWorkflow[] | undefined
  /** Opens the People section. */
  onOpenPeople: () => void
}

/**
 * The headcount of an event: the cadre overview's main figure. One total (framed, the cadre signature), one bar
 * split by person type, and per workflow how many people sit at each stage, the fullest stage in the accent.
 */
export function PeopleSummaryCard({
  eventId,
  personTypes,
  workflows,
  onOpenPeople,
}: PeopleSummaryCardProps) {
  const summary = usePeopleSummary(eventId)

  if (summary.data === undefined) {
    return (
      <McCard className="flex-col gap-4 p-6">
        {summary.isError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="paragraph-sm text-muted-foreground">
              The headcount could not be loaded.
            </p>
            <McButton
              variant="secondary"
              onClick={() => void summary.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <>
            <output className="sr-only">Loading the headcount</output>
            <McSkeleton
              rectangle
              height={72}
              className="w-40"
              aria-hidden="true"
            />
            <McSkeleton
              rectangle
              height={12}
              className="w-full"
              aria-hidden="true"
            />
          </>
        )}
      </McCard>
    )
  }

  const { total, byType, byStage } = summary.data
  const typeName = (id: string) =>
    personTypes?.find((type) => type.id === id)?.name ?? 'Other'
  const types = [...byType].sort((a, b) => b.count - a.count)
  const flows = (workflows ?? [])
    .map((workflow) => {
      const stages = workflow.stages.map((stage) => ({
        ...stage,
        count:
          byStage.find(
            (row) => row.workflowId === workflow.id && row.stageId === stage.id,
          )?.count ?? 0,
      }))
      return {
        ...workflow,
        stages,
        people: stages.reduce((n, s) => n + s.count, 0),
      }
    })
    .filter((workflow) => workflow.people > 0)

  return (
    <McCard className="flex-col gap-6 p-6">
      <h2 className="sr-only">Headcount</h2>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="frame-corners flex flex-col px-4 py-3">
          <span className="font-display text-5xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
            {total}
          </span>
          <span className="paragraph-sm mt-1.5 text-muted-foreground">
            {total === 1 ? 'person on this event' : 'people on this event'}
          </span>
        </div>
        {total > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {types.map((type, index) => (
              <div key={type.typeId} className="flex flex-col">
                <dt className="paragraph-xs flex items-center gap-2 text-muted-foreground">
                  <span
                    className={cn('size-2.5 rounded-xs', typeColour(index))}
                    aria-hidden="true"
                  />
                  {typeName(type.typeId)}
                </dt>
                <dd className="font-display text-xl font-semibold tabular-nums text-foreground">
                  {type.count}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="paragraph-sm text-muted-foreground">
            Nobody is on this event yet. People arrive from the registration
            forms, or HR adds them directly.
          </p>
          <McButton
            variant="secondary"
            onClick={onOpenPeople}
            className="min-h-11"
          >
            Open People
          </McButton>
        </div>
      ) : (
        <>
          <p className="sr-only">
            {types
              .map((type) => `${type.count} ${typeName(type.typeId)}`)
              .join(', ')}
          </p>
          <div
            className="flex h-3 gap-0.5 overflow-hidden rounded-full"
            aria-hidden="true"
          >
            {types.map((type, index) => (
              <span
                key={type.typeId}
                className={typeColour(index)}
                style={{ flexGrow: type.count }}
              />
            ))}
          </div>

          {flows.map((workflow) => {
            const max = Math.max(...workflow.stages.map((stage) => stage.count))
            return (
              <section
                key={workflow.id}
                className="flex flex-col gap-2.5"
                aria-label={`${workflow.name} stages`}
              >
                <h3 className="paragraph-xs font-medium text-muted-foreground">
                  {workflow.name}
                </h3>
                <ol className="flex flex-col gap-2">
                  {workflow.stages.map((stage) => {
                    const fullest = stage.count === max && max > 0
                    return (
                      <li
                        key={stage.id}
                        className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3rem] items-center gap-3"
                      >
                        <span
                          className={cn(
                            'paragraph-sm truncate',
                            fullest
                              ? 'font-medium text-foreground'
                              : 'text-muted-foreground',
                          )}
                        >
                          {stage.name}
                        </span>
                        <span className="h-6 overflow-hidden rounded-md bg-muted">
                          <span
                            className={cn(
                              'block h-full rounded-md',
                              fullest ? 'bg-primary' : 'bg-chart-3/45',
                            )}
                            style={{
                              width: `${max ? (stage.count / max) * 100 : 0}%`,
                            }}
                          />
                        </span>
                        <span className="paragraph-sm text-right tabular-nums text-foreground">
                          {stage.count}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </>
      )}
    </McCard>
  )
}
