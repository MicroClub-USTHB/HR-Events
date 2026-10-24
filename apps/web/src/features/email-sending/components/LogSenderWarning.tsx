export default function LogSenderWarning({ visible }: { visible: boolean }) {
  if (!visible) return null

  return (
    <div
      role="alert"
      className="demo-alert mb-4 flex items-start gap-3"
    >
      <span className="mt-0.5 text-lg" aria-hidden="true">⚠️</span>
      <div>
        <p className="m-0 text-sm font-semibold">Log-only email sender active</p>
        <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
          This environment is not configured with a real email provider. Emails
          will be logged on the server but <strong>will not be delivered</strong> to
          recipients. Contact an administrator to configure a production email provider.
        </p>
      </div>
    </div>
  )
}
