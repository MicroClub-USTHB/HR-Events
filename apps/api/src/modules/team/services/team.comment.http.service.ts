import { Injectable } from '@nestjs/common';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { TeamCommentDomain } from '@modules/team/domains/team.comment.domain';
import type { TeamCommentDto } from '@modules/team/dtos/team.comment.dto';
import type { TeamCommentCreateRequestDto } from '@modules/team/dtos/request/team.comment.create.request.dto';
import type { TeamCommentGetRequestDto } from '@modules/team/dtos/request/team.comment.get.request.dto';
import type { TeamGetRequestDto } from '@modules/team/dtos/request/team.get.request.dto';
import type { ITeamComment } from '@modules/team/interfaces/team.comment.interface';

@Injectable()
export class TeamCommentHttpService {
    constructor(
        private readonly teamCommentDomain: TeamCommentDomain,
        private readonly mcidMemberService: McidMemberService,
    ) {}

    private mapDto(comment: ITeamComment): TeamCommentDto {
        return {
            id: comment.id,
            teamId: comment.teamId,
            authorDiscordId: comment.authorDiscordId,
            authorName: comment.authorName,
            body: comment.body,
            createdAt: comment.createdAt.toISOString(),
        };
    }

    /** The name the author goes by in the club; their Discord ID when MCID cannot say. */
    private async authorName(discordId: string): Promise<string> {
        try {
            const member = await this.mcidMemberService.getMember(discordId);

            return member.displayName ?? member.globalName ?? member.username;
        } catch {
            return discordId;
        }
    }

    async getListByTeamId({
        id,
    }: TeamGetRequestDto): Promise<IResponseReturn<TeamCommentDto[]>> {
        const comments = await this.teamCommentDomain.getListByTeamId(id);

        return { data: comments.map(comment => this.mapDto(comment)) };
    }

    async create(
        { id }: TeamGetRequestDto,
        dto: TeamCommentCreateRequestDto,
        discordId: string,
    ): Promise<IResponseReturn<TeamCommentDto>> {
        const name = await this.authorName(discordId);
        const comment = await this.teamCommentDomain.create(
            id,
            { discordId, name },
            dto.body,
        );

        return { data: this.mapDto(comment) };
    }

    async delete({
        id,
    }: TeamCommentGetRequestDto): Promise<IResponseReturn<TeamCommentDto>> {
        const comment = await this.teamCommentDomain.delete(id);

        return { data: this.mapDto(comment) };
    }
}
