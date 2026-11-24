/**
 * How long a claimed outbox row stays locked before another tick may retry it.
 * @public
 */
export const EventMultiaiLockSeconds = 60;

/**
 * Most outbox rows one worker tick sends.
 * @public
 */
export const EventMultiaiBatchSize = 10;

/**
 * Attempts after which a row is marked failed for good.
 * @public
 */
export const EventMultiaiMaxAttempts = 10;

/**
 * First retry delay; it doubles per attempt.
 * @public
 */
export const EventMultiaiBackoffBaseMs = 30_000;

/**
 * Longest retry delay.
 * @public
 */
export const EventMultiaiBackoffMaxMs = 3_600_000;
