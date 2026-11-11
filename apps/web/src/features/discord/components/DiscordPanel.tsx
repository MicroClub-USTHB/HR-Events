import { CalendarPlus, Copy, Link2, MessagesSquare, Unlink } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge, McBadgeDot } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { toDiscordError } from '../api/mappers'
import {
  useCreateDiscordScheduledEvent,
  useUnlinkDiscord,
} from '../api/mutations'
import { useEventDiscord } from '../api/queries'
import type { DiscordStatus, EventDiscord } from '../types'
import { DiscordLinkDialog } from './DiscordLinkDialog'
import { DiscordProvisionSection } from './DiscordProvisionSection'
import { DiscordResources } from './DiscordResources'

interface DiscordPanelProps {
  eventId: string
}

// The Discord tab of an event (scope S4). An event with no Discord works the same everywhere else.
export function DiscordPanel({ eventId }: DiscordPanelProps) {
  const discord = useEventDiscord(eventId)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create')
  const [isLinkOpen, setIsLinkOpen] = useState(false)
  const [isUnlinkOpen, setIsUnlinkOpen] = useState(false)
  const unlink = useUnlinkDiscord(eventId)
  const headingId = useId()
  // Linking and unlinking each remove the button that had focus, so focus goes to the heading.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const changed = useRef(false)

  return (
    <section className="flex flex-col gap-4" aria-labelledby={headingId}>
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="header-xs text-foreground outline-none"
      >
        Discord
      </h2>

      {discord.isPending ? (
        <McSkeleton
          rectangle
          height={200}
          className="w-full"
          aria-busy="true"
          aria-label="Loading the event’s Discord"
        />
      ) : discord.isError ? (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The Discord state could not be loaded"
            description={toDiscordError(discord.error).message}
          />
          <McButton
            variant="secondary"
            isLoading={discord.isFetching}
            onClick={() => void discord.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      ) : discord.data === null ? (
        <EmptyState
          icon={<MessagesSquare />}
          title="No Discord for this event"
          description="An event works the same without a Discord server. Link one to set up its channels and roles from a template."
          action={
            editable ? (
              <McButton
                icon="leading"
                iconDefinition={<Link2 aria-hidden="true" />}
                onClick={() => {
                  changed.current = false
                  setIsLinkOpen(true)
                }}
                className="min-h-11"
              >
                Link a server
              </McButton>
            ) : undefined
          }
        />
      ) : (
        <LinkedDiscord
          discord={discord.data}
          editable={editable}
          onUnlink={() => {
            changed.current = false
            unlink.reset()
            setIsUnlinkOpen(true)
          }}
        />
      )}

      <DiscordLinkDialog
        open={isLinkOpen}
        onOpenChange={setIsLinkOpen}
        eventId={eventId}
        onLinked={() => {
          changed.current = true
          toast.success('The Discord server is linked.')
        }}
      />
      <ConfirmDialog
        open={isUnlinkOpen}
        onOpenChange={setIsUnlinkOpen}
        title="Unlink the Discord server?"
        description="The server, its channels and roles stay on Discord. This event stops pointing to it and forgets what was set up; linking it again starts from nothing."
        confirmLabel="Unlink"
        onConfirm={() =>
          unlink.mutate(undefined, {
            onSuccess: () => {
              changed.current = true
              setIsUnlinkOpen(false)
              toast.success('The Discord server is unlinked.')
            },
          })
        }
        finalFocus={() => (changed.current ? headingRef.current : true)}
        isPending={unlink.isPending}
        error={
          unlink.isError ? toDiscordError(unlink.error).message : undefined
        }
      />
    </section>
  )
}

const STATUS_LABEL: Record<DiscordStatus, string> = {
  linked: 'Linked',
  partial: 'Setup unfinished',
  provisioned: 'Set up',
}

function DiscordStatusBadge({ status }: { status: DiscordStatus }) {
  return (
    <McBadge
      variant={status === 'partial' ? 'destructive' : 'outline'}
      icon={
        status === 'provisioned' ? (
          <McBadgeDot className="text-primary" />
        ) : undefined
      }
    >
      {STATUS_LABEL[status]}
    </McBadge>
  )
}

interface LinkedDiscordProps {
  discord: EventDiscord
  editable: boolean
  onUnlink: () => void
}

function LinkedDiscord({ discord, editable, onUnlink }: LinkedDiscordProps) {
  return (
    <div className="flex flex-col gap-4">
      <McCard>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <dl className="grid min-w-0 gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
              <dt className="paragraph-sm text-muted-foreground">Status</dt>
              <dd>
                <DiscordStatusBadge status={discord.status} />
              </dd>
              <dt className="paragraph-sm text-muted-foreground">Server ID</dt>
              <dd className="paragraph-sm font-mono break-all text-foreground">
                {discord.guildId}
              </dd>
              <dt className="paragraph-sm text-muted-foreground">
                Invite link
              </dt>
              <dd className="min-w-0">
                <InviteLink url={discord.inviteUrl} />
              </dd>
            </dl>
            {editable && (
              <McButton
                variant="secondary"
                icon="leading"
                iconDefinition={<Unlink aria-hidden="true" />}
                onClick={onUnlink}
                className="min-h-11"
              >
                Unlink
              </McButton>
            )}
          </div>
        </div>
      </McCard>

      <McCard>
        <div className="flex flex-col gap-4">
          <h3 className="paragraph-md font-semibold text-foreground">
            Channels and roles
          </h3>
          {discord.status === 'partial' && (
            <McAlert
              variant="destructive"
              title="The setup stopped midway"
              description="What is listed below was created and is kept. Retry to create the rest; existing items are skipped."
            />
          )}
          {discord.status !== 'linked' && (
            <DiscordResources
              categories={discord.categories}
              roles={discord.roles}
            />
          )}
          {discord.status === 'provisioned' && discord.provisionedAt && (
            <p className="paragraph-sm text-muted-foreground">
              Set up on{' '}
              <time dateTime={discord.provisionedAt.toISOString()}>
                {discord.provisionedAt.toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </time>
              .
            </p>
          )}
          {discord.status !== 'provisioned' &&
            (editable ? (
              <DiscordProvisionSection
                eventId={discord.eventId}
                isRetry={discord.status === 'partial'}
              />
            ) : (
              <p className="paragraph-sm text-muted-foreground">
                The server’s channels and roles are not set up yet.
              </p>
            ))}
        </div>
      </McCard>

      <McCard>
        <ScheduledEvent discord={discord} editable={editable} />
      </McCard>
    </div>
  )
}

// Only links the API recorded as Discord invites are made clickable, and only over https.
function InviteLink({ url }: { url: string | null }) {
  const [copyFailed, setCopyFailed] = useState(false)
  if (url === null) {
    return <p className="paragraph-sm text-muted-foreground">None yet.</p>
  }
  const link = url
  const safe = link.startsWith('https://')

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopyFailed(false)
      toast.success('The invite link is copied.')
    } catch {
      setCopyFailed(true)
    }
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {safe ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="paragraph-sm inline-flex min-h-11 items-center rounded-sm font-medium break-all text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {url}
        </a>
      ) : (
        <span className="paragraph-sm break-all text-foreground">{url}</span>
      )}
      <McButton
        variant="tertiary"
        size="sm"
        icon="only"
        iconDefinition={<Copy aria-hidden="true" />}
        aria-label="Copy the invite link"
        onClick={() => void copy()}
        className="min-h-11 min-w-11"
      />
      {copyFailed && (
        <p role="alert" className="paragraph-sm w-full text-destructive">
          The link could not be copied. Select it and copy it.
        </p>
      )}
    </div>
  )
}

function ScheduledEvent({
  discord,
  editable,
}: {
  discord: EventDiscord
  editable: boolean
}) {
  const create = useCreateDiscordScheduledEvent(discord.eventId)
  const failure = create.isError ? toDiscordError(create.error) : null

  return (
    <div className="flex flex-col gap-3">
      <h3 className="paragraph-md font-semibold text-foreground">
        Scheduled event
      </h3>
      {discord.scheduledEventId ? (
        <p className="paragraph-sm text-foreground">
          The event is on the server’s Discord calendar.
        </p>
      ) : (
        <>
          <p className="paragraph-sm text-muted-foreground">
            Adds the event to the server’s Discord calendar, with its name,
            dates, location and description.
          </p>
          {editable && (
            <McButton
              variant="secondary"
              icon="leading"
              iconDefinition={<CalendarPlus aria-hidden="true" />}
              isLoading={create.isPending}
              disabled={create.isPending}
              onClick={() =>
                create.mutate(undefined, {
                  onSuccess: () =>
                    toast.success('The Discord scheduled event is created.'),
                })
              }
              className="min-h-11 self-start"
            >
              Create the scheduled event
            </McButton>
          )}
          {failure && (
            <McAlert
              variant={failure.unavailable ? 'default' : 'destructive'}
              title={
                failure.unavailable
                  ? 'Not available yet'
                  : 'The scheduled event was not created'
              }
              description={failure.message}
            />
          )}
        </>
      )}
    </div>
  )
}
