import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import type { CheckinScanRequestDto } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import { CheckinNoAttendedStageException } from '@modules/checkin/exceptions/checkin.no-attended-stage.exception';
import { CheckinNotAcceptedException } from '@modules/checkin/exceptions/checkin.not-accepted.exception';
import { CheckinTokenNotFoundException } from '@modules/checkin/exceptions/checkin.token-not-found.exception';
import { CheckinTokenRevokedException } from '@modules/checkin/exceptions/checkin.token-revoked.exception';
import { CheckinWrongEventException } from '@modules/checkin/exceptions/checkin.wrong-event.exception';
import type {
    ICheckinPersonProfile,
    IQRToken,
} from '@modules/checkin/interfaces/checkin.interface';
import type { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';
import type { CheckinUtil } from '@modules/checkin/utils/checkin.util';
import type { PersonDomain } from '@modules/person/domains/person.domain';
import type { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type { TeamDomain } from '@modules/team/domains/team.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import type { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import type { DatabaseService } from '@common/database/services/database.service';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const otherEventId = '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22';
const eventPersonId = '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33';
const tokenId = '3e3e1e9b-1b3b-4d86-9d76-5d8b6b5a2b44';
const scannerId = '123456789012345678';

const token = 'kJx8-_abcdefghijklmnopqrstuvwxyz0123456789AB';

const dates = {
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
};

function buildToken(overrides: Partial<IQRToken> = {}): IQRToken {
    return {
        id: tokenId,
        eventPersonId,
        eventId,
        token,
        issuedAt: new Date('2026-12-02T00:00:00Z'),
        checkedInAt: null,
        checkedInBy: null,
        revokedAt: null,
        ...dates,
        ...overrides,
    };
}

const profile: ICheckinPersonProfile = {
    name: 'Sara B.',
    type: 'participant',
    team: 'Les Codeurs',
};

describe('CheckinDomain', () => {
    const checkinRepository = {
        findOneById: vi.fn(),
        findOneByToken: vi.fn(),
        findOneActiveByEventPersonId: vi.fn(),
        findOneActiveByEventPersonIdForUpdateInTx: vi.fn(),
        checkinInTx: vi.fn(),
        issueInTx: vi.fn(),
        revokeActiveInTx: vi.fn(),
        findActiveWithPaginationOffsetByStaff: vi.fn(),
    };
    const personDomain = {
        getEventPersonById: vi.fn(),
        getOneDetailById: vi.fn(),
    };
    const personTypeDomain = {
        getOneById: vi.fn(),
    };
    const teamDomain = {
        getOneById: vi.fn(),
    };
    const workflowDomain = {
        getEventPersonStageForUpdateInTx: vi.fn(),
        moveEventPersonToKindInTx: vi.fn(),
    };
    const checkinUtil = {
        generateToken: vi.fn(),
        renderQr: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(cb => cb({})),
    };

    const domain = new CheckinDomain(
        checkinRepository as unknown as CheckinRepository,
        personDomain as unknown as PersonDomain,
        personTypeDomain as unknown as PersonTypeDomain,
        teamDomain as unknown as TeamDomain,
        workflowDomain as unknown as WorkflowDomain,
        checkinUtil as unknown as CheckinUtil,
        databaseService as unknown as DatabaseService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        databaseService.withTransaction.mockImplementation(cb => cb({}));
        // The profile of the scanned event person.
        personDomain.getOneDetailById.mockResolvedValue({
            id: eventPersonId,
            name: profile.name,
            typeId: 'type-1',
            teamId: 'team-1',
        });
        personTypeDomain.getOneById.mockResolvedValue({
            id: 'type-1',
            name: profile.type,
        });
        teamDomain.getOneById.mockResolvedValue({
            id: 'team-1',
            name: profile.team,
        });
    });

    const scanDto: CheckinScanRequestDto = { token, eventId };

    describe('scan', () => {
        it('records the arrival of an accepted event person and moves it to attended', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.accepted,
            });
            const won = buildToken({
                checkedInAt: new Date('2026-12-05T08:41:12Z'),
                checkedInBy: scannerId,
            });
            checkinRepository.checkinInTx.mockResolvedValue(won);

            await expect(domain.scan(scanDto, scannerId)).resolves.toEqual({
                result: 'checked_in',
                checkedInAt: new Date('2026-12-05T08:41:12Z'),
                person: profile,
            });
            // The stage is read with the event person locked, in the same tx.
            expect(
                workflowDomain.getEventPersonStageForUpdateInTx,
            ).toHaveBeenCalledWith({}, eventPersonId);
            expect(checkinRepository.checkinInTx).toHaveBeenCalledWith(
                {},
                tokenId,
                scannerId,
            );
            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).toHaveBeenCalledWith({
                tx: {},
                eventPersonId,
                kind: EnumWorkflowStageKind.attended,
                actor: scannerId,
            });
        });

        it('refuses an unknown token', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(null);

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinTokenNotFoundException);
        });

        it('refuses a revoked token', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(
                buildToken({ revokedAt: new Date('2026-12-03T00:00:00Z') }),
            );

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinTokenRevokedException);
        });

        it('refuses a token of another event', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(
                buildToken({ eventId: otherEventId }),
            );

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinWrongEventException);
        });

        it('flags a repeat scan with the first arrival and stores nothing new', async () => {
            const firstTime = new Date('2026-12-05T08:41:12Z');
            checkinRepository.findOneByToken.mockResolvedValue(
                buildToken({ checkedInAt: firstTime, checkedInBy: 'other' }),
            );

            await expect(domain.scan(scanDto, scannerId)).resolves.toEqual({
                result: 'already_checked_in',
                checkedInAt: firstTime,
                person: profile,
            });
            expect(checkinRepository.checkinInTx).not.toHaveBeenCalled();
            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).not.toHaveBeenCalled();
        });

        it('refuses an event person that is not accepted', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.intake,
            });

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinNotAcceptedException);
            expect(checkinRepository.checkinInTx).not.toHaveBeenCalled();
        });

        it('lets a scan through when the person is already at the attended stage', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.attended,
            });
            const won = buildToken({
                checkedInAt: new Date('2026-12-05T08:41:12Z'),
            });
            checkinRepository.checkinInTx.mockResolvedValue(won);

            await expect(
                domain.scan(scanDto, scannerId),
            ).resolves.toMatchObject({
                result: 'checked_in',
            });
            expect(
                workflowDomain.moveEventPersonToKindInTx,
            ).not.toHaveBeenCalled();
        });

        it('refuses when the workflow has no attended stage and records nothing', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.accepted,
            });
            const won = buildToken({
                checkedInAt: new Date('2026-12-05T08:41:12Z'),
            });
            checkinRepository.checkinInTx.mockResolvedValue(won);
            workflowDomain.moveEventPersonToKindInTx.mockRejectedValue(
                new WorkflowInvalidTransitionException(
                    'No stage of kind attended found in workflow',
                ),
            );

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinNoAttendedStageException);
        });

        it('lets other workflow errors propagate', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.accepted,
            });
            checkinRepository.checkinInTx.mockResolvedValue(buildToken());
            const error = new Error('boom');
            workflowDomain.moveEventPersonToKindInTx.mockRejectedValue(error);

            await expect(domain.scan(scanDto, scannerId)).rejects.toBe(error);
        });

        it('answers already_checked_in when a concurrent scan won the update', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.accepted,
            });
            checkinRepository.checkinInTx.mockResolvedValue(null);
            const firstTime = new Date('2026-12-05T08:41:12Z');
            checkinRepository.findOneById.mockResolvedValue(
                buildToken({ checkedInAt: firstTime }),
            );

            await expect(domain.scan(scanDto, scannerId)).resolves.toEqual({
                result: 'already_checked_in',
                checkedInAt: firstTime,
                person: profile,
            });
        });

        it('refuses a token that was revoked while the scan ran', async () => {
            checkinRepository.findOneByToken.mockResolvedValue(buildToken());
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
            });
            workflowDomain.getEventPersonStageForUpdateInTx.mockResolvedValue({
                kind: EnumWorkflowStageKind.accepted,
            });
            checkinRepository.checkinInTx.mockResolvedValue(null);
            checkinRepository.findOneById.mockResolvedValue(
                buildToken({ revokedAt: new Date('2026-12-03T00:00:00Z') }),
            );

            await expect(
                domain.scan(scanDto, scannerId),
            ).rejects.toBeInstanceOf(CheckinTokenRevokedException);
        });
    });

    describe('issue', () => {
        it('returns the existing active token without creating one', async () => {
            const existing = buildToken();
            checkinRepository.findOneActiveByEventPersonId.mockResolvedValue(
                existing,
            );

            await expect(domain.issue(eventPersonId)).resolves.toBe(existing);
            expect(checkinRepository.issueInTx).not.toHaveBeenCalled();
            expect(personDomain.getEventPersonById).not.toHaveBeenCalled();
        });

        it('creates one token for the event person when none is active', async () => {
            checkinRepository.findOneActiveByEventPersonId.mockResolvedValue(
                null,
            );
            personDomain.getEventPersonById.mockResolvedValue({
                id: eventPersonId,
                eventId,
            });
            checkinUtil.generateToken.mockReturnValue(token);
            const created = buildToken();
            checkinRepository.issueInTx.mockResolvedValue(created);

            await expect(domain.issue(eventPersonId)).resolves.toBe(created);
            expect(checkinRepository.issueInTx).toHaveBeenCalledWith(
                {},
                expect.objectContaining({ eventPersonId, eventId, token }),
            );
        });
    });

    describe('revokeInTx', () => {
        it('revokes the active token through the caller transaction', async () => {
            const tx = {} as never;

            await domain.revokeInTx(tx, 'ep-1');

            expect(checkinRepository.revokeActiveInTx).toHaveBeenCalledWith(
                tx,
                'ep-1',
            );
        });
    });

    describe('reissue', () => {
        it('refuses when the event person holds no token', async () => {
            checkinRepository.findOneActiveByEventPersonIdForUpdateInTx.mockResolvedValue(
                null,
            );

            await expect(domain.reissue(eventPersonId)).rejects.toBeInstanceOf(
                CheckinTokenNotFoundException,
            );
            expect(checkinRepository.revokeActiveInTx).not.toHaveBeenCalled();
        });

        it('revokes the active token and issues a fresh one with its QR', async () => {
            const active = buildToken();
            checkinRepository.findOneActiveByEventPersonIdForUpdateInTx.mockResolvedValue(
                active,
            );
            checkinRepository.revokeActiveInTx.mockResolvedValue(
                buildToken({ revokedAt: new Date('2026-12-04T00:00:00Z') }),
            );
            const freshToken = 'fresh-token';
            checkinUtil.generateToken.mockReturnValue(freshToken);
            const created = buildToken({
                token: freshToken,
                issuedAt: new Date('2026-12-04T01:00:00Z'),
            });
            checkinRepository.issueInTx.mockResolvedValue(created);
            checkinUtil.renderQr.mockResolvedValue('data:image/png;base64,qr');

            await expect(domain.reissue(eventPersonId)).resolves.toEqual({
                token: freshToken,
                issuedAt: new Date('2026-12-04T01:00:00Z'),
                qr: 'data:image/png;base64,qr',
            });
            expect(checkinRepository.revokeActiveInTx).toHaveBeenCalledWith(
                {},
                eventPersonId,
            );
            expect(checkinUtil.renderQr).toHaveBeenCalledWith(freshToken);
        });

        it('keeps the arrival of a checked-in person on the fresh token', async () => {
            const arrivedAt = new Date('2026-12-05T08:41:12Z');
            checkinRepository.findOneActiveByEventPersonIdForUpdateInTx.mockResolvedValue(
                buildToken({
                    checkedInAt: arrivedAt,
                    checkedInBy: 'scanner-1',
                }),
            );
            checkinUtil.generateToken.mockReturnValue('fresh-token');
            checkinRepository.issueInTx.mockResolvedValue(
                buildToken({ token: 'fresh-token', checkedInAt: arrivedAt }),
            );
            checkinUtil.renderQr.mockResolvedValue('data:image/png;base64,qr');

            await domain.reissue(eventPersonId);

            expect(checkinRepository.issueInTx).toHaveBeenCalledWith(
                {},
                expect.objectContaining({
                    token: 'fresh-token',
                    checkedInAt: arrivedAt,
                    checkedInBy: 'scanner-1',
                }),
            );
        });
    });

    describe('getCode', () => {
        it('refuses when the event person holds no active token', async () => {
            checkinRepository.findOneActiveByEventPersonId.mockResolvedValue(
                null,
            );

            await expect(domain.getCode(eventPersonId)).rejects.toBeInstanceOf(
                CheckinTokenNotFoundException,
            );
            expect(checkinUtil.renderQr).not.toHaveBeenCalled();
        });

        it('renders the active token without revoking or issuing one', async () => {
            checkinRepository.findOneActiveByEventPersonId.mockResolvedValue(
                buildToken(),
            );
            checkinUtil.renderQr.mockResolvedValue('data:image/png;base64,qr');

            await expect(domain.getCode(eventPersonId)).resolves.toEqual({
                token,
                issuedAt: new Date('2026-12-02T00:00:00Z'),
                qr: 'data:image/png;base64,qr',
            });
            expect(checkinUtil.renderQr).toHaveBeenCalledWith(token);
            expect(checkinRepository.revokeActiveInTx).not.toHaveBeenCalled();
            expect(checkinRepository.issueInTx).not.toHaveBeenCalled();
        });
    });

    describe('renderQr', () => {
        it('delegates to the util', async () => {
            checkinUtil.renderQr.mockResolvedValue('data:image/png;base64,qr');

            await expect(domain.renderQr(token)).resolves.toBe(
                'data:image/png;base64,qr',
            );
            expect(checkinUtil.renderQr).toHaveBeenCalledWith(token);
        });
    });

    describe('getListOffsetByStaff', () => {
        it('lists the attendance of one event with the person profiles', async () => {
            const row = buildToken({
                checkedInAt: new Date('2026-12-05T08:41:12Z'),
                checkedInBy: scannerId,
            });
            checkinRepository.findActiveWithPaginationOffsetByStaff.mockResolvedValue(
                {
                    data: [row],
                    total: 1,
                    page: 1,
                    pageSize: 20,
                },
            );

            await expect(
                domain.getListOffsetByStaff(
                    { page: 1, pageSize: 20, limit: 20, offset: 0 },
                    eventId,
                ),
            ).resolves.toEqual({
                data: [
                    {
                        id: row.id,
                        eventPersonId,
                        eventId,
                        issuedAt: row.issuedAt,
                        checkedInAt: row.checkedInAt,
                        checkedInBy: scannerId,
                        person: profile,
                    },
                ],
                total: 1,
                page: 1,
                pageSize: 20,
            });
            expect(
                checkinRepository.findActiveWithPaginationOffsetByStaff,
            ).toHaveBeenCalledWith(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                eventId,
            );
        });

        it('answers with no team when the event person is not in one', async () => {
            personDomain.getOneDetailById.mockResolvedValue({
                id: eventPersonId,
                name: profile.name,
                typeId: 'type-1',
                teamId: null,
            });
            checkinRepository.findActiveWithPaginationOffsetByStaff.mockResolvedValue(
                { data: [buildToken()], total: 0, page: 1, pageSize: 20 },
            );

            const result = await domain.getListOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                eventId,
            );

            expect(result.data[0].person).toEqual({
                name: profile.name,
                type: profile.type,
                team: null,
            });
            expect(teamDomain.getOneById).not.toHaveBeenCalled();
        });
    });
});
