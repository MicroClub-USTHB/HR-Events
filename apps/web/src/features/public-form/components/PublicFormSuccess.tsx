import { CircleCheck } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { McCard } from '@/shared/components/ui/mc-card'

// Shown after a 202: the registration is stored even when MCID is down, so the participant is never asked again.
export function PublicFormSuccess({ formName }: { formName: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <McCard className="items-start gap-4 p-6">
      <div
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"
      >
        <CircleCheck className="size-5" />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="header-sm break-words text-foreground outline-none"
        >
          Your answers were received
        </h1>
        <p className="paragraph-sm break-words text-muted-foreground">
          Thank you. Your answers to “{formName}” were received; do not submit
          the form again. They are safe even if something else is unavailable
          right now.
        </p>
      </div>
    </McCard>
  )
}
