type LineTone = 'muted' | 'success' | 'warning' | 'destructive'

export interface TerminalLine {
  label: string
  value: string
  tone?: LineTone
}

const toneClass: Record<LineTone, string> = {
  muted: 'text-muted-foreground',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
}

interface TerminalPanelProps {
  title: string
  lines: TerminalLine[]
  prompt: string
}

/** A status readout styled as a terminal. Decorative: the page's own heading and text carry the same meaning. */
export function TerminalPanel({ title, lines, prompt }: TerminalPanelProps) {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-muted font-mono paragraph-xs"
    >
      <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
        <span className="size-2 rounded-full bg-destructive" />
        <span className="size-2 rounded-full bg-warning" />
        <span className="size-2 rounded-full bg-success" />
        <span className="ms-2 truncate text-muted-foreground">{title}</span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <dl className="flex flex-col gap-1.5">
          {lines.map((line, index) => (
            <div
              key={line.label}
              className="flex animate-rise gap-3"
              style={{ animationDelay: `${120 + index * 80}ms` }}
            >
              <dt className="min-w-[9ch] text-primary">&gt; {line.label}</dt>
              <dd className={toneClass[line.tone ?? 'muted']}>{line.value}</dd>
            </div>
          ))}
        </dl>
        <p
          className="flex animate-rise gap-1 text-primary"
          style={{ animationDelay: `${120 + lines.length * 80}ms` }}
        >
          &gt; {prompt}
          <span className="motion-safe:animate-pulse">▍</span>
        </p>
      </div>
    </div>
  )
}
