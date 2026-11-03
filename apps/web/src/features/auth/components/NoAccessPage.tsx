import { LogOut, ShieldAlert } from 'lucide-react'
import { TerminalPanel } from '@/shared/components/common/TerminalPanel'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { useSignOut } from '../api/mutations'

export function NoAccessPage() {
  const signOut = useSignOut()

  return (
    <McCard className="animate-rise gap-6 p-6 md:flex-row md:items-stretch">
      <div className="order-last md:order-none md:w-5/12">
        <TerminalPanel
          title="hr_event — access"
          lines={[
            { label: 'account', value: 'verified', tone: 'success' },
            { label: 'dashboard role', value: 'none', tone: 'destructive' },
            { label: 'access', value: 'denied', tone: 'destructive' },
          ]}
          prompt="ask_for_access"
        />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4">
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1.5 font-mono paragraph-xs uppercase tracking-widest text-destructive">
            <ShieldAlert className="size-3.5" aria-hidden="true" />
            {'// access denied'}
          </p>
          <h1 className="header-xs sm:header-sm text-card-foreground">
            No access to the dashboard
          </h1>
          <p className="paragraph-sm sm:paragraph-md text-muted-foreground">
            Your Micro Club account doesn't have a role that gives access to HR
            Event. Ask an HR member or a club executive to add one, then sign in
            again.
          </p>
        </div>
        {signOut.isError && (
          <McAlert
            variant="destructive"
            title="Sign out failed"
            description="Check your connection, then retry."
          />
        )}
        <McButton
          variant="secondary"
          icon="leading"
          iconDefinition={<LogOut aria-hidden="true" />}
          isLoading={signOut.isPending}
          onClick={() => signOut.mutate()}
          className="min-h-11 self-start"
        >
          Sign out
        </McButton>
      </div>
    </McCard>
  )
}
