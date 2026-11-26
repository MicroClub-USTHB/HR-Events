import { Link } from '@tanstack/react-router'
import { Wand2 } from 'lucide-react'
import { useId, useState } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toDiscordError } from '../api/mappers'
import { useProvisionDiscord } from '../api/mutations'
import { useDiscordLayouts } from '../api/queries'

interface DiscordProvisionSectionProps {
  eventId: string
  /** A previous run stopped midway: the action becomes a retry, which skips what already exists. */
  isRetry: boolean
}

const linkClass =
  'rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

// Picks a layout template and creates its categories, channels and roles on the linked server (through MCID).
export function DiscordProvisionSection({
  eventId,
  isRetry,
}: DiscordProvisionSectionProps) {
  const layouts = useDiscordLayouts()
  const provision = useProvisionDiscord(eventId)
  // The picked template; until one is picked, the first of the list.
  const [pickedId, setPickedId] = useState<string>()
  const labelId = useId()

  if (layouts.data === undefined) {
    return layouts.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The layout templates could not be loaded"
          description={toDiscordError(layouts.error).message}
        />
        <McButton
          variant="secondary"
          isLoading={layouts.isFetching}
          onClick={() => void layouts.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : (
      <McSkeleton
        rectangle
        height={88}
        className="w-full"
        aria-busy="true"
        aria-label="Loading the layout templates"
      />
    )
  }

  if (layouts.data.length === 0) {
    return (
      <p className="paragraph-sm text-muted-foreground">
        No layout template yet.{' '}
        <Link to="/dashboard/settings" className={linkClass}>
          Create one in Settings
        </Link>{' '}
        to set up the server’s channels and roles.
      </p>
    )
  }

  const items = layouts.data.map((layout) => ({
    value: layout.id,
    label: layout.name,
  }))
  // A picked template deleted meanwhile falls back to the first one.
  const selectedId = items.some((item) => item.value === pickedId)
    ? pickedId
    : items[0]?.value
  const failure = provision.isError ? toDiscordError(provision.error) : null

  function run() {
    if (!selectedId) {
      return
    }
    provision.mutate(selectedId, {
      onSuccess: () => toast.success('The Discord server is set up.'),
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span
            id={labelId}
            className="paragraph-sm font-medium text-foreground"
          >
            Layout template
          </span>
          <McSelect
            items={items}
            value={selectedId}
            onValueChange={(value) => {
              setPickedId(value ?? undefined)
              provision.reset()
            }}
            disabled={provision.isPending}
          >
            <McSelectTrigger
              aria-labelledby={labelId}
              className="min-h-11 w-full"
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
        </div>
        <McButton
          icon="leading"
          iconDefinition={<Wand2 aria-hidden="true" />}
          isLoading={provision.isPending}
          disabled={provision.isPending || !selectedId}
          onClick={run}
          className="min-h-11"
        >
          {isRetry ? 'Retry the setup' : 'Set up the server'}
        </McButton>
      </div>

      <p className="paragraph-sm text-muted-foreground" aria-live="polite">
        {provision.isPending
          ? 'Creating the categories, channels and roles. This can take a minute; keep this page open.'
          : 'Creates the template’s categories, channels and roles on the server. Items that already exist are skipped.'}
      </p>

      {failure &&
        (failure.unavailable ? (
          <McAlert
            variant="default"
            title="Not available yet"
            description={failure.message}
          />
        ) : (
          <McAlert
            variant="destructive"
            title="The setup did not finish"
            description={`${failure.message} Anything already created is kept; a retry skips it.`}
          />
        ))}
    </div>
  )
}
