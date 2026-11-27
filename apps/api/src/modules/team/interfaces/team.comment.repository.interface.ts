import type {
    ITeamComment,
    ITeamCommentInsertData,
} from '@modules/team/interfaces/team.comment.interface';

export interface ITeamCommentRepository {
    /** The team's comments, oldest first. */
    findAllByTeamId(teamId: string): Promise<ITeamComment[]>;
    findOneById(id: string): Promise<ITeamComment | null>;
    create(data: ITeamCommentInsertData): Promise<ITeamComment>;
    deleteById(id: string): Promise<boolean>;
}
