// UI shape of a person type (scope S12). The wire shape (PersonTypeDto) lives in @hr-event/contracts.
export interface PersonType {
  id: string
  name: string
  /** `staff` and `participant`: code rules depend on them, so they are never renamed or archived. */
  builtin: boolean
  archived: boolean
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface PersonTypeError {
  message: string
  fields: Partial<Record<string, string>>
}
