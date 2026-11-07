import { McInput } from '@/shared/components/ui/mc-input'
import {
  DISCORD_ID_MAX,
  PERSON_EMAIL_MAX,
  PERSON_NAME_MAX,
  PERSON_ORGANIZATION_MAX,
  PERSON_PHONE_MAX,
} from '../lib/person-form'
import type { PersonFormValues } from '../lib/person-form'

interface PersonFormFieldsProps {
  values: PersonFormValues
  /** Messages under the fields, by field name. */
  errors: Partial<Record<string, string>>
  onChange: (field: keyof PersonFormValues, value: string) => void
}

// The inputs of the person edit form; the form owns the values and the validation.
export function PersonFormFields({
  values,
  errors,
  onChange,
}: PersonFormFieldsProps) {
  return (
    <>
      <McInput
        name="name"
        label="Name"
        required
        autoComplete="off"
        maxLength={PERSON_NAME_MAX}
        value={values.name}
        onChange={(e) => onChange('name', e.target.value)}
        error={errors.name}
      />
      <McInput
        name="email"
        type="email"
        label="Email"
        required
        autoComplete="off"
        maxLength={PERSON_EMAIL_MAX}
        value={values.email}
        onChange={(e) => onChange('email', e.target.value)}
        error={errors.email}
      />
      <McInput
        name="discordId"
        label="Discord ID"
        description="Optional. 17 to 20 digits."
        inputMode="numeric"
        autoComplete="off"
        maxLength={DISCORD_ID_MAX}
        value={values.discordId}
        onChange={(e) => onChange('discordId', e.target.value)}
        error={errors.discordId}
      />
      <McInput
        name="organization"
        label="Organization"
        description="Optional. For sponsors and partners."
        autoComplete="off"
        maxLength={PERSON_ORGANIZATION_MAX}
        value={values.organization}
        onChange={(e) => onChange('organization', e.target.value)}
        error={errors.organization}
      />
      <McInput
        name="phone"
        type="tel"
        label="Phone"
        description="Optional."
        autoComplete="off"
        maxLength={PERSON_PHONE_MAX}
        value={values.phone}
        onChange={(e) => onChange('phone', e.target.value)}
        error={errors.phone}
      />
    </>
  )
}
