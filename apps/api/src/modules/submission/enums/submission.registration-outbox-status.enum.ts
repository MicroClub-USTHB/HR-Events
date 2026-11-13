/**
 * Status of a row in registration_outbox table.
 * @public
 */
export enum EnumRegistrationOutboxStatus {
    pending = 'pending',
    processing = 'processing',
    sent = 'sent',
    failed = 'failed',
}
