import { Injectable, Logger } from '@nestjs/common';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventDomain } from '@modules/event/domains/event.domain';
import { TeamArchivedException } from '@modules/team/exceptions/team.archived.exception';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { PersonBuiltinTypeKey } from '@modules/person/constants/person.constant';
import type { EventPersonAssignTeamRequestDto } from '@modules/person/dtos/request/person.event-person.assign-team.request.dto';
import type { EventPersonUpdateRequestDto } from '@modules/person/dtos/request/person.event-person.update.request.dto';
import { EventPersonAlreadyExistsException } from '@modules/person/exceptions/person.event-person.already-exists.exception';
import { EventPersonNotFoundException } from '@modules/person/exceptions/person.event-person.not-found.exception';
import { EventPersonNotParticipantException } from '@modules/person/exceptions/person.event-person.not-participant.exception';
import { EventPersonTeamEventMismatchException } from '@modules/person/exceptions/person.event-person.team-event-mismatch.exception';
import { PersonDiscordIdTakenException } from '@modules/person/exceptions/person.discord-id-taken.exception';
import { PersonEmailTakenException } from '@modules/person/exceptions/person.email-taken.exception';
import { PersonMemberRequiredException } from '@modules/person/exceptions/person.member-required.exception';
import { PersonNotFoundException } from '@modules/person/exceptions/person.not-found.exception';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import type {
    IEventPeopleSummary,
    ICreateEventPersonInput,
    IEventPerson,
    IEventPersonDetail,
    IEventPersonListOptions,
    IEventPersonSubmitter,
    IMatchOrCreatePersonInput,
} from '@modules/person/interfaces/person.event-person.interface';
import type {
    IPerson,
    IPersonUpdateData,
} from '@modules/person/interfaces/person.interface';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { DatabaseUtil } from '@common/database/utils/database.util';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';

@Injectable()
export class PersonDomain {
    private readonly logger = new Logger(PersonDomain.name);

    constructor(
        private readonly personRepository: PersonRepository,
        private readonly eventPersonRepository: EventPersonRepository,
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly eventDomain: EventDomain,
        private readonly teamDomain: TeamDomain,
        private readonly mcidMemberService: McidMemberService,
        private readonly databaseUtil: DatabaseUtil,
        private readonly personIdentityMismatchDomain: PersonIdentityMismatchDomain,
    ) {}

    private normalizeEmail(email: string): string {
        return email.trim().toLowerCase();
    }

    private uniqueConstraintOf(error: unknown): string | null {
        if (typeof error !== 'object' || error === null) {
            return null;
        }

        const constraint = (error as { constraint?: unknown }).constraint;
        if (typeof constraint === 'string') {
            return constraint;
        }

        return this.uniqueConstraintOf((error as { cause?: unknown }).cause);
    }

    private personTakenException(
        error: unknown,
    ): PersonDiscordIdTakenException | PersonEmailTakenException {
        if (this.uniqueConstraintOf(error) === 'persons_discord_id_unique') {
            return new PersonDiscordIdTakenException();
        }

        return new PersonEmailTakenException();
    }

    private async assertStaffMember(personId: string): Promise<void> {
        const person = await this.personRepository.findOneById(personId);
        if (!person) {
            throw new PersonNotFoundException();
        }

        const discordId = person.discordId?.trim() ?? '';
        if (!discordId) {
            throw new PersonMemberRequiredException();
        }

        // Fails closed: an MCID outage (503) or any other error propagates and nothing is created.
        try {
            const member = await this.mcidMemberService.getMember(discordId);
            if (!member.isClubMember) {
                throw new PersonMemberRequiredException();
            }
        } catch (error) {
            if (
                error instanceof McidResponseException &&
                error.responseStatus === 404
            ) {
                throw new PersonMemberRequiredException();
            }
            throw error;
        }
    }

    private async assertTeamForEvent(
        teamId: string,
        eventId: string,
    ): Promise<void> {
        const team = await this.teamDomain.getOneById(teamId);
        if (team.archivedAt) {
            throw new TeamArchivedException();
        }
        if (team.eventId !== eventId) {
            throw new EventPersonTeamEventMismatchException();
        }
    }

    private async assertParticipantType(typeId: string): Promise<void> {
        const personType = await this.personTypeDomain.getOneById(typeId);
        if (personType.name !== PersonBuiltinTypeKey.participant) {
            throw new EventPersonNotParticipantException();
        }
    }

    private async assertEventNotArchived(eventId: string): Promise<void> {
        const event = await this.eventDomain.getOneById(eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
    }

    // Discord ID first, then the normalised email; two persons are never merged.
    private async findMatchingPerson(
        discordId: string | null,
        email: string,
        context: Pick<IMatchOrCreatePersonInput, 'eventId' | 'source'> = {},
    ): Promise<IPerson | null> {
        const discordPerson = discordId
            ? await this.personRepository.findOneByDiscordId(discordId)
            : null;
        const emailPerson = await this.personRepository.findOneByEmail(email);
        if (discordPerson) {
            if (emailPerson && emailPerson.id !== discordPerson.id) {
                const message = `person identity mismatch: Discord ID of person ${discordPerson.id} and email of person ${emailPerson.id} point at two persons`;
                this.logger.warn(message);
                await this.personIdentityMismatchDomain.record({
                    keptPersonId: discordPerson.id,
                    otherPersonId: emailPerson.id,
                    eventId: context.eventId ?? null,
                    source: context.source ?? null,
                });
            }

            return discordPerson;
        }

        return emailPerson;
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IEventPersonListOptions,
    ): Promise<IResponsePaginationReturn<IEventPersonDetail>> {
        return this.eventPersonRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    async getSummaryByEventId(eventId: string): Promise<IEventPeopleSummary> {
        return this.eventPersonRepository.summarizeByEventId(eventId);
    }

    async getOneDetailById(id: string): Promise<IEventPersonDetail> {
        const detail = await this.eventPersonRepository.findOneDetailById(id);
        if (!detail) {
            throw new EventPersonNotFoundException();
        }

        return detail;
    }

    /** The event persons of one event sitting at one of these stages. */
    async getEventPersonsByStageIds(
        eventId: string,
        stageIds: string[],
    ): Promise<IEventPersonDetail[]> {
        return this.eventPersonRepository.findAllByEventIdAndStageIds(
            eventId,
            stageIds,
        );
    }

    async matchOrCreatePerson(
        input: IMatchOrCreatePersonInput,
    ): Promise<IPerson> {
        const discordId = input.discordId?.trim() || null;
        const email = this.normalizeEmail(input.email);
        const matched = await this.findMatchingPerson(discordId, email, input);
        if (matched) {
            return matched;
        }

        let violation: unknown;
        try {
            return await this.personRepository.create({
                name: input.name.trim(),
                email,
                discordId,
                organization: input.organization?.trim() || null,
            });
        } catch (error) {
            if (!this.databaseUtil.isUniqueViolation(error)) {
                throw new AppUnknownException(error);
            }
            violation = error;
        }

        // A concurrent call (double submit, webhook retry) created the person between the lookup and
        // the insert: match again and reuse them. Still nobody means a real conflict.
        const concurrent = await this.findMatchingPerson(
            discordId,
            email,
            input,
        );
        if (concurrent) {
            return concurrent;
        }

        throw this.personTakenException(violation);
    }

    async findBySubmitter(
        eventId: string,
        submitter: IEventPersonSubmitter,
    ): Promise<IEventPerson | null> {
        const discordId = submitter.discordId?.trim() || null;
        const email = submitter.email
            ? this.normalizeEmail(submitter.email)
            : null;
        const discordPerson = discordId
            ? await this.personRepository.findOneByDiscordId(discordId)
            : null;
        if (discordPerson) {
            const eventPerson =
                await this.eventPersonRepository.findOneByEventIdAndPersonId(
                    eventId,
                    discordPerson.id,
                );
            if (eventPerson) {
                return eventPerson;
            }
        }
        if (email) {
            const emailPerson =
                await this.personRepository.findOneByEmail(email);
            if (emailPerson) {
                const eventPerson =
                    await this.eventPersonRepository.findOneByEventIdAndPersonId(
                        eventId,
                        emailPerson.id,
                    );
                if (eventPerson) {
                    return eventPerson;
                }
            }
        }

        return null;
    }

    async findEventPersonByEventAndPerson(
        eventId: string,
        personId: string,
    ): Promise<IEventPerson | null> {
        return this.eventPersonRepository.findOneByEventIdAndPersonId(
            eventId,
            personId,
        );
    }

    async createEventPerson(
        input: ICreateEventPersonInput,
    ): Promise<IEventPerson> {
        const event = await this.eventDomain.getOneById(input.eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }

        const personType = await this.personTypeDomain.assertUsable(
            input.typeId,
        );
        if (input.teamId) {
            if (personType.name !== PersonBuiltinTypeKey.participant) {
                throw new EventPersonNotParticipantException();
            }
            await this.assertTeamForEvent(input.teamId, input.eventId);
        }
        if (personType.name === PersonBuiltinTypeKey.staff) {
            await this.assertStaffMember(input.personId);
        }

        try {
            const created = await this.eventPersonRepository.create(input);

            return created;
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                throw new EventPersonAlreadyExistsException();
            }
            // The type was checked above, so the failing reference is the person.
            if (this.databaseUtil.isForeignKeyViolation(error)) {
                throw new PersonNotFoundException();
            }
            throw new AppUnknownException(error);
        }
    }

    async moveStage(
        eventPersonId: string,
        stageId: string,
    ): Promise<IEventPerson> {
        const eventPerson =
            await this.eventPersonRepository.findOneById(eventPersonId);
        if (!eventPerson) {
            throw new EventPersonNotFoundException();
        }

        const moved = await this.eventPersonRepository.updateById(
            eventPersonId,
            { stageId },
        );
        if (!moved) {
            throw new EventPersonNotFoundException();
        }

        return moved;
    }

    /**
     * Moves an event person inside the caller's transaction, so the workflow
     * domain writes the stage and its transition row atomically.
     */
    async moveStageInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
        stageId: string,
    ): Promise<IEventPerson> {
        const moved = await this.eventPersonRepository.updateByIdInTx(
            tx,
            eventPersonId,
            { stageId },
        );
        if (!moved) {
            throw new EventPersonNotFoundException();
        }

        return moved;
    }

    async getEventPersonById(id: string): Promise<IEventPerson> {
        const eventPerson = await this.eventPersonRepository.findOneById(id);
        if (!eventPerson) {
            throw new EventPersonNotFoundException();
        }

        return eventPerson;
    }

    /** Reads and locks an event person inside the caller's transaction. */
    async getEventPersonByIdForUpdateInTx(
        tx: IDatabaseTransactionClient,
        id: string,
    ): Promise<IEventPerson> {
        const eventPerson =
            await this.eventPersonRepository.findOneByIdForUpdateInTx(tx, id);
        if (!eventPerson) {
            throw new EventPersonNotFoundException();
        }

        return eventPerson;
    }

    async countByWorkflowId(workflowId: string): Promise<number> {
        return this.eventPersonRepository.countByWorkflowId(workflowId);
    }

    async countByStageId(stageId: string): Promise<number> {
        return this.eventPersonRepository.countByStageId(stageId);
    }

    async updatePerson(
        eventPersonId: string,
        dto: EventPersonUpdateRequestDto,
    ): Promise<IEventPersonDetail> {
        const detail = await this.getOneDetailById(eventPersonId);
        await this.assertEventNotArchived(detail.eventId);
        const data: IPersonUpdateData = {
            name: dto.name?.trim(),
        };
        if (dto.email !== undefined) {
            data.email = this.normalizeEmail(dto.email);
        }
        if (dto.organization !== undefined) {
            data.organization = dto.organization?.trim() || null;
        }
        if (dto.phone !== undefined) {
            data.phone = dto.phone?.trim() || null;
        }
        if (dto.discordId !== undefined) {
            data.discordId = dto.discordId?.trim() || null;
        }

        if (data.email !== undefined && data.email !== detail.email) {
            const otherByEmail = await this.personRepository.findOneByEmail(
                data.email,
            );
            if (otherByEmail && otherByEmail.id !== detail.personId) {
                throw new PersonEmailTakenException();
            }
        }
        if (
            data.discordId !== undefined &&
            data.discordId !== detail.discordId
        ) {
            const otherByDiscordId = data.discordId
                ? await this.personRepository.findOneByDiscordId(data.discordId)
                : null;
            if (otherByDiscordId && otherByDiscordId.id !== detail.personId) {
                throw new PersonDiscordIdTakenException();
            }
        }

        let updated: IPerson | null;
        try {
            updated = await this.personRepository.updateById(
                detail.personId,
                data,
            );
        } catch (error) {
            if (this.databaseUtil.isUniqueViolation(error)) {
                const exception = this.personTakenException(error);
                throw exception;
            }
            throw new AppUnknownException(error);
        }
        // Outside the try, so the catch above never turns this 404 into a 500.
        if (!updated) {
            throw new PersonNotFoundException();
        }

        const refreshed =
            await this.eventPersonRepository.findOneDetailById(eventPersonId);
        if (!refreshed) {
            throw new EventPersonNotFoundException();
        }

        return refreshed;
    }

    /**
     * Puts the event person in a team, or takes them out (`teamId: null`). `typedName` is what they typed when the
     * team was matched by similarity; a move by HR clears it, since the person is where HR put them.
     */
    async assignTeam(
        eventPersonId: string,
        dto: EventPersonAssignTeamRequestDto,
        options: { typedName?: string | null } = {},
    ): Promise<IEventPersonDetail> {
        const detail = await this.getOneDetailById(eventPersonId);
        await this.assertEventNotArchived(detail.eventId);
        if (dto.teamId !== null) {
            await this.assertParticipantType(detail.typeId);
            await this.assertTeamForEvent(dto.teamId, detail.eventId);
        }

        const updated = await this.eventPersonRepository.updateById(
            eventPersonId,
            {
                teamId: dto.teamId,
                teamTypedName:
                    dto.teamId === null ? null : (options.typedName ?? null),
            },
        );
        if (!updated) {
            throw new EventPersonNotFoundException();
        }

        const refreshed =
            await this.eventPersonRepository.findOneDetailById(eventPersonId);
        if (!refreshed) {
            throw new EventPersonNotFoundException();
        }

        return refreshed;
    }

    async findEventPersonIdsByFilter(options: {
        eventId: string;
        stageId?: string;
        teamId?: string;
        search?: string;
    }): Promise<string[]> {
        return this.eventPersonRepository.findEventPersonIdsByFilter(options);
    }

    async findDetailsByIds(
        ids: string[],
    ): Promise<Map<string, IEventPersonDetail>> {
        const details = await this.eventPersonRepository.findDetailsByIds(ids);
        return new Map(details.map(d => [d.id, d]));
    }
}
