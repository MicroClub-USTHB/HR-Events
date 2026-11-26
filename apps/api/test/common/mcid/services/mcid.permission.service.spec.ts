import type { ConfigService } from '@nestjs/config';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('McidPermissionService', () => {
    let server: FakeMcidServer;
    let permissionService: McidPermissionService;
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
        permissionService = new McidPermissionService(httpService);
    });

    it('checks single permission successfully', async () => {
        const allowed = await permissionService.checkPermission(
            '123456789012345678',
            'events.create',
        );
        expect(allowed).toBe(true);
    });

    it('checks batch permissions in ANY mode', async () => {
        const result = await permissionService.checkPermissionBatch(
            '123456789012345678',
            ['events.review', 'events.checkin'],
            'ANY',
        );

        expect(result.allowed).toBe(true);
        expect(result.matched).toEqual(['events.review', 'events.checkin']);
    });

    it('fetches all member permissions list', async () => {
        const permissions =
            await permissionService.getMemberPermissions('123456789012345678');

        expect(permissions).toContain('events.create');
        expect(permissions).toContain('events.review');
    });

    it('lowercases the names MCID returns, which are uppercased there', async () => {
        server.setOverride(200, {
            permissions: ['EVENTS.CHECKIN', 'MANAGE_GUILD'],
        });

        const permissions =
            await permissionService.getMemberPermissions('123456789012345678');

        expect(permissions).toEqual(['events.checkin', 'manage_guild']);
    });

    it('grants every event permission to an MCID administrator, as MCID checks do', async () => {
        server.setOverride(200, { permissions: ['ADMINISTRATOR'] });

        const permissions =
            await permissionService.getMemberPermissions('123456789012345678');

        expect(permissions).toEqual([
            'administrator',
            'events.create',
            'events.responses.read',
            'events.email.send',
            'events.review',
            'events.checkin',
            'events.templates.manage',
        ]);
    });
});
