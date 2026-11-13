import { describe, expect, it, vi } from 'vitest';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { SubmissionPublicController } from '@modules/submission/controllers/submission.public.controller';
import type { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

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
