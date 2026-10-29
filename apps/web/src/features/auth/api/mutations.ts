import { useMutation } from '@tanstack/react-query'
import { hardRedirect } from '@/shared/lib/hard-redirect'
import { authService } from './service'

export function useSignOut() {
  return useMutation({
    mutationFn: () => authService.logout(),
    // A full page load rather than a router navigation, so nothing of this member stays in memory.
    onSuccess: () => hardRedirect('/login?signedOut=true'),
  })
}
