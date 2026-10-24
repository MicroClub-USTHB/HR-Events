import { Link } from '@tanstack/react-router'
import { ThemeToggle } from './ThemeToggle'
import { buttonVariants } from '@/shared/components/ui/mc-button'

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 px-4 backdrop-blur-lg">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-7xl items-center justify-between py-3"
      >
        <Link to="/" className="header-xs text-foreground no-underline">
          HR Event
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/dashboard"
            className={buttonVariants({ variant: 'primary', size: 'md' })}
          >
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  )
}
