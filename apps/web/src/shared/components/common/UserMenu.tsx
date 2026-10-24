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

// Layout only: the real identity and sign-out arrive with the auth feature.
export function UserMenu() {
  return (
    <McDropdownMenu>
      <McDropdownMenuTrigger
        aria-label="Open account menu"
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
          <McDropdownMenuLabel>Account</McDropdownMenuLabel>
        </McDropdownMenuGroup>
        <McDropdownMenuSeparator />
        <McDropdownMenuItem disabled>Sign out</McDropdownMenuItem>
      </McDropdownMenuContent>
    </McDropdownMenu>
  )
}
