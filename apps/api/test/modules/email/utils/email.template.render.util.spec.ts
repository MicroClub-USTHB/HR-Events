import {
    allowedEmailVariables,
    escapeHtml,
    findUnknownEmailVariables,
    formatEmailEventDate,
    renderEmailTemplate,
} from '@modules/email/utils/email.template.render.util';
import type { IEmailTemplateVariables } from '@modules/email/interfaces/email.template.interface';

const variables: IEmailTemplateVariables = {
    name: 'Sam',
    eventName: 'Hack Night',
    eventDate: '2026-03-01',
    eventLocation: 'Room 1',
    personType: 'participant',
    teamName: 'Team A',
    qrCode: '[QR]',
};

describe('email template rendering', () => {
    it('allows the QR code for an acceptance only', () => {
        expect(allowedEmailVariables('accepted')).toContain('qrCode');
        expect(allowedEmailVariables('waitlisted')).not.toContain('qrCode');
        expect(allowedEmailVariables('rejected')).not.toContain('qrCode');
    });

    it('lists unknown variables once, trimmed, in order of use', () => {
        expect(
            findUnknownEmailVariables(
                ['Hi {{ name }} {{foo}}', '{{bar}} {{foo}} {{qrCode}}'],
                'rejected',
            ),
        ).toEqual(['foo', 'bar', 'qrCode']);
        expect(findUnknownEmailVariables(['{{qrCode}}'], 'accepted')).toEqual(
            [],
        );
    });

    it('treats an empty or spaced placeholder as unknown', () => {
        expect(findUnknownEmailVariables(['{{}} {{a b}}'], 'accepted')).toEqual(
            ['', 'a b'],
        );
    });

    it('prints the event date in Algiers time, even across midnight UTC', () => {
        expect(formatEmailEventDate(new Date('2026-03-01T23:30:00Z'))).toBe(
            '2 Mar 2026, 00:30',
        );
    });

    it('escapes html characters', () => {
        expect(escapeHtml(`<a href="x">&'</a>`)).toBe(
            '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;',
        );
    });

    it('fills every variable and escapes the inserted values of the body', () => {
        const result = renderEmailTemplate(
            {
                subject: 'In: {{eventName}}',
                body: 'Hi {{ name }}, {{teamName}}',
            },
            { ...variables, name: '<b>Sam</b>' },
        );

        expect(result).toEqual({
            subject: 'In: Hack Night',
            body: 'Hi &lt;b&gt;Sam&lt;/b&gt;, Team A',
        });
    });

    it('turns the plain-text body into html: its own markup escaped, line breaks kept', () => {
        const result = renderEmailTemplate(
            { subject: 's', body: 'Q&A <b>{{name}}</b>\r\nBye\n{{teamName}}' },
            { ...variables, name: "O'Brien" },
        );

        expect(result.body).toBe(
            'Q&amp;A &lt;b&gt;O&#39;Brien&lt;/b&gt;<br>\nBye<br>\nTeam A',
        );
    });

    it('keeps the subject free of line breaks and does not html-escape it', () => {
        const result = renderEmailTemplate(
            { subject: '{{eventName}}', body: 'x' },
            { ...variables, eventName: 'Q&A\r\nBcc: a@b.c' },
        );

        expect(result.subject).toBe('Q&A Bcc: a@b.c');
    });

    it('does not expand a value that itself looks like a variable', () => {
        const result = renderEmailTemplate(
            { subject: 's', body: '{{name}}' },
            { ...variables, name: '{{eventName}}' },
        );

        expect(result.body).toBe('{{eventName}}');
    });

    it('leaves an unknown token as it is', () => {
        expect(
            renderEmailTemplate(
                { subject: 's', body: '{{toString}} {{nope}}' },
                variables,
            ).body,
        ).toBe('{{toString}} {{nope}}');
    });
});
