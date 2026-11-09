import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/common/PageHeader'

export const Route = createFileRoute('/dashboard/check-in')({
  component: CheckinPage,
})

function CheckinPage() {
  return <PageHeader eyebrow="Workspace" title="Check-in" />
}
