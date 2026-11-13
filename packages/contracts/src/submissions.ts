/**
 * Lifecycle status of a registration outbox row (spec "Data model", S8).
 * @public
 */
export type RegistrationOutboxStatus =
  | "pending"
  | "processing"
  | "sent"
  | "failed";

/**
 * Request payload for submitting answers to a public registration form.
 * @public
 */
export interface SubmitAnswersRequestDto {
  answers: Record<string, unknown>;
}

/**
 * Response returned after a successful registration form submission (HTTP 202 Accepted).
 * @public
 */
export interface SubmitAnswersResponseDto {
  received: boolean;
}

/**
 * Response returned after pulling submissions from MCID or importing CSV (HTTP 200 OK).
 * @public
 */
export interface SubmissionPullResponseDto {
  formId: string;
  newSubmissions: number;
  skipped: number;
  unlinked: number;
  lastPulledAt: string;
}

/**
 * Wire shape of the registration outbox and pull status for staff dashboard.
 * @public
 */
export interface SubmissionStatusDto {
  formId: string;
  waitingCount: number;
  lastError: string | null;
  webhookInactive: boolean;
  lastPulledAt: string | null;
}

/**
 * `statusCode` in the error body of the submission module (51500 block).
 * @public
 */
export enum EnumSubmissionStatusCodeError {
  notFound = 51500,
  validation = 51501,
  formNotLinked = 51502,
  pullAlreadyRunning = 51503,
  importCsvInvalid = 51504,
}
