import { LogIn } from 'lucide-react'
import { TerminalPanel } from '@/shared/components/common/TerminalPanel'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { buttonVariants } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { env } from '@/shared/lib/env'
import { cn } from '@/shared/lib/utils'

// A link, not an API call: the browser itself travels to the API, MCID and Discord, and comes back with the session cookie.
const loginUrl = new URL('/v1/public/auth/login', env.VITE_API_URL).toString()

interface LoginPageProps {
  signedOut?: boolean
}

export function LoginPage({ signedOut = false }: LoginPageProps) {
  return (
    <McCard className="animate-rise gap-6 p-6 md:flex-row md:items-stretch">
      <div className="order-last md:order-none md:w-5/12">
        <TerminalPanel
          title="hr_event — auth"
          lines={[
            { label: 'system', value: 'hr_event' },
            { label: 'auth', value: 'mcid_sso' },
            signedOut
              ? { label: 'session', value: 'closed', tone: 'success' }
              : { label: 'session', value: 'none', tone: 'warning' },
          ]}
          prompt="awaiting_login"
        />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4">
        <div className="flex flex-col gap-1">
          <p className="font-mono paragraph-xs uppercase tracking-widest text-primary">
            {'// staff access'}
          </p>
          <h1 className="header-xs sm:header-sm text-card-foreground">
            Sign in to HR Event
          </h1>
          <p className="paragraph-sm sm:paragraph-md text-muted-foreground">
            For Micro Club staff with an event role. Participants register
            through the public event form and never sign in.
          </p>
        </div>
        {signedOut && (
          <McAlert variant="success" title="You have signed out." />
        )}
        {/* mc-button's styles on a real <a>: it navigates, so it must be announced as a link, not a button. */}
        <a
          href={loginUrl}
          className={cn(buttonVariants({ icon: 'leading' }), 'min-h-11 w-full')}
        >
          <LogIn className="size-4" aria-hidden="true" />
          Login with Micro Club
        </a>
        <p className="font-mono paragraph-xs text-muted-foreground">
          Secured by MCID · Discord sign-in
        </p>
      </div>
    </McCard>
  )
}
