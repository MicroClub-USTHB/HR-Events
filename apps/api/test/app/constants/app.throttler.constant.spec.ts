import type { ExecutionContext, INestApplication } from '@nestjs/common';
import { Controller, Get } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule, Throttle } from '@nestjs/throttler';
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

    @Get('public/form/:slug')
    @AppPublic()
    slugRoute(): string {
        return 'slug';
    }

    @Get('public/submission/:slug')
    @AppPublic()
    @Throttle({ public: { limit: 60, ttl: 60000 } })
    submissionRoute(): string {
        return 'submitted';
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

    it('tracks public routes per slug when slug param is present', async () => {
        for (let i = 0; i < 30; i++) {
            const response = await request(app.getHttpServer()).get(
                '/probe/public/form/slug-a',
            );
            expect(response.status).toBe(200);
        }

        const blockedA = await request(app.getHttpServer()).get(
            '/probe/public/form/slug-a',
        );
        expect(blockedA.status).toBe(429);

        // Different slug for the same IP still has its full quota available
        const openB = await request(app.getHttpServer()).get(
            '/probe/public/form/slug-b',
        );
        expect(openB.status).toBe(200);
    });

    it('allows 60 submissions to one form from one IP within a minute, refusing the 61st with 429', async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 61; i++) {
            const response = await request(app.getHttpServer()).get(
                '/probe/public/submission/campus-form',
            );
            statuses.push(response.status);
        }

        expect(statuses.slice(0, 60).every(status => status === 200)).toBe(
            true,
        );
        expect(statuses[60]).toBe(429);
    });
});

describe('AppThrottlers public tracker', () => {
    const publicPolicy = AppThrottlers.find(t => t.name === 'public');
    const track = (ip: string, slug?: string): unknown =>
        publicPolicy?.getTracker?.(
            { ip, params: slug ? { slug } : {} },
            {} as ExecutionContext,
        );

    it('keys a slug route per caller and per form', () => {
        expect(track('203.0.113.7', 'a')).not.toBe(track('203.0.113.7', 'b'));
        expect(track('203.0.113.7', 'a')).not.toBe(track('203.0.113.8', 'a'));
    });

    it('groups an IPv6 /64 so one client cannot rotate addresses', () => {
        expect(track('2001:db8::1', 'a')).toBe(track('2001:db8::2', 'a'));
    });
});
