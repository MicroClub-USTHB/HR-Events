import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { TeamDomain } from '@modules/team/domains/team.domain';
import type { CheckinScanRequestDto } from '@modules/checkin/dtos/request/checkin.scan.request.dto';
import { CheckinNoAttendedStageException } from '@modules/checkin/exceptions/checkin.no-attended-stage.exception';
import { CheckinNotAcceptedException } from '@modules/checkin/exceptions/checkin.not-accepted.exception';
import { CheckinTokenNotFoundException } from '@modules/checkin/exceptions/checkin.token-not-found.exception';
import { CheckinTokenRevokedException } from '@modules/checkin/exceptions/checkin.token-revoked.exception';
import { CheckinWrongEventException } from '@modules/checkin/exceptions/checkin.wrong-event.exception';
import type {
    ICheckinAttendance,
    ICheckinCode,
    ICheckinPersonProfile,
    ICheckinReissue,
    ICheckinScanOutcome,
    IQRToken,
    IQRTokenInsertData,
} from '@modules/checkin/interfaces/checkin.interface';
import { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';

@Injectable()
export class CheckinDomain {
    constructor(
        private readonly checkinRepository: CheckinRepository,
        private readonly personDomain: PersonDomain,
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly teamDomain: TeamDomain,
        private readonly workflowDomain: WorkflowDomain,
        private readonly checkinUtil: CheckinUtil,
        private readonly databaseService: DatabaseService,
    ) {}

    private async buildProfile(
        eventPersonId: string,
    ): Promise<ICheckinPersonProfile> {
        const detail = await this.personDomain.getOneDetailById(eventPersonId);
        const personType = await this.personTypeDomain.getOneById(
            detail.typeId,
        );
        const team = detail.teamId
            ? await this.teamDomain.getOneById(detail.teamId)
            : null;

        return {
            name: detail.name,
            type: personType.name,
            team: team?.name ?? null,
        };
    }

    private async toAttendance(token: IQRToken): Promise<ICheckinAttendance> {
        return {
            id: token.id,
            eventPersonId: token.eventPersonId,
            eventId: token.eventId,
            issuedAt: token.issuedAt,
            checkedInAt: token.checkedInAt,
            checkedInBy: token.checkedInBy,
            person: await this.buildProfile(token.eventPersonId),
        };
    }

    /**
     * Issues the one active token of an event person, idempotently. The caller
     * (the review decision that accepts the person) guarantees the person has
     * reached an accepted stage.
     */
    async issue(eventPersonId: string): Promise<IQRToken> {
        return this.databaseService.withTransaction(tx =>
            this.issueInTx(tx, eventPersonId),
        );
    }

    /**
     * Issues the one active token inside the caller's transaction, so a review
     * decision writes the stage move and the token atomically.
     */
    async issueInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IQRToken> {
        const existing =
            await this.checkinRepository.findOneActiveByEventPersonId(
                eventPersonId,
            );
        if (existing) {
            return existing;
        }

        const eventPerson =
            await this.personDomain.getEventPersonById(eventPersonId);
        const data: IQRTokenInsertData = {
            eventPersonId,
            eventId: eventPerson.eventId,
            token: this.checkinUtil.generateToken(),
        };

        return this.checkinRepository.issueInTx(tx, data);
    }

    /**
     * Revokes the active token inside the caller's transaction, so a review
     * moving the event person out of accepted drops the token atomically.
     */
    async revokeInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<void> {
        await this.checkinRepository.revokeActiveInTx(tx, eventPersonId);
    }

    async scan(
        dto: CheckinScanRequestDto,
        scannerId: string,
    ): Promise<ICheckinScanOutcome> {
        const qrToken = await this.checkinRepository.findOneByToken(dto.token);
        if (!qrToken) {
            throw new CheckinTokenNotFoundException();
        }
        if (qrToken.revokedAt) {
            throw new CheckinTokenRevokedException();
        }
        if (qrToken.eventId !== dto.eventId) {
            throw new CheckinWrongEventException();
        }

        if (qrToken.checkedInAt) {
            return {
                result: 'already_checked_in',
                checkedInAt: qrToken.checkedInAt,
                person: await this.buildProfile(qrToken.eventPersonId),
            };
        }

        const eventPersonId = qrToken.eventPersonId;
        const checkedIn = await this.databaseService.withTransaction(
            async tx => {
                // Lock the event person first: a review moving it concurrently
                // either commits before (and is seen here) or waits for us.
                const stage =
                    await this.workflowDomain.getEventPersonStageForUpdateInTx(
                        tx,
                        eventPersonId,
                    );
                // `accepted` is the stage a token is issued at; `attended`
                // still lets the scan through so the arrival is not lost.
                const acceptedKinds = [
                    EnumWorkflowStageKind.accepted,
                    EnumWorkflowStageKind.attended,
                ];
                if (!acceptedKinds.includes(stage.kind)) {
                    throw new CheckinNotAcceptedException();
                }

                const won = await this.checkinRepository.checkinInTx(
                    tx,
                    qrToken.id,
                    scannerId,
                );
                if (!won) {
                    return null;
                }

                if (stage.kind === EnumWorkflowStageKind.attended) {
                    return won;
                }

                try {
                    await this.workflowDomain.moveEventPersonToKindInTx({
                        tx,
                        eventPersonId,
                        kind: EnumWorkflowStageKind.attended,
                        actor: scannerId,
                    });
                } catch (error) {
                    // Rolling back too: the arrival is only recorded when the
                    // person can move to the attended stage.
                    if (error instanceof WorkflowInvalidTransitionException) {
                        throw new CheckinNoAttendedStageException();
                    }
                    throw error;
                }

                return won;
            },
        );

        if (!checkedIn) {
            // A concurrent scan or reissue reached the row first: answer from
            // its current state, never a second arrival.
            const raced = await this.checkinRepository.findOneById(qrToken.id);
            if (!raced) {
                throw new CheckinTokenNotFoundException();
            }
            if (raced.revokedAt) {
                throw new CheckinTokenRevokedException();
            }

            return {
                result: 'already_checked_in',
                checkedInAt: raced.checkedInAt as Date,
                person: await this.buildProfile(qrToken.eventPersonId),
            };
        }

        return {
            result: 'checked_in',
            checkedInAt: checkedIn.checkedInAt as Date,
            person: await this.buildProfile(eventPersonId),
        };
    }

    /** Revokes the active token and issues a fresh one. */
    async reissue(eventPersonId: string): Promise<ICheckinReissue> {
        return this.databaseService.withTransaction(async tx => {
            // Lock the active token, so two reissues serialise and exactly one
            // token of the event person stays active.
            const active =
                await this.checkinRepository.findOneActiveByEventPersonIdForUpdateInTx(
                    tx,
                    eventPersonId,
                );
            if (!active) {
                throw new CheckinTokenNotFoundException();
            }

            await this.checkinRepository.revokeActiveInTx(tx, eventPersonId);

            const created = await this.checkinRepository.issueInTx(tx, {
                eventPersonId,
                eventId: active.eventId,
                token: this.checkinUtil.generateToken(),
                // Keep the arrival: a reissue never makes a second one possible.
                checkedInAt: active.checkedInAt,
                checkedInBy: active.checkedInBy,
            });

            return {
                token: created.token,
                issuedAt: created.issuedAt,
                qr: await this.renderQr(created.token),
            };
        });
    }

    /** The active code of an event person, read only: unlike a reissue, the code keeps working. */
    async getCode(eventPersonId: string): Promise<ICheckinCode> {
        const active =
            await this.checkinRepository.findOneActiveByEventPersonId(
                eventPersonId,
            );
        if (!active) {
            throw new CheckinTokenNotFoundException();
        }

        return {
            token: active.token,
            issuedAt: active.issuedAt,
            qr: await this.renderQr(active.token),
        };
    }

    async renderQr(token: string): Promise<string> {
        return this.checkinUtil.renderQr(token);
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        eventId: string,
    ): Promise<IResponsePaginationReturn<ICheckinAttendance>> {
        const { data, ...others } =
            await this.checkinRepository.findActiveWithPaginationOffsetByStaff(
                params,
                eventId,
            );
        const items = await Promise.all(
            data.map(token => this.toAttendance(token)),
        );

        return { data: items, ...others };
    }
}
