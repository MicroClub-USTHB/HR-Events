import { ArrowUpRight, Globe, Mail } from 'lucide-react'
import type { ReactNode } from 'react'
import { BrandLockup } from './BrandMark'

interface FooterLink {
  label: string
  href: string
  /** Shown beside the label; external links get an arrow instead. */
  icon?: ReactNode
  external: boolean
}

// Micro Club's public contacts (owner-approved, Nov 2026; the email is the one on the club's GitHub profile).
const club: FooterLink[] = [
  {
    label: 'microclub.info',
    href: 'https://www.microclub.info/',
    icon: <Globe />,
    external: true,
  },
  {
    label: 'microclub.contact@usthb.edu.dz',
    href: 'mailto:microclub.contact@usthb.edu.dz',
    icon: <Mail />,
    external: false,
  },
]

const socials: FooterLink[] = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/microclub_usthb/',
    external: true,
  },
  {
    label: 'GitHub',
    href: 'https://github.com/MicroClub-USTHB',
    external: true,
  },
]

// Read once when the module loads: rendering stays pure, and the server and the browser print the same year.
const YEAR = new Date().getFullYear()

const columns = [
  { title: 'Micro Club', links: club },
  { title: 'Follow', links: socials },
]

// The landing page's footer: the product, then Micro Club's website, email and socials.
export function Footer() {
  return (
    <footer className="border-t border-border bg-card px-4 pt-12 pb-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex flex-col gap-10 sm:flex-row sm:justify-between">
          <div className="flex max-w-xs flex-col gap-3">
            <BrandLockup className="text-foreground [&_svg]:text-primary" />
            <p className="paragraph-sm text-muted-foreground">
              The platform Micro Club HR uses to run its events, from
              registration to check-in.
            </p>
          </div>
          <nav
            aria-label="Micro Club"
            className="grid grid-cols-2 gap-10 sm:gap-16"
          >
            {columns.map((column) => (
              <div key={column.title} className="flex flex-col gap-3">
                <h2 className="paragraph-sm font-semibold text-foreground">
                  {column.title}
                </h2>
                <ul className="flex flex-col gap-1">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        {...(link.external && {
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        })}
                        className="paragraph-sm group inline-flex min-h-11 items-center gap-2 rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 [&_svg]:size-4 [&_svg]:shrink-0"
                      >
                        {link.icon}
                        {link.label}
                        {link.external && (
                          <>
                            <ArrowUpRight
                              aria-hidden="true"
                              className="opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                            />
                            <span className="sr-only">
                              {' '}
                              (opens in a new tab)
                            </span>
                          </>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="paragraph-xs border-t border-border pt-6 text-muted-foreground">
          &copy; {YEAR} Micro Club, USTHB &middot; MC-HR
        </p>
      </div>
    </footer>
  )
}
