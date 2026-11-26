import { Hash, Shield, Volume2 } from 'lucide-react'
import type { DiscordCategory, DiscordRole } from '../types'

interface DiscordResourcesProps {
  categories: DiscordCategory[]
  roles: DiscordRole[]
}

// What provisioning created on the server, as the API recorded it: each item is saved as soon as it exists.
export function DiscordResources({ categories, roles }: DiscordResourcesProps) {
  if (categories.length === 0 && roles.length === 0) {
    return (
      <p className="paragraph-sm text-muted-foreground">
        Nothing was created on the server yet.
      </p>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <h4 className="paragraph-sm font-semibold text-foreground">
          Categories and channels
        </h4>
        {categories.length === 0 ? (
          <p className="paragraph-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {categories.map((category) => (
              <li key={category.id} className="flex flex-col gap-1">
                <p className="paragraph-sm font-medium break-words text-foreground uppercase">
                  {category.name}
                </p>
                {category.channels.length === 0 ? (
                  <p className="paragraph-sm text-muted-foreground">
                    No channels yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1 pl-2">
                    {category.channels.map((channel) => (
                      <li
                        key={channel.id}
                        className="paragraph-sm flex items-center gap-2 break-all text-foreground"
                      >
                        {channel.type === 'voice' ? (
                          <Volume2
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        ) : (
                          <Hash
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                        {/* The icon is decorative, so the channel type is also said in words. */}
                        <span>{channel.name}</span>
                        <span className="sr-only">
                          ({channel.type === 'voice' ? 'voice' : 'text'}{' '}
                          channel)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="paragraph-sm font-semibold text-foreground">Roles</h4>
        {roles.length === 0 ? (
          <p className="paragraph-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {roles.map((role) => (
              <li
                key={role.id}
                className="paragraph-sm flex items-center gap-2 break-words text-foreground"
              >
                <Shield
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                {role.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
