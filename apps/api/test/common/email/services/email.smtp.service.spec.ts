import type { ConfigService } from '@nestjs/config';
import { EmailSmtpService } from '@common/email/services/email.smtp.service';
import { EmailMimeUtil } from '@common/email/utils/email.mime.util';
import type { IEmailConfig } from '@configs/email.config';
import { FakeSmtpServer } from '@testint/support/fake-smtp.server';

type ISmtpSettings = NonNullable<IEmailConfig['smtp']>;

function build(
    port: number,
    smtp: Partial<ISmtpSettings> = {},
    from = 'microclub <noreply@bortocall.com>',
): EmailSmtpService {
    const config: IEmailConfig = {
        provider: 'smtp',
        from,
        smtp: {
            host: '127.0.0.1',
            port,
            tls: 'none',
            timeoutMs: 3000,
            ...smtp,
        },
    };

    return new EmailSmtpService(
        { getOrThrow: () => config } as unknown as ConfigService,
        new EmailMimeUtil(),
    );
}

const options = {
    to: 'person@example.com',
    subject: 'You are in',
    html: '<p>Hi</p>',
};

function headerOf(data: string, name: string): string | undefined {
    const head = data.split('\r\n\r\n')[0] ?? '';
    const unfolded = head.replace(/\r\n[ \t]+/g, ' ');

    return unfolded
        .split('\r\n')
        .find(line => line.toLowerCase().startsWith(`${name.toLowerCase()}:`))
        ?.slice(name.length + 1)
        .trim();
}

function decodeBody(data: string): string {
    const body = data.split('\r\n\r\n').slice(1).join('\r\n\r\n');

    return Buffer.from(body.replace(/\r\n/g, ''), 'base64').toString('utf8');
}

describe('EmailSmtpService', () => {
    let server: FakeSmtpServer;

    afterEach(async () => {
        await server.stop();
    });

    async function start(
        ...args: ConstructorParameters<typeof FakeSmtpServer>
    ): Promise<number> {
        server = new FakeSmtpServer(...args);

        return server.start();
    }

    it('delivers a message with the envelope, headers and html body', async () => {
        const port = await start();

        const result = await build(port).send(options);

        expect(result.success).toBe(true);
        expect(result.messageId).toMatch(/^<[\w-]+@bortocall\.com>$/);
        const [message] = server.messages;
        expect(message?.from).toBe('noreply@bortocall.com');
        expect(message?.rcpt).toEqual(['person@example.com']);
        const data = message?.data ?? '';
        expect(headerOf(data, 'From')).toBe(
            'microclub <noreply@bortocall.com>',
        );
        expect(headerOf(data, 'To')).toBe('person@example.com');
        expect(headerOf(data, 'Subject')).toBe('You are in');
        expect(headerOf(data, 'Message-ID')).toBe(result.messageId);
        expect(headerOf(data, 'Content-Type')).toContain('text/html');
        expect(decodeBody(data)).toBe('<p>Hi</p>');
    });

    it('keeps html lines that start with a dot intact', async () => {
        const port = await start();
        const html = '<p>a</p>\r\n.hidden\r\n..double\r\n<p>b</p>';

        await build(port).send({ ...options, html });

        expect(decodeBody(server.messages[0]?.data ?? '')).toBe(html);
    });

    it('encodes a non-ASCII subject as an RFC 2047 word', async () => {
        const port = await start();

        await build(port).send({
            ...options,
            subject: 'Bienvenue à l’événement ✓',
        });

        const subject =
            headerOf(server.messages[0]?.data ?? '', 'Subject') ?? '';
        const word = /^=\?UTF-8\?B\?(.+)\?=$/.exec(subject);
        expect(word).not.toBeNull();
        expect(Buffer.from(word?.[1] ?? '', 'base64').toString('utf8')).toBe(
            'Bienvenue à l’événement ✓',
        );
    });

    it('sends the idempotency key as a header', async () => {
        const port = await start();

        await build(port).send({ ...options, idempotencyKey: 'send-42' });

        expect(
            headerOf(server.messages[0]?.data ?? '', 'X-Idempotency-Key'),
        ).toBe('send-42');
    });

    it('sends inline cid images and file attachments as base64 parts', async () => {
        const port = await start();

        await build(port).send({
            ...options,
            html: '<img src="cid:qr">',
            attachments: [
                {
                    filename: 'qr.png',
                    content: Buffer.from('PNGDATA'),
                    contentType: 'image/png',
                    contentId: 'qr',
                },
                { filename: 'note.txt', content: 'plain text' },
            ],
        });

        const data = server.messages[0]?.data ?? '';
        expect(headerOf(data, 'Content-Type')).toContain('multipart/mixed');
        expect(data).toContain('multipart/related');
        expect(data).toContain('Content-ID: <qr>');
        expect(data).toContain(
            'Content-Disposition: inline; filename="qr.png"',
        );
        expect(data).toContain(
            `Content-Disposition: attachment; filename="note.txt"`,
        );
        expect(data).toContain(Buffer.from('PNGDATA').toString('base64'));
        expect(data).toContain(Buffer.from('plain text').toString('base64'));
    });

    it('upgrades with STARTTLS before sending credentials and authenticates', async () => {
        const port = await start({
            starttls: true,
            auth: { user: 'mailer', password: 's3cret' },
        });

        await build(port, {
            tls: 'starttls',
            user: 'mailer',
            password: 's3cret',
            rejectUnauthorized: false,
        }).send(options);

        const [message] = server.messages;
        expect(message?.tls).toBe(true);
        expect(message?.authenticatedAs).toBe('mailer');
        const authIndex = server.commands.findIndex((command: string) =>
            command.startsWith('AUTH'),
        );
        const startTlsIndex = server.commands.indexOf('STARTTLS');
        expect(startTlsIndex).toBeGreaterThan(-1);
        expect(authIndex).toBeGreaterThan(startTlsIndex);
    });

    it('refuses to continue when STARTTLS is required but not offered', async () => {
        const port = await start();

        await expect(
            build(port, { tls: 'starttls' }).send(options),
        ).rejects.toThrow('SMTP server does not offer STARTTLS');
        expect(server.messages).toHaveLength(0);
    });

    it('reports a rejected login without leaking the password', async () => {
        const port = await start({
            auth: { user: 'mailer', password: 's3cret' },
        });

        const failure = build(port, {
            user: 'mailer',
            password: 'wrong-password',
        }).send(options);

        await expect(failure).rejects.toThrow('SMTP AUTH failed (535)');
        await failure.catch((error: Error) => {
            expect(error.message).not.toContain('wrong-password');
        });
    });

    it('reports a rejected recipient with the code only, never the address', async () => {
        const port = await start({ rcptCode: 550 });

        const failure = build(port).send(options);

        await expect(failure).rejects.toThrow('SMTP RCPT failed (550)');
        await failure.catch((error: Error) => {
            expect(error.message).not.toContain('person@example.com');
        });
    });

    it('reports a refused connection', async () => {
        const port = await start();
        await server.stop();

        await expect(build(port).send(options)).rejects.toThrow(
            /SMTP connection failed: ECONNREFUSED/,
        );
        server = new FakeSmtpServer();
    });
});
