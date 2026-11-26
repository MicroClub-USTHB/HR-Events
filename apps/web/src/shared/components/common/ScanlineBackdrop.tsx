import { cn } from '@/shared/lib/utils'

type BackdropTone = 'primary' | 'destructive' | 'warning'

const glow: Record<BackdropTone, string> = {
  primary:
    'bg-[radial-gradient(45%_40%_at_50%_35%,color-mix(in_srgb,var(--primary)_18%,transparent),transparent_70%)]',
  destructive:
    'bg-[radial-gradient(45%_40%_at_50%_35%,color-mix(in_srgb,var(--destructive)_16%,transparent),transparent_70%)]',
  warning:
    'bg-[radial-gradient(45%_40%_at_50%_35%,color-mix(in_srgb,var(--warning)_16%,transparent),transparent_70%)]',
}

interface ScanlineBackdropProps {
  tone?: BackdropTone
}

/** Decorative CRT layer (a theme-coloured glow and faint scanlines). Place inside a `relative isolate` parent. */
export function ScanlineBackdrop({ tone = 'primary' }: ScanlineBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <div className={cn('absolute inset-0', glow[tone])} />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,color-mix(in_srgb,var(--foreground)_5%,transparent)_0_1px,transparent_1px_4px)]" />
    </div>
  )
}
