import { createFileRoute } from '@tanstack/react-router'
import { NoAccessPage } from '@/features/auth'

export const Route = createFileRoute('/_auth/no-access')({
  component: NoAccessPage,
})
