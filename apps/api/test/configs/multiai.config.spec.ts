import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import multiaiConfig from '@configs/multiai.config';

describe('multiai.config', () => {
    const saved = { ...process.env };

    beforeEach(() => {
        process.env.NODE_ENV = 'development';
        process.env.DATABASE_URL = 'postgres://x';
        delete process.env.MULTIAI_BASE_URL;
        delete process.env.MULTIAI_SERVICE_KEY;
    });

    afterEach(() => {
        process.env = { ...saved };
    });

    it('is disabled when the URL and key are unset', () => {
        const config = multiaiConfig();
        expect(config.enabled).toBe(false);
        expect(config.baseUrl).toBeUndefined();
    });

    it('is disabled when only one of the two is set', () => {
        process.env.MULTIAI_BASE_URL = 'http://localhost:8000';
        expect(multiaiConfig().enabled).toBe(false);
    });

    it('is enabled and strips a trailing slash when both are set', () => {
        process.env.MULTIAI_BASE_URL = 'http://localhost:8000/';
        process.env.MULTIAI_SERVICE_KEY = 'k';
        expect(multiaiConfig()).toEqual({
            enabled: true,
            baseUrl: 'http://localhost:8000',
            serviceKey: 'k',
            timeoutMs: 10000,
        });
    });
});
