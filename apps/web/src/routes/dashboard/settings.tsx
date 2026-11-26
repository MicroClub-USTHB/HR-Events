import {
  Link,
  createFileRoute,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { McCard } from '@/shared/components/ui/mc-card'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import {
  EventPhasesSettings,
  EventPhasesSkeleton,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'
import { meOptions } from '@/features/auth'
import {
  DiscordLayoutsSettings,
  DiscordLayoutsSkeleton,
  discordLayoutListOptions,
} from '@/features/discord'
import {
  EmailTemplatesSettings,
  TEMPLATE_KINDS,
  TEMPLATE_READ_PERMISSIONS,
  emailTemplateListOptions,
} from '@/features/email-templates'
import {
  PersonTypesSettings,
  PersonTypesSkeleton,
  personTypeListOptions,
  usePersonTypes,
} from '@/features/person-types'
import {
  WorkflowDefaultsSettings,
  WorkflowDefaultsSkeleton,
  defaultWorkflowListOptions,
} from '@/features/workflows'

// The club-wide lists, one at a time: the section on screen lives in the URL like the template kind.
const SECTIONS = [
  { id: 'phases', label: 'Event phases' },
  { id: 'types', label: 'Person types' },
  { id: 'workflows', label: 'Default workflows' },
  { id: 'emails', label: 'Email templates' },
  { id: 'discord', label: 'Discord layouts' },
] as const
const SECTION_IDS = [
  'phases',
  'types',
  'workflows',
  'emails',
  'discord',
] as const
type SettingsSection = (typeof SECTION_IDS)[number]

const defaultSection: SettingsSection = 'phases'
const defaultSearch = { template: TEMPLATE_KINDS[0], section: defaultSection }

// The email template on screen lives in the URL, so a link can point at it; an unknown one falls back to the first.
const settingsSearchSchema = z.object({
  section: z
    .enum(SECTION_IDS)
    .default(defaultSearch.section)
    .catch(defaultSearch.section),
  template: z
    .enum(TEMPLATE_KINDS)
    .default(defaultSearch.template)
    .catch(defaultSearch.template),
})

export const Route = createFileRoute('/dashboard/settings')({
  validateSearch: settingsSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  // The lists load in parallel. The page waits for the phases only: the others are prefetched,
  // which never throws, so a failure there stays in its own section (error and retry) and the phases still show.
  loader: async ({ context }) => {
    void context.queryClient.prefetchQuery(personTypeListOptions())
    void context.queryClient.prefetchQuery(discordLayoutListOptions())
    void context.queryClient.prefetchQuery(defaultWorkflowListOptions())
    // The dashboard guard has just cached the member: no request for the templates the API would refuse.
    const me = context.queryClient.getQueryData(meOptions().queryKey)
    if (TEMPLATE_READ_PERMISSIONS.some((p) => me?.permissions.includes(p))) {
      void context.queryClient.prefetchQuery(emailTemplateListOptions(null))
    }
    await context.queryClient.ensureQueryData(phaseListOptions())
  },
  pendingComponent: SettingsPending,
  errorComponent: SettingsErrorBoundary,
  component: SettingsPage,
})

function SettingsErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The settings could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

function SettingsHeader() {
  return (
    <PageHeader
      title="Settings"
      description="What every event shares: phases, person types, default workflows, Discord layouts and default emails."
    />
  )
}

function SettingsPending() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader />
      <McCard>
        <EventPhasesSkeleton />
      </McCard>
      <McCard>
        <PersonTypesSkeleton />
      </McCard>
      <McCard>
        <WorkflowDefaultsSkeleton />
      </McCard>
      <McCard>
        <DiscordLayoutsSkeleton />
      </McCard>
    </div>
  )
}

function SettingsPage() {
  // The email templates name person types; the route hands the list over (a feature never imports another).
  const personTypes = usePersonTypes()
  const { template, section } = Route.useSearch()
  const navigate = Route.useNavigate()
  const canReadTemplates = useCan(...TEMPLATE_READ_PERMISSIONS)
  const sections = SECTIONS.filter(
    (item) => item.id !== 'emails' || canReadTemplates,
  )
  const open = sections.some((item) => item.id === section) ? section : 'phases'

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader />
      <div className="grid items-start gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="flex gap-1 overflow-x-auto md:sticky md:top-20 md:flex-col"
        >
          {sections.map((item) => (
            <Link
              key={item.id}
              from={Route.fullPath}
              search={(prev) => ({ ...prev, section: item.id })}
              aria-current={item.id === open ? 'page' : undefined}
              className={cn(
                'paragraph-sm flex min-h-9 shrink-0 items-center rounded-lg border border-transparent px-3 whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                item.id === open &&
                  'border-border bg-card font-medium text-foreground',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          {open === 'phases' && (
            <McCard>
              <EventPhasesSettings />
            </McCard>
          )}
          {open === 'types' && (
            <McCard>
              <PersonTypesSettings />
            </McCard>
          )}
          {open === 'workflows' && (
            <McCard>
              {/* The default workflows name person types; the route hands the list over too. */}
              <WorkflowDefaultsSettings
                personTypes={personTypes.data}
                personTypesFailed={personTypes.isError}
              />
            </McCard>
          )}
          {open === 'discord' && (
            <McCard>
              <DiscordLayoutsSettings />
            </McCard>
          )}
          {/* Renders its own card. */}
          {open === 'emails' && (
            <EmailTemplatesSettings
              personTypes={personTypes.data}
              kind={template}
              onKindChange={(next) =>
                void navigate({
                  search: (prev) => ({ ...prev, template: next }),
                  replace: true,
                  resetScroll: false,
                })
              }
            />
          )}
        </div>
      </div>
    </div>
  )
}
