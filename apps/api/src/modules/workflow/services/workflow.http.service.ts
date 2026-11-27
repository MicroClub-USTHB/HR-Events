import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { WorkflowGetRequestDto } from '@modules/workflow/dtos/request/workflow.get.request.dto';
import type { WorkflowHistoryRequestDto } from '@modules/workflow/dtos/request/workflow.history.request.dto';
import type { WorkflowListRequestDto } from '@modules/workflow/dtos/request/workflow.list.request.dto';
import type { WorkflowSeedDefaultsRequestDto } from '@modules/workflow/dtos/request/workflow.seed-defaults.request.dto';
import type { WorkflowStageCreateRequestDto } from '@modules/workflow/dtos/request/workflow.stage.create.request.dto';
import type { WorkflowStageGetRequestDto } from '@modules/workflow/dtos/request/workflow.stage.get.request.dto';
import type { WorkflowStageReorderRequestDto } from '@modules/workflow/dtos/request/workflow.stage.reorder.request.dto';
import type { WorkflowStageUpdateRequestDto } from '@modules/workflow/dtos/request/workflow.stage.update.request.dto';
import type { WorkflowUpdateRequestDto } from '@modules/workflow/dtos/request/workflow.update.request.dto';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import type { WorkflowStageDto } from '@modules/workflow/dtos/workflow.stage.dto';
import type { StageTransitionDto } from '@modules/workflow/dtos/workflow.transition.dto';
import type { IWorkflowWithStages } from '@modules/workflow/interfaces/workflow.interface';
import type { IWorkflowStage } from '@modules/workflow/interfaces/workflow.stage.interface';
import type { IStageTransition } from '@modules/workflow/interfaces/workflow.transition.interface';

@Injectable()
export class WorkflowHttpService {
    constructor(private readonly workflowDomain: WorkflowDomain) {}

    private mapStage(stage: IWorkflowStage): WorkflowStageDto {
        return {
            id: stage.id,
            workflowId: stage.workflowId,
            name: stage.name,
            kind: stage.kind,
            position: stage.position,
            createdAt: stage.createdAt.toISOString(),
            updatedAt: stage.updatedAt.toISOString(),
        };
    }

    private mapWorkflow(workflow: IWorkflowWithStages): WorkflowDto {
        return {
            id: workflow.id,
            eventId: workflow.eventId,
            name: workflow.name,
            personTypeId: workflow.personTypeId,
            isDefault: workflow.isDefault,
            stages: workflow.stages.map(s => this.mapStage(s)),
            createdAt: workflow.createdAt.toISOString(),
            updatedAt: workflow.updatedAt.toISOString(),
        };
    }

    private mapTransition(transition: IStageTransition): StageTransitionDto {
        return {
            id: transition.id,
            eventPersonId: transition.eventPersonId,
            fromStageId: transition.fromStageId,
            toStageId: transition.toStageId,
            actor: transition.actor,
            reason: transition.reason,
            createdAt: transition.createdAt.toISOString(),
        };
    }

    async getListByStaff(
        query: WorkflowListRequestDto,
    ): Promise<IResponseReturn<WorkflowDto[]>> {
        const workflows = await this.workflowDomain.getListByStaff(
            query.eventId,
        );

        return {
            data: workflows.map(w => this.mapWorkflow(w)),
        };
    }

    async getOneById(
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.getOneById(params.id);

        return {
            data: this.mapWorkflow(workflow),
        };
    }

    async create(
        dto: WorkflowCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.create(dto);

        return {
            data: this.mapWorkflow(workflow),
        };
    }

    async seedDefaults(
        dto: WorkflowSeedDefaultsRequestDto,
    ): Promise<IResponseReturn<WorkflowDto[]>> {
        const workflows = await this.workflowDomain.seedEventFromDefaults(
            dto.eventId,
        );

        return {
            data: workflows.map(w => this.mapWorkflow(w)),
        };
    }

    async update(
        params: WorkflowGetRequestDto,
        dto: WorkflowUpdateRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.update(params.id, dto);

        return {
            data: this.mapWorkflow(workflow),
        };
    }

    async delete(
        params: WorkflowGetRequestDto,
    ): Promise<IResponseReturn<WorkflowDto>> {
        const workflow = await this.workflowDomain.getOneById(params.id);
        await this.workflowDomain.delete(params.id);

        return {
            data: this.mapWorkflow(workflow),
        };
    }

    async createStage(
        dto: WorkflowStageCreateRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        const stage = await this.workflowDomain.createStage(dto);

        return {
            data: this.mapStage(stage),
        };
    }

    async updateStage(
        params: WorkflowStageGetRequestDto,
        dto: WorkflowStageUpdateRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        const stage = await this.workflowDomain.updateStage(
            params.stageId,
            dto,
        );

        return {
            data: this.mapStage(stage),
        };
    }

    async reorderStages(
        params: WorkflowGetRequestDto,
        dto: WorkflowStageReorderRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto[]>> {
        const stages = await this.workflowDomain.reorderStages(
            params.id,
            dto.stageIds,
        );

        return {
            data: stages.map(s => this.mapStage(s)),
        };
    }

    async deleteStage(
        params: WorkflowStageGetRequestDto,
    ): Promise<IResponseReturn<WorkflowStageDto>> {
        const stage = await this.workflowDomain.updateStage(params.stageId, {});
        await this.workflowDomain.deleteStage(params.stageId);

        return {
            data: this.mapStage(stage),
        };
    }

    async getHistory(
        params: WorkflowHistoryRequestDto,
    ): Promise<IResponseReturn<StageTransitionDto[]>> {
        const transitions = await this.workflowDomain.getHistory(
            params.eventPersonId,
        );

        return {
            data: transitions.map(t => this.mapTransition(t)),
        };
    }
}
