// Wire shape of a person type (spec "Data model"): camelCase, ISO-8601 strings.
export interface PersonTypeDto {
  id: string
  name: string
  isBuiltin: boolean
  archivedAt: string | null
}
