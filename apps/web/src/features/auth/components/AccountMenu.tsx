import { UserMenu } from '@/shared/components/common/UserMenu'
import { useMe } from '../api/queries'
import { useSignOut } from '../api/mutations'

/** The top bar's account menu, wired to the signed-in member. Rendered only under the dashboard guard. */
export function AccountMenu() {
  const { data: user } = useMe()
  const signOut = useSignOut()

  return (
    <UserMenu
      displayName={user.displayName}
      onSignOut={() => signOut.mutate()}
      isSigningOut={signOut.isPending}
      signOutFailed={signOut.isError}
    />
  )
}
