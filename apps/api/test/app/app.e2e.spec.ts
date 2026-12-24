import { createHmac } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupSwagger } from '@configs/swagger.config';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';
import { SecretService } from '@common/secret/services/secret.service';
import { WorkerService } from '@common/worker/services/worker.service';
import { CheckinHttpService } from '@modules/checkin/services/checkin.http.service';

describe('App (boot, no database connection)', () => {
    let app: INestApplication;
    let fakeMcid: FakeMcidServer;
    const sessionSecret =
        'test_session_secret_0123456789abcdef0123456789abcdef';

    const makeSessionCookie = (payload: {
        discordId: string;
        expiresAt: number;
        cachedCheckinGrant?: boolean;
    }) => {
        const json = JSON.stringify(payload);
        const encoded = Buffer.from(json, 'utf8').toString('base64url');
        const sig = createHmac('sha256', sessionSecret)
            .update(encoded)
            .digest('hex');
        return `hr_session=${encoded}.${sig}`;
    };

    beforeAll(async () => {
        fakeMcid = new FakeMcidServer();
        const fakeMcidUrl = await fakeMcid.start();

        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgres://test:test@127.0.0.1:5999/test';
        process.env.SESSION_SECRET = sessionSecret;
        process.env.MCID_BASE_URL = fakeMcidUrl;
        process.env.MCID_API_KEY = 'test_mcid_api_key';

        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        setupSwagger(app, 'development');
        await app.init();
    });

    afterAll(async () => {
        await app.close();
        await fakeMcid.stop();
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

    it('documents every registered route with its response and auth metadata', async () => {
        const response = await request(app.getHttpServer())
            .get('/openapi.json')
            .expect(200);
        const paths = response.body.paths as Record<
            string,
            Record<
                string,
                {
                    responses: Record<
                        string,
                        { content?: Record<string, unknown> }
                    >;
                    security?: Array<Record<string, string[]>>;
                    description?: string;
                }
            >
        >;
        const operations = Object.values(paths).flatMap(path =>
            Object.values(path),
        );

        expect(Object.keys(paths)).toHaveLength(98);
        expect(paths['/v1/staff/team/approve/{id}']).toHaveProperty('post');
        expect(paths['/v1/staff/person/summary']).toHaveProperty('get');
        expect(paths['/v1/public/form/get/{slug}']).toHaveProperty('get');
        expect(paths['/v1/public/submission/submit/{slug}']).toHaveProperty(
            'post',
        );
        expect(paths['/v1/staff/submission/status/{formId}']).toHaveProperty(
            'get',
        );
        expect(paths['/v1/staff/submission/pull/{formId}']).toHaveProperty(
            'post',
        );
        expect(
            paths['/v1/staff/submission/import-csv/{formId}'],
        ).toHaveProperty('post');
        expect(paths['/v1/staff/form/list']).toHaveProperty('get');
        expect(paths['/v1/staff/form/open/{id}']).toHaveProperty('post');
        expect(paths['/v1/staff/workflow/list']).toHaveProperty('get');
        expect(
            paths['/v1/staff/workflow/history/{eventPersonId}'],
        ).toHaveProperty('get');
        expect(paths['/v1/staff/person/list']).toHaveProperty('get');
        expect(paths['/v1/staff/person/mismatch/list']).toHaveProperty('get');
        expect(paths['/v1/staff/person/mismatch/dismiss/{id}']).toHaveProperty(
            'put',
        );
        expect(paths['/v1/staff/person/mismatch/resolve/{id}']).toHaveProperty(
            'put',
        );
        expect(paths['/v1/staff/person/get/{eventPersonId}']).toHaveProperty(
            'get',
        );
        expect(paths['/v1/staff/person/update/{eventPersonId}']).toHaveProperty(
            'put',
        );
        expect(
            paths['/v1/staff/person/assign-team/{eventPersonId}'],
        ).toHaveProperty('put');
        expect(paths['/v1/staff/discord/get/{eventId}']).toHaveProperty('get');
        expect(paths['/v1/staff/discord-layout/list']).toHaveProperty('get');
        expect(paths['/v1/staff/email/preview']).toHaveProperty('post');
        expect(paths['/v1/staff/email/send']).toHaveProperty('post');
        expect(paths['/v1/staff/email/list']).toHaveProperty('get');
        expect(paths['/v1/staff/email/resend/{id}']).toHaveProperty('post');
        expect(paths['/v1/staff/email/resend-failed']).toHaveProperty('post');
        expect(paths['/v1/public/auth/callback']).toHaveProperty('get');
        expect(paths['/v1/staff/auth/me'].get.responses['200']).toBeDefined();
        expect(paths['/v1/staff/auth/me'].get.security).toEqual([
            { hr_session: [] },
        ]);
        expect(paths['/v1/public/auth/login'].get.security).toBeUndefined();
        expect(paths['/v1/staff/submission/list'].get.description).toContain(
            'events.responses.read',
        );
        expect(
            paths['/v1/staff/discord/link/{eventId}'].put.responses,
        ).toHaveProperty('400');
        expect(operations.every(operation => operation.responses.default)).toBe(
            true,
        );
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

    it('allows a staff route when member holds required permission (200)', async () => {
        const cookie = makeSessionCookie({
            discordId: 'allowed_user_1',
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
        });

        const response = await request(app.getHttpServer())
            .get('/v1/staff/auth/me')
            .set('Cookie', cookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            discordId: 'allowed_user_1',
            displayName: 'Jane',
            permissions: expect.arrayContaining(['events.create']),
        });
    });

    it('refuses a staff route when member lacks required permission (403)', async () => {
        fakeMcid.setOverride(200, { permissions: [] });
        const cookie = makeSessionCookie({
            discordId: 'unauthorized_user_1',
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
        });

        const response = await request(app.getHttpServer())
            .get('/v1/staff/auth/me')
            .set('Cookie', cookie);

        fakeMcid.clearOverride();

        expect(response.status).toBe(403);
        expect(response.body).toMatchObject({
            statusCode: 50003,
            statusCodeKey: 'forbidden',
            module: 'app',
        });
    });

    it('fails closed when MCID is down for non-checkin route (503)', async () => {
        fakeMcid.setOverride(503);
        const cookie = makeSessionCookie({
            discordId: 'mcid_down_user_1',
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
        });

        const response = await request(app.getHttpServer())
            .get('/v1/staff/auth/me')
            .set('Cookie', cookie);

        fakeMcid.clearOverride();

        expect(response.status).toBe(503);
        expect(response.body).toMatchObject({
            statusCode: 50200,
            statusCodeKey: 'unavailable',
            module: 'mcid',
        });
    });

    it('allows check-in with cached grant when MCID is down (200)', async () => {
        fakeMcid.setOverride(503);
        const cookie = makeSessionCookie({
            discordId: 'checkin_grant_user_1',
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
            cachedCheckinGrant: true,
        });

        const spy = vi
            .spyOn(CheckinHttpService.prototype, 'getListOffsetByStaff')
            .mockResolvedValueOnce({
                data: [],
                total: 0,
                page: 1,
                pageSize: 20,
            });

        const response = await request(app.getHttpServer())
            .get(
                '/v1/staff/checkin/list?eventId=00000000-0000-0000-0000-000000000000',
            )
            .set('Cookie', cookie);

        fakeMcid.clearOverride();
        spy.mockRestore();

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.total).toBe(0);
    });

    it('refuses check-in when MCID is down without cached grant (503)', async () => {
        fakeMcid.setOverride(503);
        const cookie = makeSessionCookie({
            discordId: 'no_grant_user_1',
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
            cachedCheckinGrant: false,
        });

        const response = await request(app.getHttpServer())
            .get(
                '/v1/staff/checkin/list?eventId=00000000-0000-0000-0000-000000000000',
            )
            .set('Cookie', cookie);

        fakeMcid.clearOverride();

        expect(response.status).toBe(503);
        expect(response.body).toMatchObject({
            statusCode: 50200,
            statusCodeKey: 'unavailable',
            module: 'mcid',
        });
    });

    it('wires the platform kit into the running app', () => {
        const kit = [
            McidPermissionService,
            SecretService,
            WorkerService,
            EMAIL_SENDER_TOKEN,
        ];

        for (const token of kit) {
            expect(app.get(token, { strict: false })).toBeDefined();
        }
    });
});
