import { Plus, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { focusOnMount, newRole, parseHexColor } from '../lib/layout-form'
import type { LayoutErrors, RoleDraft } from '../lib/layout-form'
import { DISCORD_NAME_MAX, LAYOUT_ROLES_MAX } from '../lib/limits'

interface DiscordLayoutRoleFieldsProps {
  roles: RoleDraft[]
  errors: LayoutErrors
  /** The key of the row added last: its name field takes focus. */
  focusKey: string | undefined
  onChange: (roles: RoleDraft[]) => void
  onAdded: (key: string) => void
}

// The roles of a layout template: a name and an optional colour each. A template may have none.
export function DiscordLayoutRoleFields({
  roles,
  errors,
  focusKey,
  onChange,
  onAdded,
}: DiscordLayoutRoleFieldsProps) {
  // Removing a role removes the button that had focus; focus goes to "Add role".
  const addButtonRef = useRef<HTMLButtonElement>(null)

  function changeRole(key: string, change: Partial<RoleDraft>) {
    onChange(
      roles.map((role) => (role.key === key ? { ...role, ...change } : role)),
    )
  }

  function addRole() {
    const role = newRole()
    onChange([...roles, role])
    onAdded(role.key)
  }

  function removeRole(key: string) {
    onChange(roles.filter((role) => role.key !== key))
    addButtonRef.current?.focus()
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="paragraph-sm font-medium text-foreground">
        Roles
      </legend>
      <p className="paragraph-sm text-muted-foreground">
        Optional. A colour is six hex digits, like 5865F2; without one the role
        gets Discord’s default colour.
      </p>

      {roles.length > 0 && (
        <ul className="flex flex-col gap-2">
          {roles.map((role, index) => {
            const color = parseHexColor(role.color)
            return (
              <li key={role.key} className="flex items-start gap-2">
                <McInput
                  ref={role.key === focusKey ? focusOnMount : undefined}
                  aria-label={`Name of role ${index + 1}`}
                  placeholder="Role name"
                  required
                  maxLength={DISCORD_NAME_MAX}
                  autoComplete="off"
                  value={role.name}
                  onChange={(e) =>
                    changeRole(role.key, { name: e.target.value })
                  }
                  error={errors[role.key]}
                  className="min-w-0 flex-1"
                />
                <McInput
                  aria-label={`Colour of role ${index + 1}`}
                  placeholder="Colour"
                  maxLength={7}
                  autoComplete="off"
                  spellCheck={false}
                  value={role.color}
                  onChange={(e) =>
                    changeRole(role.key, { color: e.target.value })
                  }
                  error={errors[`${role.key}.color`]}
                  // The swatch shows the role's own colour: data the member typed, not a design colour.
                  addonEnd={
                    color && (
                      <span
                        aria-hidden="true"
                        className="mr-2 size-4 rounded-full border border-border"
                        style={{ backgroundColor: `#${color}` }}
                      />
                    )
                  }
                  className="w-32 shrink-0 font-mono"
                />
                <McButton
                  type="button"
                  variant="tertiary"
                  size="sm"
                  icon="only"
                  iconDefinition={<Trash2 aria-hidden="true" />}
                  aria-label={`Remove role ${index + 1}`}
                  onClick={() => removeRole(role.key)}
                  className="min-h-11 min-w-11"
                />
              </li>
            )
          })}
        </ul>
      )}

      {errors.roles && (
        <p role="alert" className="paragraph-sm text-destructive">
          {errors.roles}
        </p>
      )}

      <McButton
        ref={addButtonRef}
        type="button"
        variant="secondary"
        size="sm"
        icon="leading"
        iconDefinition={<Plus aria-hidden="true" />}
        disabled={roles.length >= LAYOUT_ROLES_MAX}
        onClick={addRole}
        className="min-h-11 self-start"
      >
        Add role
      </McButton>
    </fieldset>
  )
}
