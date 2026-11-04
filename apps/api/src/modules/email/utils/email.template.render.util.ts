import {
    EMAIL_TEMPLATE_VARIABLES,
    type EmailTemplateKind,
} from '@hr-event/contracts';
import type { IEmailTemplateVariables } from '@modules/email/interfaces/email.template.interface';

const VariablePattern = /\{\{([^{}]*)\}\}/g;
const HtmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

// Club events happen in Algiers: print their time there, the way the web app does, whatever the server's zone.
const EventDateFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Algiers',
});

/**
 * `{{eventDate}}` text for an event start, in Algiers time.
 * @public
 */
export function formatEmailEventDate(date: Date): string {
    return EventDateFormat.format(date);
}

/**
 * Variables a template of this kind may use; only an acceptance carries the QR code.
 * @public
 */
export function allowedEmailVariables(kind: EmailTemplateKind): string[] {
    return EMAIL_TEMPLATE_VARIABLES.filter(
        name => name !== 'qrCode' || kind === 'accepted',
    );
}

/**
 * Names used as `{{name}}` in the texts that are not allowed for the kind, in order of first use.
 * @public
 */
export function findUnknownEmailVariables(
    texts: string[],
    kind: EmailTemplateKind,
): string[] {
    const allowed = new Set(allowedEmailVariables(kind));
    const unknown = new Set<string>();
    for (const text of texts) {
        for (const match of text.matchAll(VariablePattern)) {
            const name = (match[1] ?? '').trim();
            if (!allowed.has(name)) {
                unknown.add(name);
            }
        }
    }

    return [...unknown];
}

/**
 * Escapes the characters that matter in HTML.
 * @public
 */
export function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, char => HtmlEscapes[char] ?? char);
}

function fill(
    text: string,
    values: IEmailTemplateVariables,
    transform: (value: string) => string,
): string {
    return text.replace(VariablePattern, (token, raw: string) => {
        const name = raw.trim();
        return Object.hasOwn(values, name)
            ? transform(values[name as keyof IEmailTemplateVariables])
            : token;
    });
}

/**
 * Fills a template. The body becomes HTML: the template text and the inserted values are both escaped (HR writes
 * plain text, so its markup is shown, never run), and line breaks become `<br>`. The subject is a plain header, so
 * its values only lose line breaks (no header injection).
 * @public
 */
export function renderEmailTemplate(
    template: { subject: string; body: string },
    values: IEmailTemplateVariables,
): { subject: string; body: string } {
    return {
        subject: fill(template.subject, values, value =>
            value.replace(/[\r\n]+/g, ' '),
        ),
        // Escaping leaves `{{...}}` intact, so the tokens survive to be filled.
        body: fill(escapeHtml(template.body), values, escapeHtml).replace(
            /\r?\n/g,
            '<br>\n',
        ),
    };
}
