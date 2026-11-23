/**
 * Status of a row in multiai_event_outbox table.
 * @public
 */
export enum EnumEventMultiaiOutboxStatus {
    pending = 'pending',
    processing = 'processing',
    sent = 'sent',
    failed = 'failed',
}
