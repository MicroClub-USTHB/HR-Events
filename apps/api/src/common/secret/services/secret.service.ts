import {
    createCipheriv,
    createDecipheriv,
    createHash,
    randomBytes,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SecretTamperedException } from '@common/secret/exceptions/secret.tampered.exception';
import type { ISecretConfig } from '@configs/secret.config';

@Injectable()
export class SecretService {
    private readonly key: Buffer;

    constructor(private readonly configService: ConfigService) {
        const config = this.configService.getOrThrow<ISecretConfig>('secret');
        // Derive exactly 32 bytes from SECRETS_ENCRYPTION_KEY
        this.key = createHash('sha256').update(config.encryptionKey).digest();
    }

    /**
     * Encrypts plaintext using AES-256-GCM.
     * Returns "ivHex:tagHex:cipherHex"
     */
    encrypt(plainText: string): string {
        const iv = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', this.key, iv);

        const encrypted = Buffer.concat([
            cipher.update(plainText, 'utf8'),
            cipher.final(),
        ]);
        const tag = cipher.getAuthTag();

        return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
    }

    /**
     * Decrypts ciphertext produced by encrypt().
     * Throws SecretTamperedException if tampered or invalid.
     */
    decrypt(payload: string): string {
        const parts = payload.split(':');
        if (parts.length !== 3) {
            throw new SecretTamperedException();
        }

        const [ivHex, tagHex, cipherHex] = parts;
        try {
            const iv = Buffer.from(ivHex, 'hex');
            const tag = Buffer.from(tagHex, 'hex');
            const encrypted = Buffer.from(cipherHex, 'hex');

            if (iv.length !== 12 || tag.length !== 16) {
                throw new SecretTamperedException();
            }

            const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
            decipher.setAuthTag(tag);

            const decrypted = Buffer.concat([
                decipher.update(encrypted),
                decipher.final(),
            ]);

            return decrypted.toString('utf8');
        } catch (error) {
            if (error instanceof SecretTamperedException) {
                throw error;
            }
            throw new SecretTamperedException();
        }
    }
}
