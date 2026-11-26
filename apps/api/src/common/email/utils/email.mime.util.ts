import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { IEmailAttachment } from '@common/email/interfaces/email.interface';

export interface IMimeMessage {
    from: string;
    to: string;
    subject: string;
    html: string;
    attachments: IEmailAttachment[];
    messageId: string;
    date: Date;
    idempotencyKey?: string;
}

interface IMimePart {
    headers: string[];
    body: string;
}

const LineBreak = '\r\n';
const WordMaxBytes = 45;

/** Builds RFC 5322 / MIME messages (html body, inline cid images, attachments). */
@Injectable()
export class EmailMimeUtil {
    /** Folds base64 to 76-character lines as MIME requires. */
    private wrapBase64(content: Buffer): string {
        return (
            content
                .toString('base64')
                .match(/.{1,76}/g)
                ?.join(LineBreak) ?? ''
        );
    }

    /** Rejects header injection: a header value never carries a line break. */
    private clean(value: string): string {
        return value.replace(/[\r\n]+/g, ' ').trim();
    }

    /** RFC 2047 encoded words for a header that is not plain printable ASCII. */
    private encodeWords(value: string): string {
        if (/^[\x20-\x7e]*$/.test(value)) {
            return value;
        }
        const words: string[] = [];
        let chunk = '';
        for (const character of value) {
            if (
                Buffer.byteLength(chunk + character, 'utf8') > WordMaxBytes &&
                chunk
            ) {
                words.push(chunk);
                chunk = '';
            }
            chunk += character;
        }
        if (chunk) {
            words.push(chunk);
        }

        return words
            .map(
                word =>
                    `=?UTF-8?B?${Buffer.from(word, 'utf8').toString('base64')}?=`,
            )
            .join(' ');
    }

    private serialize(part: IMimePart): string {
        return `${part.headers.join(LineBreak)}${LineBreak}${LineBreak}${part.body}`;
    }

    private multipart(subtype: string, parts: IMimePart[]): IMimePart {
        const boundary = `=_${randomBytes(12).toString('hex')}`;
        const body = parts
            .map(part => `--${boundary}${LineBreak}${this.serialize(part)}`)
            .join(LineBreak);

        return {
            headers: [
                `Content-Type: multipart/${subtype}; boundary="${boundary}"`,
            ],
            body: `${body}${LineBreak}--${boundary}--`,
        };
    }

    private attachmentPart(attachment: IEmailAttachment): IMimePart {
        const content = Buffer.isBuffer(attachment.content)
            ? attachment.content
            : Buffer.from(attachment.content);
        const filename = this.clean(attachment.filename).replace(/"/g, "'");
        const type = attachment.contentType ?? 'application/octet-stream';
        const headers = [
            `Content-Type: ${this.clean(type)}; name="${filename}"`,
            'Content-Transfer-Encoding: base64',
        ];
        if (attachment.contentId) {
            headers.push(
                `Content-ID: <${this.clean(attachment.contentId)}>`,
                `Content-Disposition: inline; filename="${filename}"`,
            );
        } else {
            headers.push(
                `Content-Disposition: attachment; filename="${filename}"`,
            );
        }

        return { headers, body: this.wrapBase64(content) };
    }

    /** The bare `name@domain` of a `Name <name@domain>` or `name@domain` sender. */
    addressOf(sender: string): string {
        const angle = /<([^<>]+)>\s*$/.exec(sender);

        return (angle?.[1] ?? sender).trim();
    }

    domainOf(sender: string): string {
        return this.addressOf(sender).split('@').pop() ?? 'localhost';
    }

    build(message: IMimeMessage): string {
        const htmlPart: IMimePart = {
            headers: [
                'Content-Type: text/html; charset=utf-8',
                'Content-Transfer-Encoding: base64',
            ],
            body: this.wrapBase64(Buffer.from(message.html, 'utf8')),
        };
        const inline = message.attachments.filter(item => item.contentId);
        const files = message.attachments.filter(item => !item.contentId);

        const related = inline.length
            ? this.multipart('related', [
                  htmlPart,
                  ...inline.map(item => this.attachmentPart(item)),
              ])
            : htmlPart;
        const root = files.length
            ? this.multipart('mixed', [
                  related,
                  ...files.map(item => this.attachmentPart(item)),
              ])
            : related;

        const headers = [
            `From: ${this.encodeWords(this.clean(message.from))}`,
            `To: ${this.clean(message.to)}`,
            `Subject: ${this.encodeWords(this.clean(message.subject))}`,
            `Date: ${message.date.toUTCString()}`,
            `Message-ID: ${message.messageId}`,
            'MIME-Version: 1.0',
        ];
        if (message.idempotencyKey) {
            headers.push(
                `X-Idempotency-Key: ${this.clean(message.idempotencyKey)}`,
            );
        }

        return `${headers.join(LineBreak)}${LineBreak}${this.serialize(root)}`;
    }
}
