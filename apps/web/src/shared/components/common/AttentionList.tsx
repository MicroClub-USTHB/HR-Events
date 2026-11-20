import { ChevronRight } from 'lucide-react'

export interface AttentionItem {
  key: string
  count: number
  /** What the count is, after the number: "responses waiting for a decision". */
  label: string
  onOpen: () => void
}

interface AttentionListProps {
  /** Items with a count of zero are left out. Undefined counts are still loading. */
  items: AttentionItem[]
}

/** The overview's to-do list: each line is a number of things to handle and the way to them. */
export function AttentionList({ items }: AttentionListProps) {
  const open = items.filter((item) => item.count > 0)
  return (
    <section
      aria-labelledby="attention-heading"
      className="flex flex-col gap-1"
    >
      <h2
        id="attention-heading"
        className="font-display px-2 pb-1 text-base font-semibold text-foreground"
      >
        Needs attention
      </h2>
      {open.length === 0 ? (
        <p className="paragraph-sm px-2 text-muted-foreground">
          Nothing is waiting on HR right now.
        </p>
      ) : (
        <ul className="flex flex-col">
          {open.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={item.onOpen}
                aria-label={`${item.count} ${item.label}`}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="font-display min-w-9 text-lg font-semibold tabular-nums text-foreground">
                  {item.count}
                </span>
                <span className="paragraph-sm flex-1 text-muted-foreground">
                  {item.label}
                </span>
                <ChevronRight
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
