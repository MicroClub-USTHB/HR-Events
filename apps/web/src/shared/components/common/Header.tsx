import { Link } from '@tanstack/react-router'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 px-4 backdrop-blur-lg">
      <nav className="mx-auto flex max-w-6xl items-center justify-between py-3">
        <Link to="/" className="header-xs text-foreground no-underline">
          HR Event Platform
        </Link>
        <ThemeToggle />
      </nav>
    </header>
  )
}
