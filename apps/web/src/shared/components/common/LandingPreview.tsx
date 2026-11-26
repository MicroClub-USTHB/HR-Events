import { QrCode } from 'lucide-react'
import { useId } from 'react'
import { McCard } from '@/shared/components/ui/mc-card'

// Made-up figures for an illustrative event: the picture of an overview, not data.
const stages = [
  { name: 'Registered', count: 148 },
  { name: 'In review', count: 62 },
  { name: 'Accepted', count: 74 },
  { name: 'Checked in', count: 51 },
] as const
const largest = Math.max(...stages.map((stage) => stage.count))

/**
 * An example event overview beside the hero: the people of one event, stage by stage, under a solid ink
 * header. Assistive technology reads its one-line caption; the card itself is decorative, never live data.
 */
export function LandingPreview() {
  const captionId = useId()

  return (
    <figure
      aria-labelledby={captionId}
      className="animate-rise [animation-delay:200ms]"
    >
      <figcaption id={captionId} className="sr-only">
        An example event overview for MICRO HACK 3.0: 148 people registered, 74
        accepted and 51 checked in.
      </figcaption>
      <McCard
        aria-hidden="true"
        className="gap-0 overflow-hidden p-0 shadow-xl ring-1 ring-border"
      >
        <div className="flex items-start justify-between gap-3 border-b-4 border-primary bg-landing-ink px-6 py-5 text-white">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="paragraph-xs font-semibold tracking-wide uppercase opacity-80">
              Example event
            </p>
            <p className="font-display truncate text-2xl leading-tight font-extrabold tracking-tight">
              MICRO HACK 3.0
            </p>
          </div>
          <span className="paragraph-xs inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-semibold text-black">
            <span className="size-2 rounded-full bg-success" />
            Registrations open
          </span>
        </div>

        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-5xl leading-none font-extrabold text-foreground tabular-nums">
              148
            </span>
            <span className="paragraph-md font-medium text-foreground">
              people
            </span>
          </div>

          <ul className="flex flex-col gap-3.5">
            {stages.map((stage) => (
              <li key={stage.name} className="flex flex-col gap-1.5">
                <div className="paragraph-sm flex justify-between gap-2">
                  <span className="font-medium text-foreground">
                    {stage.name}
                  </span>
                  <span className="font-bold text-foreground tabular-nums">
                    {stage.count}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(stage.count / largest) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="paragraph-sm flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 font-medium text-foreground">
            <QrCode
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            Acceptance emails carry each person&apos;s check-in code
          </div>
        </div>
      </McCard>
    </figure>
  )
}
