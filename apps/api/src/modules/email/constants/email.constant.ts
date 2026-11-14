/**
 * Longest template subject accepted.
 * @public
 */
export const EmailTemplateSubjectMaxLength = 200;

/**
 * Longest template body accepted.
 * @public
 */
export const EmailTemplateBodyMaxLength = 10000;

/**
 * Longest sample value accepted by the preview.
 * @public
 */
export const EmailTemplateSampleMaxLength = 200;

/**
 * Value shown for `{{qrCode}}` in a preview; a send replaces it with the real code reference.
 * @public
 */
export const EmailTemplateQrPreviewValue = '[QR code]';

/**
 * Sample event person a preview renders when the caller gives none.
 * @public
 */
export const EmailTemplateSample = {
    name: 'Sample Person',
    personType: 'participant',
    teamName: 'Sample Team',
    eventName: 'Sample Event',
    eventDate: '1 Jan 2026, 10:00',
    eventLocation: 'Sample Location',
} as const;

/**
 * Worker job name registered for delivering queued sends.
 * @public
 */
export const EmailSendJobName = 'email-send';

/**
 * Rows one worker tick claims at most; keeps the provider's per-tick load known.
 * @public
 */
export const EmailSendBatchSize = 25;

/**
 * Delivery attempts before a send ends `failed` and needs a manual resend.
 * @public
 */
export const EmailSendMaxAttempts = 5;

/**
 * Backoff of the first retry; every further attempt doubles it.
 * @public
 */
export const EmailSendBaseBackoffSeconds = 60;

/**
 * How long a claimed row stays `sending` before a crash makes it claimable again.
 * @public
 */
export const EmailSendLockSeconds = 300;

/**
 * Content-ID the QR inline attachment and its `<img>` tag share.
 * @public
 */
export const EmailQrContentId = 'hr-events-qr';

/**
 * Attachment filename of the QR inline image.
 * @public
 */
export const EmailQrFilename = 'qr-code.png';
