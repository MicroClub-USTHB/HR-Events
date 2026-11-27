import { Injectable } from '@nestjs/common';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamCommentNotFoundException } from '@modules/team/exceptions/team.comment-not-found.exception';
import type { ITeamComment } from '@modules/team/interfaces/team.comment.interface';
import { TeamCommentRepository } from '@modules/team/repositories/team.comment.repository';

@Injectable()
export class TeamCommentDomain {
    constructor(
        private readonly teamCommentRepository: TeamCommentRepository,
        private readonly teamDomain: TeamDomain,
    ) {}

    async getListByTeamId(teamId: string): Promise<ITeamComment[]> {
        await this.teamDomain.getOneById(teamId);

        return this.teamCommentRepository.findAllByTeamId(teamId);
    }

    /** A comment stays possible on an archived team: HR may still want to explain why it was archived. */
    async create(
        teamId: string,
        author: { discordId: string; name: string },
        body: string,
    ): Promise<ITeamComment> {
        await this.teamDomain.getOneById(teamId);

        return this.teamCommentRepository.create({
            teamId,
            authorDiscordId: author.discordId,
            authorName: author.name,
            body: body.trim(),
        });
    }

    async delete(id: string): Promise<ITeamComment> {
        const comment = await this.teamCommentRepository.findOneById(id);
        if (!comment) {
            throw new TeamCommentNotFoundException();
        }
        await this.teamCommentRepository.deleteById(id);

        return comment;
    }
}
