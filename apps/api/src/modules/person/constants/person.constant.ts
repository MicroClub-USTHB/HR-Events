/**
 * Longest person type name accepted.
 * @public
 */
export const PersonTypeNameMaxLength = 120;

/**
 * Keys of the built-in person types other modules may reference.
 * @public
 */
export const PersonBuiltinTypeKey = {
    staff: 'staff',
    participant: 'participant',
} as const;

/**
 * Longest person name accepted.
 * @public
 */
export const PersonNameMaxLength = 120;

/**
 * Longest person email accepted.
 * @public
 */
export const PersonEmailMaxLength = 254;

/**
 * Longest person organization accepted.
 * @public
 */
export const PersonOrganizationMaxLength = 120;

/**
 * Longest person phone accepted.
 * @public
 */
export const PersonPhoneMaxLength = 32;

/**
 * Longest search term accepted on the staff list endpoints.
 * @public
 */
export const PersonSearchMaxLength = 120;

/**
 * Where an identity mismatch was found while matching a person.
 * @public
 */
export const PersonMismatchSource = {
    submission: 'submission',
    directAdd: 'direct_add',
} as const;

/**
 * Value of a mismatch source.
 * @public
 */
export type PersonMismatchSourceValue =
    (typeof PersonMismatchSource)[keyof typeof PersonMismatchSource];
