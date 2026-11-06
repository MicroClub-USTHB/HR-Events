/**
 * Status codes raised by the `person` module.
 * @public
 */
export enum EnumPersonStatusCodeError {
    notFound = 51200,
    nameTaken = 51201,
    builtinLocked = 51202,
    archived = 51203,
    eventPersonNotFound = 51204,
    eventPersonAlreadyExists = 51205,
    eventPersonNotParticipant = 51206,
    eventPersonTeamEventMismatch = 51207,
    memberRequired = 51208,
    personNotFound = 51209,
    emailTaken = 51210,
    discordIdTaken = 51211,
}
