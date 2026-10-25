/**
 * Status codes raised by the `event` module.
 * @public
 */
export enum EnumEventStatusCodeError {
    notFound = 51000,
    invalidDates = 51001,
    archived = 51002,
    phaseNotFound = 51003,
    phaseNameTaken = 51004,
    phaseInUse = 51005,
    phaseReorderInvalid = 51006,
    phaseListFull = 51007,
}
