import { randomUUID } from 'node:crypto';
import { connect as netConnect, isIP } from 'node:net';
import type { Socket } from 'node:net';
import { connect as tlsConnect } from 'node:tls';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
    IEmailSender,
    IEmailSendOptions,
    IEmailSendResult,
} from '@common/email/interfaces/email.interface';
import type {
    ISmtpReply,
    ISmtpSession,
} from '@common/email/interfaces/email.smtp.interface';
import { EmailMimeUtil } from '@common/email/utils/email.mime.util';
import type { IEmailConfig } from '@configs/email.config';

type ISmtpSettings = NonNullable<IEmailConfig['smtp']>;

const LineBreak = '\r\n';

/**
 * Sends mail over SMTP with Node built-ins only (no new dependency): implicit
 * TLS or STARTTLS, AUTH PLAIN/LOGIN, one message per connection. Failures throw
 * a message with the stage and reply code only: the send domain stores it as
 * `last_error`, so it never carries the recipient, the server's text or the password.
 */
@Injectable()
export class EmailSmtpService implements IEmailSender {
    constructor(
        private readonly configService: ConfigService,
        private readonly emailMimeUtil: EmailMimeUtil,
    ) {}

    // Read lazily: the sender is built for every provider, but only used for smtp.
    private get settings(): { from: string; smtp: ISmtpSettings } {
        const { from, smtp } =
            this.configService.getOrThrow<IEmailConfig>('email');
        if (!smtp || !from) {
            throw new Error(
                'EMAIL_PROVIDER=smtp needs EMAIL_SMTP_HOST and EMAIL_FROM',
            );
        }

        return { from, smtp };
    }

    private abort(session: ISmtpSession, error: Error): void {
        session.failure ??= error;
        session.waiter?.reject(session.failure);
        session.waiter = null;
    }

    /** Resolves the waiting reader once a complete (possibly multi-line) reply is buffered. */
    private flush(session: ISmtpSession): void {
        if (!session.waiter) {
            return;
        }
        const lines = session.buffer.split(LineBreak);
        const last = lines.length - 1;
        for (let index = 0; index < last; index++) {
            if (/^\d{3}( |$)/.test(lines[index] ?? '')) {
                const replyLines = lines.slice(0, index + 1);
                session.buffer = lines.slice(index + 1).join(LineBreak);
                const { resolve } = session.waiter;
                session.waiter = null;
                resolve({
                    code: Number(replyLines[index]?.slice(0, 3)),
                    lines: replyLines.map(line => line.slice(4)),
                });

                return;
            }
        }
    }

    private attach(session: ISmtpSession, socket: Socket): void {
        socket.setEncoding('utf8');
        socket.on('data', (chunk: string) => {
            session.buffer += chunk;
            this.flush(session);
        });
        socket.on('error', error => this.abort(session, error));
        socket.on('close', () =>
            this.abort(session, new Error('SMTP connection closed')),
        );
    }

    private readReply(session: ISmtpSession): Promise<ISmtpReply> {
        if (session.failure) {
            return Promise.reject(session.failure);
        }

        return new Promise((resolve, reject) => {
            session.waiter = { resolve, reject };
            this.flush(session);
        });
    }

    private async command(
        session: ISmtpSession,
        line: string,
        expected: number[],
        stage: string,
    ): Promise<ISmtpReply> {
        session.socket.write(`${line}${LineBreak}`);
        const reply = await this.readReply(session);
        if (!expected.includes(reply.code)) {
            throw new Error(`SMTP ${stage} failed (${reply.code})`);
        }

        return reply;
    }

    private async open(smtp: ISmtpSettings): Promise<ISmtpSession> {
        const rejectUnauthorized = smtp.rejectUnauthorized ?? true;
        const implicit = smtp.tls === 'tls';
        const socket = implicit
            ? tlsConnect({
                  host: smtp.host,
                  port: smtp.port,
                  servername: isIP(smtp.host) ? undefined : smtp.host,
                  rejectUnauthorized,
              })
            : netConnect({ host: smtp.host, port: smtp.port });
        socket.setTimeout(smtp.timeoutMs, () => {
            socket.destroy(new Error('SMTP timeout'));
        });
        const session: ISmtpSession = {
            socket,
            buffer: '',
            failure: null,
            waiter: null,
        };
        this.attach(session, socket);
        try {
            await new Promise<void>((resolve, reject) => {
                socket.once(implicit ? 'secureConnect' : 'connect', resolve);
                socket.once('error', reject);
            });
        } catch (error) {
            const code = (error as { code?: string }).code;
            throw new Error(
                `SMTP connection failed: ${code ?? (error as Error).message}`,
            );
        }

        return session;
    }

    private async upgrade(
        session: ISmtpSession,
        smtp: ISmtpSettings,
    ): Promise<void> {
        session.socket.removeAllListeners('data');
        const secure = tlsConnect({
            socket: session.socket,
            servername: isIP(smtp.host) ? undefined : smtp.host,
            rejectUnauthorized: smtp.rejectUnauthorized ?? true,
        });
        try {
            await new Promise<void>((resolve, reject) => {
                secure.once('secureConnect', resolve);
                secure.once('error', reject);
            });
        } catch (error) {
            const code = (error as { code?: string }).code;
            throw new Error(
                `SMTP STARTTLS failed: ${code ?? (error as Error).message}`,
            );
        }
        secure.setTimeout(smtp.timeoutMs, () => {
            secure.destroy(new Error('SMTP timeout'));
        });
        session.socket = secure;
        this.attach(session, secure);
    }

    private async authenticate(
        session: ISmtpSession,
        capabilities: string[],
        user: string,
        password: string,
    ): Promise<void> {
        const mechanisms =
            capabilities
                .find(line => /^AUTH[ =]/i.test(line))
                ?.slice(5)
                .toUpperCase()
                .split(/[ ]+/) ?? [];
        const encode = (value: string): string =>
            Buffer.from(value, 'utf8').toString('base64');
        if (mechanisms.includes('PLAIN')) {
            await this.command(
                session,
                `AUTH PLAIN ${encode(`\0${user}\0${password}`)}`,
                [235],
                'AUTH',
            );
        } else if (mechanisms.includes('LOGIN')) {
            await this.command(session, 'AUTH LOGIN', [334], 'AUTH');
            await this.command(session, encode(user), [334], 'AUTH');
            await this.command(session, encode(password), [235], 'AUTH');
        } else {
            throw new Error('SMTP server offers no supported AUTH mechanism');
        }
    }

    private async deliver(
        session: ISmtpSession,
        smtp: ISmtpSettings,
        envelope: { from: string; to: string; raw: string },
    ): Promise<void> {
        const greeting = await this.readReply(session);
        if (greeting.code !== 220) {
            throw new Error(`SMTP greeting failed (${greeting.code})`);
        }

        let hello = await this.command(
            session,
            'EHLO localhost',
            [250],
            'EHLO',
        );
        if (smtp.tls === 'starttls') {
            if (!hello.lines.some(line => /^STARTTLS$/i.test(line))) {
                throw new Error('SMTP server does not offer STARTTLS');
            }
            await this.command(session, 'STARTTLS', [220], 'STARTTLS');
            await this.upgrade(session, smtp);
            hello = await this.command(
                session,
                'EHLO localhost',
                [250],
                'EHLO',
            );
        }
        if (smtp.user && smtp.password) {
            await this.authenticate(
                session,
                hello.lines,
                smtp.user,
                smtp.password,
            );
        }

        await this.command(
            session,
            `MAIL FROM:<${envelope.from}>`,
            [250],
            'MAIL',
        );
        await this.command(
            session,
            `RCPT TO:<${envelope.to}>`,
            [250, 251],
            'RCPT',
        );
        await this.command(session, 'DATA', [354], 'DATA');
        const stuffed = envelope.raw.replace(/(^|\r\n)\./g, '$1..');
        await this.command(session, `${stuffed}${LineBreak}.`, [250], 'DATA');
        session.socket.write(`QUIT${LineBreak}`);
    }

    async send(options: IEmailSendOptions): Promise<IEmailSendResult> {
        const { from, smtp } = this.settings;
        const messageId = `<${randomUUID()}@${this.emailMimeUtil.domainOf(from)}>`;
        const raw = this.emailMimeUtil.build({
            from,
            to: options.to,
            subject: options.subject,
            html: options.html,
            attachments: options.attachments ?? [],
            messageId,
            date: new Date(),
            idempotencyKey: options.idempotencyKey,
        });

        const session = await this.open(smtp);
        try {
            await this.deliver(session, smtp, {
                from: this.emailMimeUtil.addressOf(from),
                to: options.to.replace(/[\r\n<>]/g, ''),
                raw,
            });
        } finally {
            session.socket.destroy();
        }

        return { success: true, messageId };
    }
}
