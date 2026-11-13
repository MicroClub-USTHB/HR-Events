import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { AppThrottlers } from '@app/constants/app.throttler.constant';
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

    it('accepts 60 submits per minute from one IP to one form and refuses the 61st with 429', async () => {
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
        const app = moduleRef.createNestApplication();
        await app.init();

        try {
            const submit = (slug: string): Promise<number> =>
                request(app.getHttpServer())
                    .post(`/submission/submit/${slug}`)
                    .send({ answers: { name: 'Ada' } })
                    .then(response => response.status);

            const statuses: number[] = [];
            for (let i = 0; i < 61; i++) {
                statuses.push(await submit('campus-form'));
            }

            expect(statuses.slice(0, 60)).toEqual(Array(60).fill(202));
            expect(statuses[60]).toBe(429);
            // The budget is per form: the same IP can still submit another form.
            expect(await submit('other-form')).toBe(202);
        } finally {
            await app.close();
        }
    });
});
