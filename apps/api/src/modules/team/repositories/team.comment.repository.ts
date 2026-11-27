import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ITeamComment,
    ITeamCommentInsertData,
} from '@modules/team/interfaces/team.comment.interface';
import type { ITeamCommentRepository } from '@modules/team/interfaces/team.comment.repository.interface';
import { teamCommentTable } from '@modules/team/tables/team.comment.table';

@Injectable()
export class TeamCommentRepository implements ITeamCommentRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findAllByTeamId(teamId: string): Promise<ITeamComment[]> {
        return this.databaseService.client
            .select()
            .from(teamCommentTable)
            .where(eq(teamCommentTable.teamId, teamId))
            .orderBy(asc(teamCommentTable.createdAt), asc(teamCommentTable.id));
    }

    async findOneById(id: string): Promise<ITeamComment | null> {
        const rows = await this.databaseService.client
            .select()
            .from(teamCommentTable)
            .where(eq(teamCommentTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: ITeamCommentInsertData): Promise<ITeamComment> {
        const rows = await this.databaseService.client
            .insert(teamCommentTable)
            .values(data)
            .returning();

        return rows[0] as ITeamComment;
    }

    async deleteById(id: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(teamCommentTable)
            .where(eq(teamCommentTable.id, id))
            .returning({ id: teamCommentTable.id });

        return rows.length > 0;
    }
}
