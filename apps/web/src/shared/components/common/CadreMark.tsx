import { cn } from '@/shared/lib/utils'

interface CadreMarkProps {
  className?: string
  /** Accessible name. Leave it out when the mark sits next to the "cadre" wordmark (it is then decorative). */
  title?: string
}

/**
 * The cadre mark: a frame (four corners) around a team of three. The coral dot is the lead.
 * Drawn on a 48-unit grid; corners and team take the current text colour.
 */
export function CadreMark({ className, title }: CadreMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('size-6 shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        d="M6 16V6h10M32 6h10v10M42 32v10H32M16 42H6V32"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="18.5" r="5" className="fill-highlight" />
      <circle cx="17" cy="30" r="5" fill="currentColor" />
      <circle cx="31" cy="30" r="5" fill="currentColor" />
    </svg>
  )
}

interface CadreLockupProps {
  className?: string
  /** Hide the "Micro Club · HR" line (e.g. in a compact header). */
  compact?: boolean
}

/** Mark + "cadre" wordmark + endorsement line. */
export function CadreLockup({ className, compact = false }: CadreLockupProps) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <CadreMark className="size-7" />
      <span className="grid min-w-0">
        <span className="font-display text-lg leading-none font-extrabold tracking-tight">
          cadre
        </span>
        {!compact && (
          <span className="paragraph-xs truncate opacity-70">
            Micro Club · HR
          </span>
        )}
      </span>
    </span>
  )
}
