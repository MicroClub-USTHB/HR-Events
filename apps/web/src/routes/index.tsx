import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Landing })

function Landing() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="header-lg mb-4 text-foreground">HR Event Platform</h1>
      <p className="paragraph-lg max-w-2xl text-muted-foreground">
        Staff panel to run a club event from registration to check-in.
      </p>
    </main>
  )
}
