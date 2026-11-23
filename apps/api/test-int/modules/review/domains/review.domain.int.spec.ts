import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';
import { EventDomain } from '@modules/event/domains/event.domain';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';
import { eventTable } from '@modules/event/tables/event.table';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonIdentityMismatchDomain } from '@modules/person/domains/person.identity-mismatch.domain';
import { PersonIdentityMismatchRepository } from '@modules/person/repositories/person.identity-mismatch.repository';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import { eventPersonTable } from '@modules/person/tables/person.event-person.table';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { EventPersonRepository } from '@modules/person/repositories/person.event-person.repository';
import { ReviewAmbiguousTargetException } from '@modules/review/exceptions/review.ambiguous-target.exception';
import { ReviewDomain } from '@modules/review/domains/review.domain';
import { ReviewRepository } from '@modules/review/repositories/review.repository';
import { reviewDecisionTable } from '@modules/review/tables/review.decision.table';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { teamTable } from '@modules/team/tables/team.table';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamRepository } from '@modules/team/repositories/team.repository';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';
import { WorkflowStageRepository } from '@modules/workflow/repositories/workflow.stage.repository';
import { StageTransitionRepository } from '@modules/workflow/repositories/workflow.transition.repository';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import { workflowTable } from '@modules/workflow/tables/workflow.table';
import { workflowStageTable } from '@modules/workflow/tables/workflow.stage.table';
import { stageTransitionTable } from '@modules/workflow/tables/workflow.transition.table';
import { qrTokenTable } from '@modules/checkin/tables/checkin.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';
import { eq } from 'drizzle-orm';

const actor = '412345678901234567';
const workflowName = 'Participants';

interface ISeededWorkflow {
    workflowId: string;
    intakeStageId: string;
    stages: Record<string, string>;
}

function buildDomains(database: ITestDatabaseService): {
    domain: ReviewDomain;
    personDomain: PersonDomain;
} {
    const paginationService = new PaginationService();
    const databaseUtil = new DatabaseUtil();
    const personRepository = new PersonRepository(database as DatabaseService);
    const eventPersonRepository = new EventPersonRepository(
        database as DatabaseService,
        paginationService,
        new PersonSearchUtil(),
    );
    const eventDomain = new EventDomain(
        new EventRepository(
            database as DatabaseService,
            paginationService,
            new EventSearchUtil(),
        ),
        new EventPhaseRepository(database as DatabaseService),
        databaseUtil,
        new EventMultiaiOutboxRepository(database as DatabaseService),
    );
    const teamDomain = new TeamDomain(
        new TeamRepository(database as DatabaseService, paginationService),
        eventDomain,
        databaseUtil,
    );
    const personTypeDomain = new PersonTypeDomain(
        new PersonTypeRepository(
            database as DatabaseService,
            paginationService,
        ),
        databaseUtil,
    );
    const mcidMemberService = {
        getMember: vi.fn(),
    } as unknown as McidMemberService;
    const personDomain = new PersonDomain(
        personRepository,
        eventPersonRepository,
        personTypeDomain,
        eventDomain,
        teamDomain,
        mcidMemberService,
        databaseUtil,
        new PersonIdentityMismatchDomain(
            new PersonIdentityMismatchRepository(
                database as DatabaseService,
                paginationService,
            ),
        ),
    );
    const workflowDomain = new WorkflowDomain(
        new WorkflowRepository(database as DatabaseService),
        new WorkflowStageRepository(database as DatabaseService),
        new StageTransitionRepository(database as DatabaseService),
        eventDomain,
        personTypeDomain,
        personDomain,
        new WorkflowUtil(),
        database as DatabaseService,
    );
    const checkinDomain = new CheckinDomain(
        new CheckinRepository(database as DatabaseService, paginationService),
        personDomain,
        personTypeDomain,
        teamDomain,
        workflowDomain,
        new CheckinUtil(),
        database as DatabaseService,
    );
    const submissionDomain = new SubmissionDomain(
        new SubmissionRepository(
            database as DatabaseService,
            paginationService,
        ),
        new RegistrationOutboxRepository(database as DatabaseService),
        {} as never,
        personDomain,
        workflowDomain,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
        database as DatabaseService,
        paginationService,
    );

    const domain = new ReviewDomain(
        new ReviewRepository(database as DatabaseService, paginationService),
        database as DatabaseService,
        personDomain,
        workflowDomain,
        checkinDomain,
        submissionDomain,
        eventDomain,
    );

    return { domain, personDomain };
}

async function insertEvent(database: ITestDatabaseService): Promise<string> {
    const rows = await database.client
        .insert(eventTable)
        .values({
            name: 'Hackathon',
            startsAt: new Date('2026-11-01T09:00:00.000Z'),
            endsAt: new Date('2026-11-02T18:00:00.000Z'),
            location: 'campus',
        })
        .returning();

    return rows[0]!.id;
}

async function insertPersonType(
    database: ITestDatabaseService,
): Promise<string> {
    const rows = await database.client
        .insert(personTypeTable)
        .values({ name: 'participant', position: 9 })
        .returning();

    return rows[0]!.id;
}

async function insertWorkflow(
    database: ITestDatabaseService,
    eventId: string,
    personTypeId: string,
    kinds: EnumWorkflowStageKind[],
    name = workflowName,
): Promise<ISeededWorkflow> {
    const rows = await database.client
        .insert(workflowTable)
        .values({ eventId, name, personTypeId })
        .returning();
    const workflowId = rows[0]!.id;

    const stages: Record<string, string> = {};
    let intakeStageId = '';
    for (const [index, kind] of kinds.entries()) {
        const stageRows = await database.client
            .insert(workflowStageTable)
            .values({
                workflowId,
                name: `${kind} ${index}`,
                kind,
                position: index + 1,
            })
            .returning();
        stages[kind] = stageRows[0]!.id;
        if (kind === EnumWorkflowStageKind.intake) {
            intakeStageId = stageRows[0]!.id;
        }
    }

    return { workflowId, intakeStageId, stages };
}

async function insertEventPerson(
    database: ITestDatabaseService,
    personDomain: PersonDomain,
    eventId: string,
    workflow: ISeededWorkflow,
    personTypeId: string,
    email: string,
): Promise<string> {
    const person = await new PersonRepository(
        database as DatabaseService,
    ).create({
        name: 'Aya Benali',
        email,
        discordId: null,
        organization: null,
    });
    const eventPerson = await personDomain.createEventPerson({
        eventId,
        personId: person.id,
        typeId: personTypeId,
        workflowId: workflow.workflowId,
        stageId: workflow.intakeStageId,
    });

    return eventPerson.id;
}

const reviewKinds = [
    EnumWorkflowStageKind.intake,
    EnumWorkflowStageKind.accepted,
    EnumWorkflowStageKind.waitlisted,
    EnumWorkflowStageKind.rejected,
];

describe('ReviewDomain', () => {
    it('records an accepted decision, moves the person and issues the QR token', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                reviewKinds,
            );
            const eventPersonId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'aya@club.dz',
            );

            const decision = await domain.decide(
                { eventPersonId, outcome: 'accepted' },
                actor,
            );

            expect(decision.outcome).toBe('accepted');
            expect(decision.decidedBy).toBe(actor);
            expect(decision.stageId).toBe(workflow.stages.accepted);

            const rows = await database.client
                .select()
                .from(reviewDecisionTable)
                .where(eq(reviewDecisionTable.eventPersonId, eventPersonId));
            expect(rows).toHaveLength(1);
            expect(rows[0]).toMatchObject({
                eventId,
                outcome: 'accepted',
                source: 'review',
                submissionId: null,
            });

            const person = await personDomain.getEventPersonById(eventPersonId);
            expect(person.stageId).toBe(workflow.stages.accepted);

            const transitions = await database.client
                .select()
                .from(stageTransitionTable)
                .where(eq(stageTransitionTable.eventPersonId, eventPersonId));
            expect(transitions).toHaveLength(1);
            expect(transitions[0]).toMatchObject({
                fromStageId: workflow.intakeStageId,
                toStageId: workflow.stages.accepted,
                actor,
            });

            const tokens = await database.client
                .select()
                .from(qrTokenTable)
                .where(eq(qrTokenTable.eventPersonId, eventPersonId));
            expect(tokens).toHaveLength(1);
        });
    });

    it('rolls the decision back when the workflow has no stage of the kind', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                [EnumWorkflowStageKind.intake, EnumWorkflowStageKind.accepted],
                'Accepted only',
            );
            const eventPersonId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'no-rejected@club.dz',
            );

            await expect(
                domain.decide(
                    {
                        eventPersonId,
                        outcome: 'rejected',
                        reason: 'Not this time',
                    },
                    actor,
                ),
            ).rejects.toBeInstanceOf(WorkflowInvalidTransitionException);

            const rows = await database.client
                .select()
                .from(reviewDecisionTable)
                .where(eq(reviewDecisionTable.eventPersonId, eventPersonId));
            expect(rows).toHaveLength(0);

            const person = await personDomain.getEventPersonById(eventPersonId);
            expect(person.stageId).toBe(workflow.intakeStageId);
        });
    });

    it('keeps every decision as history and lists them oldest first', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                reviewKinds,
            );
            const firstId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'first@club.dz',
            );
            const secondId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'second@club.dz',
            );

            const first = await domain.decide(
                { eventPersonId: firstId, outcome: 'waitlisted' },
                actor,
            );
            const second = await domain.decide(
                {
                    eventPersonId: secondId,
                    outcome: 'rejected',
                    reason: 'Incomplete form',
                },
                actor,
            );
            await database.client
                .update(reviewDecisionTable)
                .set({ decidedAt: new Date('2026-12-01T00:00:00Z') })
                .where(eq(reviewDecisionTable.id, first.id));
            await database.client
                .update(reviewDecisionTable)
                .set({ decidedAt: new Date('2026-12-02T00:00:00Z') })
                .where(eq(reviewDecisionTable.id, second.id));

            const page = await domain.getListOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId },
            );

            expect(page.total).toBe(2);
            expect(page.data.map(row => row.id)).toEqual([first.id, second.id]);
            expect(page.data[1]).toMatchObject({
                outcome: 'rejected',
                reason: 'Incomplete form',
            });
        });
    });

    it('revokes the QR token when an accepted person is rejected and issues a fresh one on re-acceptance', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                reviewKinds,
            );
            const eventPersonId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'flip@club.dz',
            );
            const tokens = () =>
                database.client
                    .select()
                    .from(qrTokenTable)
                    .where(eq(qrTokenTable.eventPersonId, eventPersonId));

            await domain.decide({ eventPersonId, outcome: 'accepted' }, actor);
            const [first] = await tokens();
            expect(first?.revokedAt).toBeNull();

            await domain.decide(
                { eventPersonId, outcome: 'rejected', reason: 'Withdrew' },
                actor,
            );
            const afterReject = await tokens();
            expect(afterReject).toHaveLength(1);
            expect(afterReject[0]?.revokedAt).not.toBeNull();

            await domain.decide({ eventPersonId, outcome: 'accepted' }, actor);
            const afterAccept = await tokens();
            const active = afterAccept.filter(t => t.revokedAt === null);
            expect(afterAccept).toHaveLength(2);
            expect(active).toHaveLength(1);
            expect(active[0]?.token).not.toBe(first?.token);
        });
    });

    it('refuses an ambiguous rejection before writing, then accepts the named stage', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                reviewKinds,
                'Two rejections',
            );
            const extraRejected = await database.client
                .insert(workflowStageTable)
                .values({
                    workflowId: workflow.workflowId,
                    name: 'rejected extra',
                    kind: EnumWorkflowStageKind.rejected,
                    position: 5,
                })
                .returning();
            const eventPersonId = await insertEventPerson(
                database,
                personDomain,
                eventId,
                workflow,
                personTypeId,
                'ambiguous@club.dz',
            );

            await expect(
                domain.decide(
                    {
                        eventPersonId,
                        outcome: 'rejected',
                        reason: 'Not this time',
                    },
                    actor,
                ),
            ).rejects.toBeInstanceOf(ReviewAmbiguousTargetException);

            const before = await database.client
                .select()
                .from(reviewDecisionTable)
                .where(eq(reviewDecisionTable.eventPersonId, eventPersonId));
            expect(before).toHaveLength(0);

            const decision = await domain.decide(
                {
                    eventPersonId,
                    outcome: 'rejected',
                    reason: 'Not this time',
                    targetStageId: extraRejected[0]!.id,
                },
                actor,
            );
            expect(decision.stageId).toBe(extraRejected[0]!.id);

            const after = await database.client
                .select()
                .from(reviewDecisionTable)
                .where(eq(reviewDecisionTable.eventPersonId, eventPersonId));
            expect(after).toHaveLength(1);
        });
    });

    it('adds a participant directly at intake with an accepted decision', async () => {
        await withIsolatedDatabase(async database => {
            const { domain, personDomain } = buildDomains(database);
            const eventId = await insertEvent(database);
            const personTypeId = await insertPersonType(database);
            const workflow = await insertWorkflow(
                database,
                eventId,
                personTypeId,
                reviewKinds,
            );
            const team = await database.client
                .insert(teamTable)
                .values({ eventId, name: 'Blue' })
                .returning();

            const decision = await domain.addDirectly(
                {
                    eventId,
                    workflowId: workflow.workflowId,
                    name: 'Sara B.',
                    email: 'sara@club.dz',
                    teamId: team[0]!.id,
                    reason: 'Walk-in',
                },
                actor,
            );

            expect(decision.outcome).toBe('accepted');
            expect(decision.source).toBe('direct_add');
            expect(decision.stageId).toBe(workflow.stages.accepted);
            expect(decision.reason).toBe('Walk-in');

            const created = await database.client
                .select()
                .from(eventPersonTable)
                .where(eq(eventPersonTable.id, decision.eventPersonId));
            expect(created).toHaveLength(1);
            expect(created[0]).toMatchObject({
                eventId,
                workflowId: workflow.workflowId,
                stageId: workflow.stages.accepted,
                teamId: team[0]!.id,
                addedBy: actor,
            });
            expect(
                await personDomain.getEventPersonById(decision.eventPersonId),
            ).toMatchObject({ stageId: workflow.stages.accepted });

            const tokens = await database.client
                .select()
                .from(qrTokenTable)
                .where(eq(qrTokenTable.eventPersonId, decision.eventPersonId));
            expect(tokens).toHaveLength(1);
        });
    });
});
