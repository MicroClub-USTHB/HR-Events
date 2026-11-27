import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventDomain } from '@modules/event/domains/event.domain';
import { PersonBuiltinTypeKey } from '@modules/person/constants/person.constant';
import { PersonDomain } from '@modules/person/domains/person.domain';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';
import { WorkflowDecisionRequiredException } from '@modules/workflow/exceptions/workflow.decision-required.exception';
import { WorkflowDefaultAlreadyExistsException } from '@modules/workflow/exceptions/workflow.default-already-exists.exception';
import { WorkflowHoldsEventPersonsException } from '@modules/workflow/exceptions/workflow.workflow-holds-event-persons.exception';
import { WorkflowInvalidTransitionException } from '@modules/workflow/exceptions/workflow.invalid-transition.exception';
import { WorkflowMissingIntakeException } from '@modules/workflow/exceptions/workflow.missing-intake.exception';
import { WorkflowMultipleIntakeStagesException } from '@modules/workflow/exceptions/workflow.multiple-intake-stages.exception';
import { WorkflowNameTakenException } from '@modules/workflow/exceptions/workflow.name-taken.exception';
import { WorkflowNotFoundException } from '@modules/workflow/exceptions/workflow.not-found.exception';
import { WorkflowReviewRequiredException } from '@modules/workflow/exceptions/workflow.review-required.exception';
import { WorkflowSourceInvalidException } from '@modules/workflow/exceptions/workflow.source-invalid.exception';
import { WorkflowStageHoldsEventPersonsException } from '@modules/workflow/exceptions/workflow.stage-holds-event-persons.exception';
import { WorkflowStageNotFoundException } from '@modules/workflow/exceptions/workflow.stage-not-found.exception';
import { WorkflowStageReorderInvalidException } from '@modules/workflow/exceptions/workflow.stage-reorder-invalid.exception';
import { WorkflowTypeArchivedException } from '@modules/workflow/exceptions/workflow.type-archived.exception';
import { WorkflowTypeLockedException } from '@modules/workflow/exceptions/workflow.type-locked.exception';
import type {
    IWorkflow,
    IWorkflowWithStages,
} from '@modules/workflow/interfaces/workflow.interface';
import type {
    IWorkflowStage,
    IWorkflowStageInsert,
} from '@modules/workflow/interfaces/workflow.stage.interface';
import type { IStageTransition } from '@modules/workflow/interfaces/workflow.transition.interface';
import { StageTransitionRepository } from '@modules/workflow/repositories/workflow.transition.repository';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';
import { WorkflowStageRepository } from '@modules/workflow/repositories/workflow.stage.repository';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

export interface IWorkflowCreateInput {
    eventId?: string | null;
    name: string;
    personTypeId: string;
    fromWorkflowId?: string | null;
    isDefault?: boolean;
}

export interface IWorkflowUpdateInput {
    name?: string;
    personTypeId?: string;
    isDefault?: boolean;
}

export interface IWorkflowStageCreateInput {
    workflowId: string;
    name: string;
    kind: EnumWorkflowStageKind;
}

export interface IWorkflowStageUpdateInput {
    name?: string;
    kind?: EnumWorkflowStageKind;
}

export interface IMoveToStageParams {
    eventPersonId: string;
    toStageId: string;
    actor: string;
    reason?: string;
    isReviewDecision?: boolean;
}

export interface IMoveToKindParams {
    eventPersonId: string;
    kind: EnumWorkflowStageKind;
    actor: string;
    reason?: string;
    targetStageId?: string;
    isReviewDecision?: boolean;
}

@Injectable()
export class WorkflowDomain {
    constructor(
        private readonly workflowRepository: WorkflowRepository,
        private readonly workflowStageRepository: WorkflowStageRepository,
        private readonly stageTransitionRepository: StageTransitionRepository,
        private readonly eventDomain: EventDomain,
        private readonly personTypeDomain: PersonTypeDomain,
        private readonly personDomain: PersonDomain,
        private readonly workflowUtil: WorkflowUtil,
        private readonly databaseService: DatabaseService,
    ) {}

    private async assertEventNotArchived(eventId: string): Promise<void> {
        const event = await this.eventDomain.getOneById(eventId);
        if (event.archivedAt) {
            throw new EventArchivedException();
        }
    }

    async getListByStaff(
        eventId?: string | null,
    ): Promise<IWorkflowWithStages[]> {
        const workflows = await this.workflowRepository.findAllByEventId(
            eventId ?? null,
        );
        if (workflows.length === 0) {
            return [];
        }

        const stages = await this.workflowStageRepository.findAllByWorkflowIds(
            workflows.map(w => w.id),
        );
        const stagesByWorkflow = new Map<string, IWorkflowStage[]>();
        for (const stage of stages) {
            const list = stagesByWorkflow.get(stage.workflowId) ?? [];
            list.push(stage);
            stagesByWorkflow.set(stage.workflowId, list);
        }

        return workflows.map(w => ({
            ...w,
            stages: stagesByWorkflow.get(w.id) ?? [],
        }));
    }

    async getOneById(id: string): Promise<IWorkflowWithStages> {
        const workflow = await this.workflowRepository.findOneById(id);
        if (!workflow) {
            throw new WorkflowNotFoundException();
        }

        const stages =
            await this.workflowStageRepository.findAllByWorkflowId(id);

        return {
            ...workflow,
            stages,
        };
    }

    async create(input: IWorkflowCreateInput): Promise<IWorkflowWithStages> {
        const trimmedName = input.name.trim();
        const eventId = input.eventId ?? null;

        if (eventId) {
            await this.assertEventNotArchived(eventId);
        }

        const personType = await this.personTypeDomain.getOneById(
            input.personTypeId,
        );
        if (personType.archivedAt) {
            throw new WorkflowTypeArchivedException();
        }

        const isDefault = eventId === null ? (input.isDefault ?? true) : false;
        if (isDefault) {
            const existingDefault =
                await this.workflowRepository.findOneDefaultByPersonTypeId(
                    input.personTypeId,
                );
            if (existingDefault) {
                throw new WorkflowDefaultAlreadyExistsException();
            }
        }

        const existingWithName =
            await this.workflowRepository.findOneByEventIdAndName(
                eventId,
                trimmedName,
            );
        if (existingWithName) {
            throw new WorkflowNameTakenException();
        }

        let stagesToCreate: Array<
            Omit<IWorkflowStageInsert, 'workflowId' | 'id'>
        > = [];

        if (input.fromWorkflowId) {
            const sourceWorkflow = await this.getOneById(input.fromWorkflowId);
            if (
                !sourceWorkflow.isDefault ||
                sourceWorkflow.personTypeId !== input.personTypeId
            ) {
                throw new WorkflowSourceInvalidException();
            }
            stagesToCreate = sourceWorkflow.stages.map(s => ({
                name: s.name,
                kind: s.kind,
                position: s.position,
            }));
        } else {
            stagesToCreate.push({
                name: 'Intake',
                kind: EnumWorkflowStageKind.intake,
                position: 1,
            });

            if (personType.isBuiltin) {
                stagesToCreate.push(
                    {
                        name: 'Review',
                        kind: EnumWorkflowStageKind.review,
                        position: 2,
                    },
                    {
                        name: 'Accepted',
                        kind: EnumWorkflowStageKind.accepted,
                        position: 3,
                    },
                    {
                        name: 'Waitlisted',
                        kind: EnumWorkflowStageKind.waitlisted,
                        position: 4,
                    },
                    {
                        name: 'Rejected',
                        kind: EnumWorkflowStageKind.rejected,
                        position: 5,
                    },
                    {
                        name: 'Attended',
                        kind: EnumWorkflowStageKind.attended,
                        position: 6,
                    },
                );
            } else {
                stagesToCreate.push(
                    {
                        name: 'Accepted',
                        kind: EnumWorkflowStageKind.accepted,
                        position: 2,
                    },
                    {
                        name: 'Attended',
                        kind: EnumWorkflowStageKind.attended,
                        position: 3,
                    },
                );
            }
        }

        return this.databaseService.withTransaction(async tx => {
            const workflow = await this.workflowRepository.createInTx(tx, {
                eventId,
                name: trimmedName,
                personTypeId: input.personTypeId,
                isDefault,
            });

            const stages = await this.workflowStageRepository.createManyInTx(
                tx,
                stagesToCreate.map(s => ({
                    ...s,
                    workflowId: workflow.id,
                })),
            );

            return {
                ...workflow,
                stages,
            };
        });
    }

    /**
     * Copies the club default workflow of each built-in person type into an event.
     * A type the event already has a workflow for is skipped, so calling it twice changes nothing.
     */
    async seedEventFromDefaults(
        eventId: string,
    ): Promise<IWorkflowWithStages[]> {
        await this.assertEventNotArchived(eventId);

        const defaults = await this.workflowRepository.findAllByEventId(null);
        const existing =
            await this.workflowRepository.findAllByEventId(eventId);
        const coveredTypeIds = new Set(existing.map(w => w.personTypeId));

        const created: IWorkflowWithStages[] = [];
        for (const source of defaults) {
            if (!source.isDefault || coveredTypeIds.has(source.personTypeId)) {
                continue;
            }
            const personType = await this.personTypeDomain.getOneById(
                source.personTypeId,
            );
            if (!personType.isBuiltin || personType.archivedAt) {
                continue;
            }

            created.push(
                await this.create({
                    eventId,
                    name: source.name.replace(/^Default\s+/i, ''),
                    personTypeId: source.personTypeId,
                    fromWorkflowId: source.id,
                }),
            );
        }

        return created;
    }

    async update(
        id: string,
        input: IWorkflowUpdateInput,
    ): Promise<IWorkflowWithStages> {
        const workflow = await this.getOneById(id);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        const updateData: Partial<IWorkflow> = {};

        if (input.name !== undefined) {
            const trimmedName = input.name.trim();
            if (trimmedName !== workflow.name) {
                const existing =
                    await this.workflowRepository.findOneByEventIdAndName(
                        workflow.eventId,
                        trimmedName,
                    );
                if (existing) {
                    throw new WorkflowNameTakenException();
                }
                updateData.name = trimmedName;
            }
        }

        if (
            input.personTypeId !== undefined &&
            input.personTypeId !== workflow.personTypeId
        ) {
            const count = await this.personDomain.countByWorkflowId(id);
            if (count > 0) {
                throw new WorkflowTypeLockedException();
            }

            const personType = await this.personTypeDomain.getOneById(
                input.personTypeId,
            );
            if (personType.archivedAt) {
                throw new WorkflowTypeArchivedException();
            }

            if (personType.isBuiltin) {
                const reviewCount = workflow.stages.filter(
                    s => s.kind === EnumWorkflowStageKind.review,
                ).length;
                if (reviewCount === 0) {
                    throw new WorkflowReviewRequiredException();
                }
            }

            updateData.personTypeId = input.personTypeId;
        }

        if (
            input.isDefault !== undefined &&
            input.isDefault !== workflow.isDefault &&
            workflow.eventId === null
        ) {
            updateData.isDefault = input.isDefault;
        }

        // A workflow that stays or becomes a default must be the only default
        // of its (possibly new) person type.
        const endsDefault = updateData.isDefault ?? workflow.isDefault;
        if (
            endsDefault &&
            (updateData.isDefault === true ||
                updateData.personTypeId !== undefined)
        ) {
            const existingDefault =
                await this.workflowRepository.findOneDefaultByPersonTypeId(
                    updateData.personTypeId ?? workflow.personTypeId,
                );
            if (existingDefault && existingDefault.id !== id) {
                throw new WorkflowDefaultAlreadyExistsException();
            }
        }

        if (Object.keys(updateData).length > 0) {
            await this.workflowRepository.updateById(id, updateData);
        }

        return this.getOneById(id);
    }

    async delete(id: string): Promise<void> {
        const workflow = await this.getOneById(id);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        const count = await this.personDomain.countByWorkflowId(id);
        if (count > 0) {
            throw new WorkflowHoldsEventPersonsException();
        }

        await this.workflowRepository.deleteById(id);
    }

    async createStage(
        input: IWorkflowStageCreateInput,
    ): Promise<IWorkflowStage> {
        const workflow = await this.getOneById(input.workflowId);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        if (input.kind === EnumWorkflowStageKind.intake) {
            const hasIntake = workflow.stages.some(
                s => s.kind === EnumWorkflowStageKind.intake,
            );
            if (hasIntake) {
                throw new WorkflowMultipleIntakeStagesException();
            }
        }

        const maxPosition =
            workflow.stages.length > 0
                ? Math.max(...workflow.stages.map(s => s.position))
                : 0;

        return this.workflowStageRepository.create({
            workflowId: input.workflowId,
            name: input.name.trim(),
            kind: input.kind,
            position: maxPosition + 1,
        });
    }

    async updateStage(
        stageId: string,
        input: IWorkflowStageUpdateInput,
    ): Promise<IWorkflowStage> {
        const stage = await this.workflowStageRepository.findOneById(stageId);
        if (!stage) {
            throw new WorkflowStageNotFoundException();
        }

        const workflow = await this.getOneById(stage.workflowId);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        const updateData: Partial<IWorkflowStageInsert> = {};

        if (input.name !== undefined) {
            updateData.name = input.name.trim();
        }

        if (input.kind !== undefined && input.kind !== stage.kind) {
            if (stage.kind === EnumWorkflowStageKind.intake) {
                throw new WorkflowMissingIntakeException();
            }

            if (input.kind === EnumWorkflowStageKind.intake) {
                const hasIntake = workflow.stages.some(
                    s => s.kind === EnumWorkflowStageKind.intake,
                );
                if (hasIntake) {
                    throw new WorkflowMultipleIntakeStagesException();
                }
            }

            if (stage.kind === EnumWorkflowStageKind.review) {
                const personType = await this.personTypeDomain.getOneById(
                    workflow.personTypeId,
                );
                if (personType.isBuiltin) {
                    const reviewStages = workflow.stages.filter(
                        s => s.kind === EnumWorkflowStageKind.review,
                    );
                    if (reviewStages.length <= 1) {
                        throw new WorkflowReviewRequiredException();
                    }
                }
            }

            updateData.kind = input.kind;
        }

        if (Object.keys(updateData).length > 0) {
            const updated = await this.workflowStageRepository.updateById(
                stageId,
                updateData,
            );
            if (!updated) {
                throw new WorkflowStageNotFoundException();
            }

            return updated;
        }

        return stage;
    }

    async reorderStages(
        workflowId: string,
        stageIds: string[],
    ): Promise<IWorkflowStage[]> {
        const workflow = await this.getOneById(workflowId);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        const currentIds = workflow.stages.map(s => s.id);
        const updates = this.workflowUtil.validateReorder(currentIds, stageIds);
        if (!updates) {
            throw new WorkflowStageReorderInvalidException();
        }

        await this.databaseService.withTransaction(async tx => {
            await this.workflowStageRepository.reorderInTx(tx, updates);
        });

        return this.workflowStageRepository.findAllByWorkflowId(workflowId);
    }

    async deleteStage(stageId: string): Promise<void> {
        const stage = await this.workflowStageRepository.findOneById(stageId);
        if (!stage) {
            throw new WorkflowStageNotFoundException();
        }

        const workflow = await this.getOneById(stage.workflowId);

        if (workflow.eventId) {
            await this.assertEventNotArchived(workflow.eventId);
        }

        const count = await this.personDomain.countByStageId(stageId);
        if (count > 0) {
            throw new WorkflowStageHoldsEventPersonsException();
        }

        if (stage.kind === EnumWorkflowStageKind.intake) {
            throw new WorkflowMissingIntakeException();
        }

        if (stage.kind === EnumWorkflowStageKind.review) {
            const personType = await this.personTypeDomain.getOneById(
                workflow.personTypeId,
            );
            if (personType.isBuiltin) {
                const reviewStages = workflow.stages.filter(
                    s => s.kind === EnumWorkflowStageKind.review,
                );
                if (reviewStages.length <= 1) {
                    throw new WorkflowReviewRequiredException();
                }
            }
        }

        await this.workflowStageRepository.deleteById(stageId);
    }

    async getIntakeStage(workflowId: string): Promise<IWorkflowStage> {
        const workflow = await this.getOneById(workflowId);
        const intake = workflow.stages.find(
            s => s.kind === EnumWorkflowStageKind.intake,
        );
        if (!intake) {
            throw new WorkflowMissingIntakeException();
        }

        return intake;
    }

    async isDiscordIdRequired(workflowId: string): Promise<boolean> {
        const workflow = await this.getOneById(workflowId);
        const personType = await this.personTypeDomain.getOneById(
            workflow.personTypeId,
        );
        return personType.isBuiltin;
    }

    /** Only participants can be in a team (scope type rule 5). */
    async isParticipantWorkflow(workflowId: string): Promise<boolean> {
        const workflow = await this.getOneById(workflowId);
        const personType = await this.personTypeDomain.getOneById(
            workflow.personTypeId,
        );
        return personType.name === PersonBuiltinTypeKey.participant;
    }

    async moveToStage(params: IMoveToStageParams): Promise<IStageTransition> {
        const eventPerson = await this.personDomain.getEventPersonById(
            params.eventPersonId,
        );
        const targetStage = await this.workflowStageRepository.findOneById(
            params.toStageId,
        );
        if (!targetStage || targetStage.workflowId !== eventPerson.workflowId) {
            throw new WorkflowInvalidTransitionException(
                'Target stage does not belong to the event person workflow',
            );
        }

        const reviewKinds = [
            EnumWorkflowStageKind.accepted,
            EnumWorkflowStageKind.waitlisted,
            EnumWorkflowStageKind.rejected,
        ];
        if (
            reviewKinds.includes(targetStage.kind) &&
            !params.isReviewDecision
        ) {
            throw new WorkflowDecisionRequiredException();
        }

        return this.databaseService.withTransaction(async tx => {
            await this.personDomain.moveStageInTx(
                tx,
                params.eventPersonId,
                params.toStageId,
            );

            return this.stageTransitionRepository.createInTx(tx, {
                eventPersonId: params.eventPersonId,
                fromStageId: eventPerson.stageId,
                toStageId: params.toStageId,
                actor: params.actor,
                reason: params.reason ?? null,
            });
        });
    }

    async moveToKind(params: IMoveToKindParams): Promise<IStageTransition> {
        const eventPerson = await this.personDomain.getEventPersonById(
            params.eventPersonId,
        );
        const stages = await this.workflowStageRepository.findAllByWorkflowId(
            eventPerson.workflowId,
        );

        let targetStage: IWorkflowStage | undefined;
        if (params.targetStageId) {
            targetStage = stages.find(s => s.id === params.targetStageId);
            if (!targetStage || targetStage.kind !== params.kind) {
                throw new WorkflowInvalidTransitionException(
                    `Target stage does not match requested kind ${params.kind}`,
                );
            }
        } else {
            targetStage = stages.find(s => s.kind === params.kind);
        }

        if (!targetStage) {
            throw new WorkflowInvalidTransitionException(
                `No stage of kind ${params.kind} found in workflow`,
            );
        }

        return this.moveToStage({
            eventPersonId: params.eventPersonId,
            toStageId: targetStage.id,
            actor: params.actor,
            reason: params.reason,
            isReviewDecision: params.isReviewDecision,
        });
    }

    async getHistory(eventPersonId: string): Promise<IStageTransition[]> {
        await this.personDomain.getEventPersonById(eventPersonId);

        return this.stageTransitionRepository.findAllByEventPersonId(
            eventPersonId,
        );
    }

    /**
     * The stage an event person currently sits at, read inside the caller's
     * transaction with the event person row locked, so no concurrent stage
     * move can change it before the transaction ends.
     */
    async getEventPersonStageForUpdateInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IWorkflowStage> {
        const eventPerson =
            await this.personDomain.getEventPersonByIdForUpdateInTx(
                tx,
                eventPersonId,
            );
        const stage = await this.workflowStageRepository.findOneById(
            eventPerson.stageId,
        );
        if (!stage) {
            throw new WorkflowStageNotFoundException();
        }

        return stage;
    }

    /**
     * Moves an event person to a stage of `kind` inside the caller's
     * transaction, so a caller (review, check-in) writes its own row and the
     * stage move atomically. Throws when the workflow has no stage of that kind.
     * `targetStageId` picks the stage when a workflow has several of the kind.
     */
    async moveEventPersonToKindInTx(params: {
        tx: IDatabaseTransactionClient;
        eventPersonId: string;
        kind: EnumWorkflowStageKind;
        actor: string;
        reason?: string;
        isReviewDecision?: boolean;
        targetStageId?: string;
    }): Promise<IStageTransition> {
        const reviewKinds = [
            EnumWorkflowStageKind.accepted,
            EnumWorkflowStageKind.waitlisted,
            EnumWorkflowStageKind.rejected,
        ];
        if (reviewKinds.includes(params.kind) && !params.isReviewDecision) {
            throw new WorkflowDecisionRequiredException();
        }

        // Locked read through `tx`: `fromStageId` is the stage being left.
        const eventPerson =
            await this.personDomain.getEventPersonByIdForUpdateInTx(
                params.tx,
                params.eventPersonId,
            );
        const stages = await this.workflowStageRepository.findAllByWorkflowId(
            eventPerson.workflowId,
        );

        let targetStage: IWorkflowStage | undefined;
        if (params.targetStageId) {
            targetStage = stages.find(s => s.id === params.targetStageId);
            if (!targetStage || targetStage.kind !== params.kind) {
                throw new WorkflowInvalidTransitionException(
                    `Target stage does not match requested kind ${params.kind}`,
                );
            }
        } else {
            targetStage = stages.find(s => s.kind === params.kind);
        }

        if (!targetStage) {
            throw new WorkflowInvalidTransitionException(
                `No stage of kind ${params.kind} found in workflow`,
            );
        }

        await this.personDomain.moveStageInTx(
            params.tx,
            params.eventPersonId,
            targetStage.id,
        );

        return this.stageTransitionRepository.createInTx(params.tx, {
            eventPersonId: params.eventPersonId,
            fromStageId: eventPerson.stageId,
            toStageId: targetStage.id,
            actor: params.actor,
            reason: params.reason ?? null,
        });
    }

    async findStagesByWorkflowIds(
        workflowIds: string[],
    ): Promise<IWorkflowStage[]> {
        return this.workflowStageRepository.findAllByWorkflowIds(workflowIds);
    }

    async getStageById(stageId: string): Promise<IWorkflowStage | null> {
        return this.workflowStageRepository.findOneById(stageId);
    }
}
