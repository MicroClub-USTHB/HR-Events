import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

describe('App (boot, no database connection)', () => {
    let app: INestApplication;

    beforeAll(async () => {
        process.env.DATABASE_URL = 'postgres://test:test@127.0.0.1:5999/test';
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
});
