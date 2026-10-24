import type { ConfigService } from '@nestjs/config';
import { SecretTamperedException } from '@common/secret/exceptions/secret.tampered.exception';
import { SecretService } from '@common/secret/services/secret.service';

describe('SecretService', () => {
    let service: SecretService;

    beforeEach(() => {
        const mockConfigService = {
            getOrThrow: vi.fn().mockReturnValue({
                encryptionKey:
                    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
            }),
        } as unknown as ConfigService;

        service = new SecretService(mockConfigService);
    });

    it('encrypts and decrypts back to original text', () => {
        const secret = 'whsec_secret_key_12345';
        const encrypted = service.encrypt(secret);

        expect(encrypted).not.toBe(secret);
        expect(encrypted.split(':')).toHaveLength(3);

        const decrypted = service.decrypt(encrypted);
        expect(decrypted).toBe(secret);
    });

    it('uses different nonces for consecutive encryptions of the same text', () => {
        const secret = 'my_webhook_secret';
        const enc1 = service.encrypt(secret);
        const enc2 = service.encrypt(secret);

        expect(enc1).not.toBe(enc2);
        expect(service.decrypt(enc1)).toBe(secret);
        expect(service.decrypt(enc2)).toBe(secret);
    });

    it('throws SecretTamperedException when ciphertext is tampered', () => {
        const encrypted = service.encrypt('payload');
        const [iv, tag, cipher] = encrypted.split(':');
        const tamperedCipher =
            cipher.slice(0, -2) + (cipher.slice(-2) === 'aa' ? 'bb' : 'aa');
        const tampered = `${iv}:${tag}:${tamperedCipher}`;

        expect(() => service.decrypt(tampered)).toThrow(
            SecretTamperedException,
        );
    });

    it('throws SecretTamperedException when payload structure is invalid', () => {
        expect(() => service.decrypt('invalid_string')).toThrow(
            SecretTamperedException,
        );
        expect(() => service.decrypt('a:b')).toThrow(SecretTamperedException);
    });
});
