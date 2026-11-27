/**
 * Purpose of an event form (spec "Data model", S7).
 * @public
 */
export type FormPurpose = "registration" | "other";

/**
 * Lifecycle status of an event form (spec "Data model", S7).
 * @public
 */
export type FormStatus = "draft" | "open" | "closed";

/**
 * Allowed field types of an event form (spec "Data model", S7).
 * 'file' is present in the list but disabled in phase 1 until MCID supports files.
 * 'team' (at most one per form, registration forms for participants only) lets a participant join or
 * create a team of the event; its public options are the event's team names.
 * @public
 */
export type FormFieldType =
  | "short_text"
  | "long_text"
  | "single_choice"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "phone"
  | "file"
  | "team"
  | "number"
  | "date"
  | "url"
  | "yes_no";

/**
 * The constraints a field can carry, by type: `minLength`/`maxLength` on texts, `min`/`max`/`integer` on numbers
 * and `min`/`max` (a `YYYY-MM-DD` day) on dates. A field with none has null settings.
 * @public
 */
export interface FormFieldSettings {
  min?: number | string;
  max?: number | string;
  integer?: boolean;
  minLength?: number;
  maxLength?: number;
}

/**
 * Wire shape of a FormField (spec "Data model"): camelCase, ISO-8601 strings.
 * @public
 */
export interface FormFieldDto {
  id: string;
  formId: string;
  key: string;
  type: FormFieldType;
  label: string;
  helpText: string | null;
  required: boolean;
  options: string[] | null;
  settings: FormFieldSettings | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Wire shape of a FormField exposed on the public form definition.
 * @public
 */
export interface PublicFormFieldDto {
  id: string;
  key: string;
  type: FormFieldType;
  label: string;
  helpText: string | null;
  required: boolean;
  options: string[] | null;
  settings: FormFieldSettings | null;
  position: number;
}

/**
 * Public definition of a Form served to participants while open.
 * Carries no secrets, webhook data or workflow/event IDs (spec "Data model", S8).
 * @public
 */
export interface PublicFormDto {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  fields: PublicFormFieldDto[];
}

/**
 * Wire shape of a Form (spec "Data model"): camelCase, ISO-8601 strings.
 * webhook_secret_enc is never serialized; responses carry webhookLinked only.
 * @public
 */
export interface FormDto {
  id: string;
  eventId: string;
  workflowId: string | null;
  purpose: FormPurpose;
  name: string;
  description: string | null;
  slug: string;
  status: FormStatus;
  webhookLinked: boolean;
  webhookGoneAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Wire shape of a Form with its fields (detail view).
 * @public
 */
export interface FormDetailDto extends FormDto {
  fields: FormFieldDto[];
}

/**
 * Request body for creating a form.
 * @public
 */
export interface CreateFormDto {
  eventId: string;
  workflowId?: string | null;
  purpose: FormPurpose;
  name: string;
  slug: string;
  description?: string | null;
}

/**
 * Request body for updating a form.
 * @public
 */
export interface UpdateFormDto {
  name?: string;
  description?: string | null;
  workflowId?: string | null;
  slug?: string;
}

/**
 * Request body for creating a form field.
 * @public
 */
export interface CreateFormFieldDto {
  formId: string;
  key: string;
  type: FormFieldType;
  label: string;
  helpText?: string | null;
  required: boolean;
  options?: string[] | null;
  settings?: FormFieldSettings | null;
}

/**
 * Request body for updating a form field.
 * @public
 */
export interface UpdateFormFieldDto {
  label?: string;
  helpText?: string | null;
  required?: boolean;
  options?: string[] | null;
  settings?: FormFieldSettings | null;
}

/**
 * Request body for reordering form fields.
 * @public
 */
export interface ReorderFormFieldsDto {
  fieldIds: string[];
}

/**
 * Request body for linking an MCID webhook manually (interim bridge).
 * @public
 */
export interface LinkWebhookDto {
  webhookId: string;
  signingSecret: string;
}

/**
 * `statusCode` in the error body of the form module (51400 block).
 * Raised by the API's form exceptions and read by the web to word the refusal.
 * @public
 */
export enum EnumFormStatusCodeError {
  notFound = 51400,
  fieldNotFound = 51401,
  slugTaken = 51402,
  workflowRequired = 51403,
  archived = 51404,
  webhookNotLinked = 51405,
  fieldTypeDisabled = 51406,
  invalidFieldSet = 51407,
  notReadyToOpen = 51408,
  invalidStatusTransition = 51409,
  fieldReorderInvalid = 51410,
  schemaLocked = 51411,
  workflowEventMismatch = 51412,
  slugLocked = 51413,
  webhookSyncUnavailable = 51414,
  formClosed = 51415,
}
