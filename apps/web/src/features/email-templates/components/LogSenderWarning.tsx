import { TriangleAlert } from 'lucide-react'

// Shown above the composer while the API only writes emails to its log: nothing reaches a real inbox.
export function LogSenderWarning() {
  return (
    <div
      role="note"
      aria-label="Emails are not delivered"
      className="flex items-start gap-3 rounded-lg border-2 border-warning bg-warning/10 p-3"
    >
      <TriangleAlert
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-warning"
      />
      <div className="flex flex-col gap-0.5">
        <p className="paragraph-md font-medium text-foreground">
          Emails are only written to the server log
        </p>
        <p className="paragraph-sm text-muted-foreground">
          This environment has no email provider yet, so nobody receives what
          you send here. Deliveries are still queued, retried and shown below as
          sent.
        </p>
      </div>
    </div>
  )
}
