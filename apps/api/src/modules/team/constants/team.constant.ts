/**
 * Longest team name accepted.
 * @public
 */
export const TeamNameMaxLength = 120;

/**
 * Longest team description of responsibilities accepted.
 * @public
 */
export const TeamDescriptionMaxLength = 500;

/**
 * How alike a typed team name must be to an existing team's name (0 to 1) for the person to join that team.
 * @public
 */
export const TeamMatchThreshold = 0.8;

/**
 * Names with fewer letters than this are only ever matched when they are the same name: one wrong letter in a
 * three-letter name is another name.
 * @public
 */
export const TeamMatchMinLength = 4;

/**
 * Longest team comment accepted.
 * @public
 */
export const TeamCommentMaxLength = 1000;
