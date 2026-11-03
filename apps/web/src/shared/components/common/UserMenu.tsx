import { User } from 'lucide-react'
import { McAvatar, McAvatarFallback } from '@/shared/components/ui/mc-avatar'
import {
  McDropdownMenu,
  McDropdownMenuContent,
  McDropdownMenuGroup,
  McDropdownMenuItem,
  McDropdownMenuLabel,
  McDropdownMenuSeparator,
  McDropdownMenuTrigger,
} from '@/shared/components/ui/mc-dropdown-menu'

interface UserMenuProps {
  displayName: string
  onSignOut: () => void
  isSigningOut?: boolean
  signOutFailed?: boolean
}

// Presentational: the auth feature supplies the member and the sign-out action.
export function UserMenu({
  displayName,
  onSignOut,
  isSigningOut = false,
  signOutFailed = false,
}: UserMenuProps) {
  return (
    <McDropdownMenu>
      <McDropdownMenuTrigger
        aria-label={`Open account menu for ${displayName}`}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <McAvatar>
          <McAvatarFallback>
            <User className="size-4" aria-hidden="true" />
          </McAvatarFallback>
        </McAvatar>
      </McDropdownMenuTrigger>
      <McDropdownMenuContent align="end">
        <McDropdownMenuGroup>
          <McDropdownMenuLabel>{displayName}</McDropdownMenuLabel>
        </McDropdownMenuGroup>
        <McDropdownMenuSeparator />
        {/* Stays open: success reloads the page, and a failure must stay visible to offer the retry. */}
        <McDropdownMenuItem
          closeOnClick={false}
          disabled={isSigningOut}
          onClick={onSignOut}
        >
          {signOutFailed ? 'Sign out failed, retry' : 'Sign out'}
        </McDropdownMenuItem>
      </McDropdownMenuContent>
    </McDropdownMenu>
  )
}
