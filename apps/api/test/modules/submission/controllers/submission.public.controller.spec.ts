import type { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppThrottlers } from '@app/constants/app.throttler.constant';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { SubmissionPublicController } from '@modules/submission/controllers/submission.public.controller';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

describe('SubmissionPublicController', () => {
    it('is marked with @AppPublic', () => {
        const handler = (
            SubmissionPublicController.prototype as unknown as Record<
                string,
                unknown
            >
        )['submitAnswers'];
        const metadata = Reflect.getMetadata(
            AppPublicMetaKey,
            handler as object,
        );
        expect(metadata).toEqual({
            reason: 'Public form registration submission',
        });
    });

    it('delegates submitAnswers to SubmissionHttpService', async () => {
        const mockResponse = {
            received: true,
        };
        const submissionHttpService = {
            submitAnswers: vi.fn().mockResolvedValue({ data: mockResponse }),
        };
        const controller = new SubmissionPublicController(
            submissionHttpService as unknown as SubmissionHttpService,
        );

        const result = await controller.submitAnswers(
            { slug: 'hackathon' },
            { answers: { discord_id: 'user#1234' } },
        );

        expect(submissionHttpService.submitAnswers).toHaveBeenCalledWith(
            { slug: 'hackathon' },
            { answers: { discord_id: 'user#1234' } },
        );
        expect(result).toEqual({ data: mockResponse });
    });
});

describe('SubmissionPublicController rate limit', () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [ThrottlerModule.forRoot(AppThrottlers)],
            controllers: [SubmissionPublicController],
            providers: [
                { provide: APP_GUARD, useClass: ThrottlerGuard },
                {
                    provide: SubmissionHttpService,
                    useValue: {
                        submitAnswers: vi
                            .fn()
                            .mockResolvedValue({ data: { received: true } }),
                    },
                },
            ],
        }).compile();
        app = moduleRef.createNestApplication();
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('lets 60 submissions to one form from one IP (a shared campus network) through, then answers 429', async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 61; i++) {
            const response = await request(app.getHttpServer())
                .post('/submission/submit/hackathon')
                .send({ answers: {} });
            statuses.push(response.status);
        }

        expect(statuses.slice(0, 60).every(status => status === 202)).toBe(
            true,
        );
        expect(statuses[60]).toBe(429);
    });
});
