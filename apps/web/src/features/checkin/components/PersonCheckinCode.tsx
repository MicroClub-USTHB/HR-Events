import { useId, useState } from 'react'
import { Copy } from 'lucide-react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { formatDateTime } from '@/shared/lib/date'
import { isNoActiveCode, toCheckinErrorMessage } from '../api/mappers'
import { useCheckinCode } from '../api/queries'

interface PersonCheckinCodeProps {
  eventPersonId: string
}

// The person's active check-in code (QR and text), for the people drawer. Only members who may reissue codes
// see it (events.create): whoever sees a code can check that person in. The API enforces the same rule.
export function PersonCheckinCode({ eventPersonId }: PersonCheckinCodeProps) {
  const canSee = useCan('events.create')
  const code = useCheckinCode(eventPersonId, canSee)
  const headingId = useId()

  if (!canSee) {
    return null
  }

  return (
    <section className="flex flex-col gap-2" aria-labelledby={headingId}>
      <h3 id={headingId} className="header-xs text-foreground">
        Check-in code
      </h3>
      {code.isPending ? (
        <McSkeleton
          rectangle
          width={200}
          height={200}
          aria-busy="true"
          aria-label="Loading the check-in code"
        />
      ) : code.isError ? (
        isNoActiveCode(code.error) ? (
          <p className="paragraph-sm text-muted-foreground">
            No code yet: one is issued when the person is accepted
          </p>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The check-in code could not be loaded"
              description={toCheckinErrorMessage(code.error)}
            />
            <McButton
              variant="secondary"
              isLoading={code.isFetching}
              onClick={() => void code.refetch()}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        )
      ) : code.data === null ? (
        <p role="alert" className="paragraph-sm text-destructive">
          The code exists, but its image could not be shown
        </p>
      ) : (
        <figure className="flex flex-col items-start gap-2">
          <img
            src={code.data.qrImage}
            alt="Check-in QR code of this person"
            width={200}
            height={200}
            className="rounded-md bg-background"
          />
          <figcaption className="flex flex-col items-start gap-1">
            <CodeText token={code.data.token} />
            <span className="paragraph-sm text-muted-foreground">
              Issued {formatDateTime(code.data.issuedAt)}
            </span>
          </figcaption>
        </figure>
      )}
    </section>
  )
}

// The text of the code, for the "Type the code instead" field on the check-in page.
function CodeText({ token }: { token: string }) {
  const [copyFailed, setCopyFailed] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(token)
      setCopyFailed(false)
      toast.success('The check-in code is copied.')
    } catch {
      setCopyFailed(true)
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <div className="flex min-w-0 items-center gap-2">
        <code className="paragraph-sm font-mono break-all text-foreground">
          {token}
        </code>
        <McButton
          variant="tertiary"
          size="sm"
          icon="only"
          iconDefinition={<Copy aria-hidden="true" />}
          aria-label="Copy the check-in code"
          onClick={() => void copy()}
          className="min-h-11 min-w-11"
        />
      </div>
      {copyFailed && (
        <p role="alert" className="paragraph-sm text-destructive">
          The code could not be copied: select it and copy it by hand
        </p>
      )}
    </div>
  )
}
