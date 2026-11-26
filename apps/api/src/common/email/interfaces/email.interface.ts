export interface IEmailAttachment {
    filename: string;
    content: string | Buffer;
    contentType?: string;
    /** Content-ID that links an inline attachment to its `<img src="cid:...">`. */
    contentId?: string;
}

export interface IEmailSendOptions {
    to: string;
    subject: string;
    html: string;
    attachments?: IEmailAttachment[];
    idempotencyKey?: string;
}

export interface IEmailSendResult {
    success: boolean;
    messageId?: string;
}

export interface IEmailSender {
    send(options: IEmailSendOptions): Promise<IEmailSendResult>;
}

export const EMAIL_SENDER_TOKEN = Symbol('IEmailSender');
