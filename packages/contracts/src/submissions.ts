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
 * Summary of the person linked to a submission on the wire.
 * @public
 */
export interface SubmissionPersonSummaryDto {
  id: string;
  name: string;
  email: string;
  discordId: string | null;
}

/**
 * Summary of the event person linked to a submission on the wire.
 * @public
 */
export interface SubmissionEventPersonSummaryDto {
  id: string;
  stageName: string | null;
  teamName: string | null;
}

/**
 * Wire shape of a submission summary item in the staff responses list.
 * @public
 */
export interface SubmissionListItemDto {
  id: string;
  formId: string;
  receivedAt: string;
  isCurrent: boolean;
  submitterEmail: string | null;
  submitterDiscordId: string | null;
  unlinkedReason: string | null;
  person: SubmissionPersonSummaryDto | null;
  eventPerson: SubmissionEventPersonSummaryDto | null;
  preview: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Wire shape of an individual answer with field definition on submission detail.
 * @public
 */
export interface SubmissionDetailAnswerDto {
  id: string;
  fieldKey: string;
  label: string;
  type: string;
  value: unknown;
}

/**
 * Wire shape of a previous submission in the person's submission history.
 * @public
 */
export interface SubmissionHistoryItemDto {
  id: string;
  receivedAt: string;
  isCurrent: boolean;
  mcidSubmissionId: string;
}

/**
 * Wire shape of the full submission detail on the staff dashboard.
 * @public
 */
export interface SubmissionDetailDto {
  id: string;
  formId: string;
  mcidSubmissionId: string;
  clientRef: string;
  receivedAt: string;
  ingestedAt: string;
  submitterEmail: string | null;
  submitterDiscordId: string | null;
  eventPersonId: string | null;
  isCurrent: boolean;
  unlinkedReason: string | null;
  person: SubmissionPersonSummaryDto | null;
  eventPerson: (SubmissionEventPersonSummaryDto & {
    stageId: string | null;
    teamId: string | null;
  }) | null;
  answers: SubmissionDetailAnswerDto[];
  history: SubmissionHistoryItemDto[];
  createdAt: string;
  updatedAt: string;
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
