import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { LoginPage, meOptions } from '@/features/auth'

const loginSearchSchema = z.object({
  signedOut: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearchSchema,
  // A member who is already signed in has nothing to do here.
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient
      .ensureQueryData(meOptions())
      .catch(() => undefined)
    if (user) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: LoginRoute,
})

function LoginRoute() {
  const { signedOut } = Route.useSearch()
  return <LoginPage signedOut={signedOut} />
}
