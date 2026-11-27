/**
 * Longest form name accepted.
 * @public
 */
export const FormNameMaxLength = 120;

/**
 * Longest form description accepted.
 * @public
 */
export const FormDescriptionMaxLength = 2000;

/**
 * Shortest form slug accepted: the slug is also the MCID webhook slug, 2 to 64 characters there.
 * @public
 */
export const FormSlugMinLength = 2;

/**
 * Longest form slug accepted (the MCID webhook slug limit).
 * @public
 */
export const FormSlugMaxLength = 64;

/**
 * Regex pattern for form slug.
 * @public
 */
export const FormSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Longest field key accepted.
 * @public
 */
export const FormFieldKeyMaxLength = 50;

/**
 * Regex pattern for field key: a subset of MCID's `[a-zA-Z_][a-zA-Z0-9_]*`.
 * @public
 */
export const FormFieldKeyPattern = /^[a-z_][a-z0-9_]*$/;

/**
 * Longest field label accepted.
 * @public
 */
export const FormFieldLabelMaxLength = 200;

/**
 * Longest field help text accepted.
 * @public
 */
export const FormFieldHelpTextMaxLength = 1000;

/**
 * Reserved field key for Discord ID.
 * @public
 */
export const FormReservedDiscordFieldKey = 'discord_id';

/**
 * Reserved field key the platform adds to every MCID webhook schema.
 * @public
 */
export const FormClientRefFieldKey = 'client_ref';

/**
 * Longest short text answer, sent to MCID as the `string` field `maxLength`.
 * @public
 */
export const FormShortTextMaxLength = 255;

/**
 * Longest URL answer.
 * @public
 */
export const FormUrlMaxLength = 2048;
