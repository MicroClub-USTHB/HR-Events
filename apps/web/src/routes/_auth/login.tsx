import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { LoginPage, meOptions } from '@/features/auth'
import { ApiError } from '@/shared/types'

const loginSearchSchema = z.object({
  signedOut: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearchSchema,
  // A signed-in member has nothing to do here; any other failure leaves the login page in place.
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient
      .fetchQuery(meOptions())
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 403) {
          throw redirect({ to: '/no-access' })
        }
        return undefined
      })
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
