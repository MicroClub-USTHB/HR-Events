import { McidDiscordService } from '@common/mcid/services/mcid.discord.service';
import type { McidHttpService } from '@common/mcid/services/mcid.http.service';

describe('McidDiscordService', () => {
    let service: McidDiscordService;
    let mockHttp: {
        post: ReturnType<typeof vi.fn>;
        put: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
        mockHttp = {
            post: vi.fn(),
            put: vi.fn(),
            delete: vi.fn(),
        };
        service = new McidDiscordService(
            mockHttp as unknown as McidHttpService,
        );
    });

    it('creates a category with idempotency key', async () => {
        mockHttp.post.mockResolvedValue({ id: 'cat_123', name: 'Events' });

        const result = await service.createCategory('server_1', {
            name: 'Events',
            idempotencyKey: 'idem_key_1',
        });

        expect(result.id).toBe('cat_123');
        expect(mockHttp.post).toHaveBeenCalledWith(
            '/api/servers/server_1/categories',
            { name: 'Events' },
            expect.anything(),
            { 'Idempotency-Key': 'idem_key_1' },
        );
    });

    it('creates a channel', async () => {
        mockHttp.post.mockResolvedValue({ id: 'chan_123', name: 'general' });

        const result = await service.createChannel('server_1', {
            name: 'general',
            type: 'text',
            parentId: 'cat_123',
            idempotencyKey: 'idem_key_2',
        });

        expect(result.id).toBe('chan_123');
        expect(mockHttp.post).toHaveBeenCalledWith(
            '/api/servers/server_1/channels',
            { name: 'general', type: 'text', parentId: 'cat_123' },
            expect.anything(),
            { 'Idempotency-Key': 'idem_key_2' },
        );
    });

    it('sends no idempotency header when no key is given', async () => {
        mockHttp.post.mockResolvedValue({ id: 'cat_1' });

        await service.createCategory('server_1', { name: 'Events' });

        expect(mockHttp.post).toHaveBeenCalledWith(
            '/api/servers/server_1/categories',
            { name: 'Events' },
            expect.anything(),
            undefined,
        );
    });

    it('creates a role', async () => {
        mockHttp.post.mockResolvedValue({
            id: 'role_123',
            name: 'Participant',
        });

        const result = await service.createRole('server_1', {
            name: 'Participant',
            color: 0xff0000,
        });

        expect(result.id).toBe('role_123');
    });

    it('creates a scheduled event', async () => {
        mockHttp.post.mockResolvedValue({ id: 'event_123', name: 'Hackathon' });

        const result = await service.createScheduledEvent('server_1', {
            name: 'Hackathon',
            startsAt: '2026-11-01T10:00:00.000Z',
            idempotencyKey: 'idem_key_3',
        });

        expect(result.id).toBe('event_123');
        expect(mockHttp.post).toHaveBeenCalledWith(
            '/api/servers/server_1/scheduled-events',
            { name: 'Hackathon', startsAt: '2026-11-01T10:00:00.000Z' },
            expect.anything(),
            { 'Idempotency-Key': 'idem_key_3' },
        );
    });

    it('creates an invite for a channel', async () => {
        mockHttp.post.mockResolvedValue({
            code: 'abc123',
            url: 'https://discord.gg/abc123',
        });

        const result = await service.createInvite('server_1', 'chan_1', {
            maxAgeSeconds: 604800,
            idempotencyKey: 'idem_key_4',
        });

        expect(result.url).toBe('https://discord.gg/abc123');
        expect(mockHttp.post).toHaveBeenCalledWith(
            '/api/servers/server_1/channels/chan_1/invites',
            { maxAgeSeconds: 604800 },
            expect.anything(),
            { 'Idempotency-Key': 'idem_key_4' },
        );
    });

    it('assigns and removes roles', async () => {
        mockHttp.put.mockResolvedValue(undefined);
        mockHttp.delete.mockResolvedValue(undefined);

        await service.assignRole('server_1', 'discord_1', 'role_1');
        await service.removeRole('server_1', 'discord_1', 'role_1');

        expect(mockHttp.put).toHaveBeenCalledWith(
            '/api/servers/server_1/members/discord_1/roles/role_1',
            {},
        );
        expect(mockHttp.delete).toHaveBeenCalledWith(
            '/api/servers/server_1/members/discord_1/roles/role_1',
        );
    });
});
