/**
 * Longest submission name accepted.
 * @public
 */
export const SubmissionNameMaxLength = 120;

/**
 * How long a send holds an outbox row before the worker may take it over.
 * @public
 */
export const OutboxLockSeconds = 60;

/**
 * Retry delay while a form's webhook is unlinked or gone: no MCID call is made,
 * so a short wait lets a relink be picked up on the next worker tick.
 * @public
 */
export const OutboxWebhookWaitMs = 60_000;

/**
 * Largest CSV export HR can upload for the interim import (MCID contract M1 bridge).
 * @public
 */
export const SubmissionCsvMaxBytes = 5 * 1024 * 1024;

/**
 * Longest MCID submission id, client ref or Discord ID accepted in a request.
 * @public
 */
export const SubmissionRefMaxLength = 200;

/**
 * Longest unlinked reason accepted in a request.
 * @public
 */
export const SubmissionReasonMaxLength = 500;
