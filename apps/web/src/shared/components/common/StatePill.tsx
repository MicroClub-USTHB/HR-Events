import type { ReactNode } from 'react'
import { McBadge, McBadgeDot } from '@/shared/components/ui/mc-badge'

export type StateTone =
  'neutral' | 'primary' | 'success' | 'warning' | 'destructive' | 'info'

const dotClass: Record<StateTone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
  info: 'text-info',
}

interface StatePillProps {
  tone: StateTone
  children: ReactNode
  className?: string
}

/**
 * Cadre state: a pill with a coloured dot and a word (Accepted, Waitlisted, Open...).
 * Colour is never the only signal: the word carries the meaning. Categories (type, team) use McBadge `tag` instead.
 */
export function StatePill({ tone, children, className }: StatePillProps) {
  return (
    <McBadge
      variant="outline"
      className={className}
      icon={<McBadgeDot className={dotClass[tone]} />}
    >
      {children}
    </McBadge>
  )
}
