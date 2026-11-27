import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { ReviewDomain } from '@modules/review/domains/review.domain';
import { ReviewReasonRequiredException } from '@modules/review/exceptions/review.reason-required.exception';
import type {
    IReviewBulkItemOutcome,
    IReviewDecision,
    IReviewDecisionResolved,
} from '@modules/review/interfaces/review.interface';
import { ReviewHttpService } from '@modules/review/services/review.http.service';
import { ReviewUtil } from '@modules/review/utils/review.util';

const decision: IReviewDecisionResolved = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    eventId: '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22',
    eventPersonId: '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33',
    submissionId: null,
    outcome: 'accepted',
    reason: null,
    source: 'review',
    decidedBy: '412345678901234567',
    decidedAt: new Date('2026-12-02T00:00:00Z'),
    stageId: '3e3e1e9b-1b3b-4d86-1d76-5d8b6b5a2b44',
};

describe('ReviewHttpService', () => {
    const reviewDomain = {
        getListOffsetByStaff: vi.fn(),
        decide: vi.fn(),
        decideBulk: vi.fn(),
        reopenBulk: vi.fn(),
        addDirectly: vi.fn(),
    };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new ReviewHttpService(
        reviewDomain as unknown as ReviewDomain,
        new ReviewUtil(),
        paginationService as unknown as PaginationService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        paginationService.offset.mockReturnValue({
            page: 1,
            pageSize: 20,
            limit: 20,
            offset: 0,
        });
    });

    it('maps the domain page to decision DTOs and keeps the page metadata', async () => {
        const row: IReviewDecision = decision;
        reviewDomain.getListOffsetByStaff.mockResolvedValue({
            data: [row],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
            eventId: row.eventId,
        });

        expect(result).toEqual({
            data: [
                {
                    decisionId: row.id,
                    eventId: row.eventId,
                    eventPersonId: row.eventPersonId,
                    submissionId: null,
                    outcome: 'accepted',
                    reason: null,
                    source: 'review',
                    decidedBy: row.decidedBy,
                    decidedAt: '2026-12-02T00:00:00.000Z',
                },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
        });
        expect(reviewDomain.getListOffsetByStaff).toHaveBeenCalledWith(
            { page: 1, pageSize: 20, limit: 20, offset: 0 },
            { eventId: row.eventId, eventPersonId: undefined },
        );
    });

    it('maps a decision to its response with the stage', async () => {
        reviewDomain.decide.mockResolvedValue(decision);

        const result = await service.decide(
            { eventPersonId: decision.eventPersonId, outcome: 'accepted' },
            decision.decidedBy,
        );

        expect(result).toEqual({
            data: expect.objectContaining({
                decisionId: decision.id,
                outcome: 'accepted',
                stageId: decision.stageId,
            }),
        });
    });

    it('maps each bulk item to a result with the error envelope', async () => {
        const outcomes: IReviewBulkItemOutcome[] = [
            { ok: true, decision },
            { ok: false, error: new ReviewReasonRequiredException() },
        ];
        reviewDomain.decideBulk.mockResolvedValue(outcomes);

        const result = await service.decideBulk(
            {
                items: [
                    {
                        eventPersonId: decision.eventPersonId,
                        outcome: 'accepted',
                    },
                ],
            },
            decision.decidedBy,
        );

        expect(result.data.results).toEqual([
            {
                ok: true,
                decision: expect.objectContaining({
                    decisionId: decision.id,
                    stageId: decision.stageId,
                }),
            },
            {
                ok: false,
                error: {
                    module: 'review',
                    statusCode: 51700,
                    statusCodeKey: 'reasonRequired',
                    httpStatus: 400,
                    message: 'A reason is required to reject',
                },
            },
        ]);
    });

    it('maps each reopened person to the stage they are back at, or the error', async () => {
        reviewDomain.reopenBulk.mockResolvedValue([
            {
                ok: true,
                eventPersonId: decision.eventPersonId,
                stageId: decision.stageId,
            },
            { ok: false, error: new ReviewReasonRequiredException() },
        ]);

        const { data } = await service.reopen(
            {
                items: [
                    { eventPersonId: decision.eventPersonId },
                    { eventPersonId: decision.eventPersonId },
                ],
            },
            '412345678901234567',
        );

        expect(data.results[0]).toEqual({
            ok: true,
            eventPersonId: decision.eventPersonId,
            stageId: decision.stageId,
        });
        expect(data.results[1]).toMatchObject({
            ok: false,
            error: { statusCodeKey: expect.any(String) },
        });
    });

    it('maps add-directly to the decision response', async () => {
        reviewDomain.addDirectly.mockResolvedValue(decision);

        const result = await service.addDirectly(
            {
                eventId: decision.eventId,
                workflowId: '4f4f2f0c-2c4c-4e97-2e87-6e9c7c6b3c55',
                name: 'Aya Benali',
                email: 'aya@club.dz',
            },
            decision.decidedBy,
        );

        expect(result.data).toEqual(
            expect.objectContaining({
                decisionId: decision.id,
                source: 'review',
                stageId: decision.stageId,
            }),
        );
    });
});
