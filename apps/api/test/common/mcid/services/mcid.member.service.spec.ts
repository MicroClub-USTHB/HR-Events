import type { ConfigService } from '@nestjs/config';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('McidMemberService', () => {
    let server: FakeMcidServer;
    let memberService: McidMemberService;
    let baseUrl: string;

    beforeAll(async () => {
        server = new FakeMcidServer();
        baseUrl = await server.start();
    });

    afterAll(async () => {
        await server.stop();
    });

    beforeEach(() => {
        server.clearOverride();
        const mockConfigService = {
            getOrThrow: vi.fn().mockReturnValue({
                baseUrl,
                apiKey: 'test_api_key',
                projectId: 'proj_123',
                serverId: 'serv_123',
                redirectUri: 'http://localhost:3000/callback',
                timeoutMs: 2000,
            }),
        } as unknown as ConfigService;

        const httpService = new McidHttpService(mockConfigService);
        memberService = new McidMemberService(httpService);
    });

    it('fetches member and verifies isClubMember and roles', async () => {
        const member = await memberService.getMember('123456789012345678');

        expect(member.discordId).toBe('123456789012345678');
        expect(member.username).toBe('club_member_jane');
        expect(member.isClubMember).toBe(true);
        expect(member.roles).toHaveLength(1);
        expect(member.roles[0].name).toBe('Staff');
    });
});
