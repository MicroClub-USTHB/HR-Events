import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/types'
import { authKeys } from './keys'
import { toCurrentUser } from './mappers'
import { authService } from './service'

// Mapped in queryFn, not select: the route guards read it with fetchQuery, which skips select.
export const meOptions = () =>
  queryOptions({
    queryKey: authKeys.me(),
    queryFn: () => authService.me().then(toCurrentUser),
    // Permissions change rarely: the guard reuses this for 5 minutes, then waits for a fresh copy.
    staleTime: 5 * 60 * 1000,
    // 401 and 403 are final answers; only a network or server failure is worth one more try.
    retry: (failureCount, error) =>
      error instanceof ApiError &&
      (error.status === 0 || error.status >= 500) &&
      failureCount < 2,
  })

// Only under /dashboard, where the guard has already loaded the member, so it never suspends there.
export const useMe = () => useSuspenseQuery(meOptions())
