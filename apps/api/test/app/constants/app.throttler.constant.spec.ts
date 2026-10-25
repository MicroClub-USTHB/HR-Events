import type { INestApplication } from '@nestjs/common';
import { Controller, Get } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AppThrottlers } from '@app/constants/app.throttler.constant';
import { AppPublic } from '@app/decorators/app.decorator';

@Controller('probe')
class ProbeController {
    @Get('public')
    @AppPublic()
    openRoute(): string {
        return 'open';
    }

    @Get('private')
    closedRoute(): string {
        return 'closed';
    }
}

describe('AppThrottlers', () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [ThrottlerModule.forRoot(AppThrottlers)],
            controllers: [ProbeController],
            providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
        }).compile();
        app = moduleRef.createNestApplication();
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('rate limits a public route with the stricter public policy', async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 31; i++) {
            const response = await request(app.getHttpServer()).get(
                '/probe/public',
            );
            statuses.push(response.status);
        }

        expect(statuses.slice(0, 30).every(status => status === 200)).toBe(
            true,
        );
        expect(statuses[30]).toBe(429);
    });

    it('does not apply the public policy to other routes', async () => {
        for (let i = 0; i < 40; i++) {
            const response = await request(app.getHttpServer()).get(
                '/probe/private',
            );
            expect(response.status).toBe(200);
        }
    });
});
