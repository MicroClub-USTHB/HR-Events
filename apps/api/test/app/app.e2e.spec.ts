import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

describe('App (boot, no database connection)', () => {
    let app: INestApplication;

    beforeAll(async () => {
        process.env.DATABASE_URL = 'postgres://test:test@127.0.0.1:5999/test';
        process.env.SESSION_SECRET =
            'test_session_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('refuses a staff route without a session in the error envelope', async () => {
        const response = await request(app.getHttpServer()).get(
            '/v1/staff/event/list',
        );

        expect(response.status).toBe(401);
        expect(response.body).toMatchObject({
            statusCode: 50001,
            statusCodeKey: 'unauthorized',
            module: 'app',
        });
    });

    it('maps an unknown route through the http filter', async () => {
        const response = await request(app.getHttpServer()).get('/nope');

        expect(response.status).toBe(404);
        expect(response.body.statusCodeKey).toBe('http');
    });

    it('refuses /v1/staff/auth/me without a session cookie', async () => {
        const response = await request(app.getHttpServer()).get(
            '/v1/staff/auth/me',
        );

        expect(response.status).toBe(401);
        expect(response.body).toMatchObject({
            statusCode: 50001,
            statusCodeKey: 'unauthorized',
            module: 'app',
        });
    });

    it('allows /v1/staff/auth/logout unconditionally and returns 204', async () => {
        const response = await request(app.getHttpServer()).post(
            '/v1/staff/auth/logout',
        );

        expect(response.status).toBe(204);
        expect(response.headers['set-cookie']).toBeDefined();
    });

    it('redirects /v1/public/auth/login to MCID and sets hr_oauth_state cookie', async () => {
        const response = await request(app.getHttpServer()).get(
            '/v1/public/auth/login',
        );

        expect(response.status).toBe(302);
        expect(response.headers.location).toContain('/api/auth/sso/authorize');
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringContaining('hr_oauth_state='),
            ]),
        );
    });
});
