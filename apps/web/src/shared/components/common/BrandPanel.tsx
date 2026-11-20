import { CadreMark } from './CadreMark'

interface BrandPanelProps {
  /** One short line under the mark. */
  caption: string
}

/**
 * The cadre side panel of the sign-in, no-access and error screens: the large mark on the primary colour.
 * Decorative: the page's own heading and text carry the meaning.
 */
export function BrandPanel({ caption }: BrandPanelProps) {
  return (
    <div
      aria-hidden="true"
      className="flex h-full min-h-40 flex-col justify-between gap-8 rounded-lg bg-primary p-6 text-primary-foreground"
    >
      <CadreMark className="size-14" />
      <div className="flex flex-col gap-1">
        <p className="font-display text-2xl leading-tight font-extrabold tracking-tight text-balance">
          {caption}
        </p>
        <p className="paragraph-xs opacity-75">cadre · Micro Club HR</p>
      </div>
    </div>
  )
}
