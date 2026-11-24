import { EmailMimeUtil } from '@common/email/utils/email.mime.util';

const util = new EmailMimeUtil();

const base = {
    from: 'microclub <noreply@bortocall.com>',
    to: 'person@example.com',
    subject: 'You are in',
    html: '<p>Hi</p>',
    attachments: [],
    messageId: '<id-1@bortocall.com>',
    date: new Date('2026-11-24T10:00:00.000Z'),
};

function header(message: string, name: string): string | undefined {
    const head = message.split('\r\n\r\n')[0] ?? '';

    return head
        .replace(/\r\n[ \t]+/g, ' ')
        .split('\r\n')
        .find(line => line.toLowerCase().startsWith(`${name.toLowerCase()}:`))
        ?.slice(name.length + 1)
        .trim();
}

describe('EmailMimeUtil', () => {
    describe('addressOf / domainOf', () => {
        it('extracts the address from a named sender', () => {
            expect(util.addressOf('microclub <noreply@bortocall.com>')).toBe(
                'noreply@bortocall.com',
            );
            expect(util.domainOf('microclub <noreply@bortocall.com>')).toBe(
                'bortocall.com',
            );
        });

        it('accepts a bare address', () => {
            expect(util.addressOf('noreply@bortocall.com')).toBe(
                'noreply@bortocall.com',
            );
        });
    });

    describe('build', () => {
        it('writes the standard headers and a base64 html body', () => {
            const message = util.build(base);

            expect(header(message, 'MIME-Version')).toBe('1.0');
            expect(header(message, 'Date')).toBe(
                'Tue, 24 Nov 2026 10:00:00 GMT',
            );
            expect(header(message, 'Content-Transfer-Encoding')).toBe('base64');
            expect(message).toContain(
                Buffer.from('<p>Hi</p>').toString('base64'),
            );
            expect(message.includes('\n') && !message.includes('\r\n')).toBe(
                false,
            );
        });

        it('wraps long bodies at 76 characters', () => {
            const message = util.build({ ...base, html: 'x'.repeat(5000) });
            const lines = message
                .split('\r\n\r\n')
                .slice(1)
                .join('')
                .split('\r\n');

            expect(lines.every(line => line.length <= 76)).toBe(true);
        });

        it('strips line breaks so a header value cannot inject another header', () => {
            const message = util.build({
                ...base,
                subject: 'Hi\r\nBcc: attacker@example.com',
                to: 'person@example.com\r\nBcc: attacker@example.com',
            });
            const head = message.split('\r\n\r\n')[0] ?? '';

            expect(
                head.split('\r\n').some(line => line.startsWith('Bcc:')),
            ).toBe(false);
        });

        it('adds the idempotency header only when a key is given', () => {
            expect(
                header(util.build(base), 'X-Idempotency-Key'),
            ).toBeUndefined();
            expect(
                header(
                    util.build({ ...base, idempotencyKey: 'send-1' }),
                    'X-Idempotency-Key',
                ),
            ).toBe('send-1');
        });

        it('nests inline images in multipart/related and files in multipart/mixed', () => {
            const message = util.build({
                ...base,
                attachments: [
                    {
                        filename: 'qr.png',
                        content: Buffer.from('PNG'),
                        contentType: 'image/png',
                        contentId: 'qr',
                    },
                    { filename: 'a.pdf', content: Buffer.from('PDF') },
                ],
            });

            expect(header(message, 'Content-Type')).toContain(
                'multipart/mixed',
            );
            expect(message).toContain('multipart/related');
            expect(message).toContain('Content-ID: <qr>');
            expect(message).toContain(
                'Content-Type: application/octet-stream; name="a.pdf"',
            );
        });

        it('uses multipart/related at the top when there are only inline images', () => {
            const message = util.build({
                ...base,
                attachments: [
                    {
                        filename: 'qr.png',
                        content: Buffer.from('PNG'),
                        contentId: 'qr',
                    },
                ],
            });

            expect(header(message, 'Content-Type')).toContain(
                'multipart/related',
            );
            expect(message).not.toContain('multipart/mixed');
        });

        it('splits a long non-ASCII subject into several encoded words', () => {
            const subject = 'é'.repeat(60);
            const encoded =
                header(util.build({ ...base, subject }), 'Subject') ?? '';
            const words = encoded.split(' ');

            expect(words.length).toBeGreaterThan(1);
            expect(
                words
                    .map(word =>
                        Buffer.from(
                            /^=\?UTF-8\?B\?(.+)\?=$/.exec(word)?.[1] ?? '',
                            'base64',
                        ).toString('utf8'),
                    )
                    .join(''),
            ).toBe(subject);
        });
    });
});
