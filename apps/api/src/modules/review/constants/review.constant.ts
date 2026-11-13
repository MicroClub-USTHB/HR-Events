/**
 * Longest review name accepted (add-directly person name).
 * @public
 */
export const ReviewNameMaxLength = 120;

/**
 * Longest decision reason accepted.
 * @public
 */
export const ReviewReasonMaxLength = 1000;

/**
 * Longest email accepted on add-directly.
 * @public
 */
export const ReviewEmailMaxLength = 254;

/**
 * Longest organization accepted on add-directly.
 * @public
 */
export const ReviewOrganizationMaxLength = 120;

/**
 * Discord snowflake pattern accepted on add-directly.
 * @public
 */
export const ReviewDiscordIdPattern = /^\d{17,20}$/;

/**
 * Most decisions one bulk request may carry.
 * @public
 */
export const ReviewBulkMaxItems = 100;
