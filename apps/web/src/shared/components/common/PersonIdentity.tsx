import type { ReactNode } from 'react'
import { McAvatar, McAvatarFallback } from '@/shared/components/ui/mc-avatar'

/** Up to two initials from a display name ("Yacine Kaci" → "YK"); "?" when empty. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return '?'
  }
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

interface PersonIdentityProps {
  /** The person's display name; also gives the initials. */
  name: string
  /** One muted line under the name, such as the email. */
  detail?: string
  /** Replaces the plain name, e.g. a link that opens the person. */
  children?: ReactNode
}

/** Person rows lead with the person: initials, name, and one muted detail line. */
export function PersonIdentity({
  name,
  detail,
  children,
}: PersonIdentityProps) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <McAvatar size="sm" aria-hidden="true">
        <McAvatarFallback className="bg-secondary font-medium text-secondary-foreground">
          {initialsOf(name)}
        </McAvatarFallback>
      </McAvatar>
      <span className="flex min-w-0 flex-col">
        {children ?? (
          <span className="font-medium break-words text-foreground">
            {name}
          </span>
        )}
        {detail && (
          <span className="paragraph-xs break-all text-muted-foreground">
            {detail}
          </span>
        )}
      </span>
    </span>
  )
}
