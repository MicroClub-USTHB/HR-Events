import { Link } from '@tanstack/react-router'
import { BrandLockup } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'
import { buttonVariants } from '@/shared/components/ui/mc-button'

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-landing/85 px-4 shadow-xs backdrop-blur-lg">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-7xl items-center justify-between py-3"
      >
        <Link
          to="/"
          aria-label="MC-HR, home"
          className="rounded-lg text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLockup compact className="[&_svg]:text-primary" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/login"
            className={buttonVariants({ variant: 'primary', size: 'md' })}
          >
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  )
}
