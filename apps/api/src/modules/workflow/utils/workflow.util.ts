import { Injectable } from '@nestjs/common';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';

@Injectable()
export class WorkflowUtil {
    mapDto(workflow: IWorkflow): WorkflowDto {
        return { id: workflow.id, name: workflow.name };
    }
}
