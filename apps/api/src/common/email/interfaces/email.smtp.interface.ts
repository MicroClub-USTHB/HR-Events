import type { Socket } from 'node:net';

export interface ISmtpReply {
    code: number;
    lines: string[];
}

/** One live SMTP connection: the socket, unread bytes and the reader waiting for a reply. */
export interface ISmtpSession {
    socket: Socket;
    buffer: string;
    failure: Error | null;
    waiter: {
        resolve: (reply: ISmtpReply) => void;
        reject: (error: Error) => void;
    } | null;
}
