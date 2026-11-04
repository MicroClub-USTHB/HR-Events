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
    eventDate: '2026-01-01',
    eventLocation: 'Sample Location',
} as const;
