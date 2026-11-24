import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';
import { TLSSocket } from 'node:tls';
import { SmtpTestCert, SmtpTestKey } from '@testint/support/smtp-test-cert';

export interface IFakeSmtpMessage {
    from: string;
    rcpt: string[];
    data: string;
    tls: boolean;
    authenticatedAs: string | null;
}

interface IFakeSmtpOptions {
    /** Advertise STARTTLS and accept the upgrade. */
    starttls?: boolean;
    /** Require AUTH PLAIN with these credentials before MAIL FROM. */
    auth?: { user: string; password: string };
    /** Answer RCPT TO with this code instead of 250. */
    rcptCode?: number;
}

/** Minimal in-process SMTP server: enough of RFC 5321 to receive one message. */
export class FakeSmtpServer {
    readonly messages: IFakeSmtpMessage[] = [];
    readonly commands: string[] = [];
    private readonly server: Server;

    constructor(private readonly options: IFakeSmtpOptions = {}) {
        this.server = createServer(socket => this.handle(socket));
    }

    async start(): Promise<number> {
        await new Promise<void>(resolve =>
            this.server.listen(0, '127.0.0.1', resolve),
        );
        const address = this.server.address();

        return typeof address === 'object' && address ? address.port : 0;
    }

    async stop(): Promise<void> {
        await new Promise<void>(resolve => this.server.close(() => resolve()));
    }

    private handle(initial: Socket): void {
        let socket: Socket = initial;
        let tls = false;
        let buffer = '';
        let from = '';
        let rcpt: string[] = [];
        let authenticatedAs: string | null = null;
        let inData = false;
        let data = '';

        const reply = (line: string): void => {
            socket.write(`${line}\r\n`);
        };
        const attach = (target: Socket): void => {
            target.setEncoding('utf8');
            target.on('data', (chunk: string) => {
                buffer += chunk;
                this.drain();
            });
            target.on('error', () => undefined);
        };
        const lineLoop = (): void => {
            for (;;) {
                if (inData) {
                    const end = buffer.indexOf('\r\n.\r\n');
                    if (end === -1) {
                        return;
                    }
                    data = buffer.slice(0, end);
                    buffer = buffer.slice(end + 5);
                    inData = false;
                    this.messages.push({
                        from,
                        rcpt,
                        data: data.replace(/\r\n\.\./g, '\r\n.'),
                        tls,
                        authenticatedAs,
                    });
                    from = '';
                    rcpt = [];
                    reply('250 2.0.0 queued as FAKE-1');
                    continue;
                }
                const newline = buffer.indexOf('\r\n');
                if (newline === -1) {
                    return;
                }
                const line = buffer.slice(0, newline);
                buffer = buffer.slice(newline + 2);
                this.commands.push(line);
                const upper = line.toUpperCase();
                if (upper.startsWith('EHLO')) {
                    const lines = ['250-fake.local', '250-8BITMIME'];
                    if (this.options.starttls && !tls) {
                        lines.push('250-STARTTLS');
                    }
                    if (this.options.auth && (tls || !this.options.starttls)) {
                        lines.push('250-AUTH PLAIN LOGIN');
                    }
                    lines.push('250 SIZE 10485760');
                    lines.forEach(reply);
                } else if (upper === 'STARTTLS') {
                    reply('220 2.0.0 Ready to start TLS');
                    const secure = new TLSSocket(socket, {
                        isServer: true,
                        key: SmtpTestKey,
                        cert: SmtpTestCert,
                    });
                    socket = secure;
                    tls = true;
                    buffer = '';
                    attach(secure);
                    return;
                } else if (upper.startsWith('AUTH PLAIN')) {
                    const expected = this.options.auth;
                    const decoded = Buffer.from(
                        line.slice('AUTH PLAIN '.length),
                        'base64',
                    ).toString('utf8');
                    if (
                        expected &&
                        decoded === `\0${expected.user}\0${expected.password}`
                    ) {
                        authenticatedAs = expected.user;
                        reply('235 2.7.0 Authentication successful');
                    } else {
                        reply('535 5.7.8 Authentication credentials invalid');
                    }
                } else if (upper.startsWith('MAIL FROM:')) {
                    if (this.options.auth && !authenticatedAs) {
                        reply('530 5.7.0 Authentication required');
                    } else {
                        from = line
                            .slice('MAIL FROM:'.length)
                            .replace(/[<>]/g, '');
                        reply('250 2.1.0 OK');
                    }
                } else if (upper.startsWith('RCPT TO:')) {
                    if (this.options.rcptCode) {
                        reply(
                            `${this.options.rcptCode} 5.1.1 mailbox unavailable`,
                        );
                    } else {
                        rcpt.push(
                            line.slice('RCPT TO:'.length).replace(/[<>]/g, ''),
                        );
                        reply('250 2.1.5 OK');
                    }
                } else if (upper === 'DATA') {
                    inData = true;
                    reply('354 End data with <CR><LF>.<CR><LF>');
                } else if (upper === 'QUIT') {
                    reply('221 2.0.0 Bye');
                    socket.end();
                    return;
                } else {
                    reply('502 5.5.2 Command not recognized');
                }
            }
        };

        this.drain = lineLoop;
        socket.setEncoding('utf8');
        socket.on('data', (chunk: string) => {
            buffer += chunk;
            this.drain();
        });
        socket.on('error', () => undefined);
        reply('220 fake.local ESMTP ready');
    }

    private drain: () => void = () => undefined;
}
