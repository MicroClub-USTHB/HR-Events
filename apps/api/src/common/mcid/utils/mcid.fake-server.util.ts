import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import {
    SIGNATURE_HEADER,
    verifySignature,
} from '@common/mcid/utils/mcid.signature.util';

/** Signing secret the fake returns when it creates a project inbound webhook. */
const FakeIssuedWebhookSecret = 'whsec_new_secret';

export interface IFakeMcidOptions {
    webhookSecret?: string;
    /** Fixed port for local development; 0 (default) picks a free one. */
    port?: number;
    /** Granted project scopes for testing (defaults to standard project scopes). */
    scopes?: string[];
}

export class FakeMcidServer {
    private server = createServer((req, res) => {
        void this.handleRequest(req, res);
    });
    private port = 0;
    private readonly listenPort: number;
    private baseUrl = '';
    private overrideStatus: number | null = null;
    private overrideBody: unknown = null;
    private overrideQueue: Array<{ status: number; body?: unknown }> = [];
    private requestCount = 0;
    private createdCount = 0;
    private replays = new Map<string, unknown>();
    /** Project webhooks created through the fake: slug to id. */
    private webhookSlugs = new Map<string, string>();
    private webhookSecret =
        'whsec_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    private readonly initialScopes: string[];
    private scopes: Set<string>;

    constructor(options?: IFakeMcidOptions) {
        this.listenPort = options?.port ?? 0;
        if (options?.webhookSecret) {
            this.webhookSecret = options.webhookSecret;
        }
        this.initialScopes = options?.scopes ?? [
            'manage_inbound_webhooks',
            'read_inbound_submissions',
            'check_permissions',
        ];
        this.scopes = new Set(this.initialScopes);
    }

    private respondCreated(
        req: IncomingMessage,
        res: ServerResponse,
        build: (id: string) => unknown,
    ): void {
        const key = req.headers['idempotency-key'];
        const replayed = typeof key === 'string' ? this.replays.get(key) : null;
        this.createdCount++;
        const payload = replayed ?? build(`fake_${this.createdCount}`);
        if (typeof key === 'string') {
            this.replays.set(key, payload);
        }
        res.writeHead(201, {
            'Content-Type': 'application/json',
            ...(replayed ? { 'Idempotent-Replayed': 'true' } : {}),
        });
        res.end(JSON.stringify(payload));
    }

    private async handleRequest(req: IncomingMessage, res: ServerResponse) {
        const url = req.url ?? '';
        const parsedUrl = new URL(url, 'http://127.0.0.1');
        const pathname = parsedUrl.pathname;
        const query = parsedUrl.searchParams;
        const serverId = query.get('serverId');
        const method = req.method ?? 'GET';

        // Read raw body
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
        }
        const rawBody = Buffer.concat(chunks).toString('utf8');
        let body: Record<string, unknown> = {};
        try {
            if (rawBody) {
                body = JSON.parse(rawBody) as Record<string, unknown>;
            }
        } catch {
            // non-json or empty
        }

        this.requestCount++;

        const queued = this.overrideQueue.shift();
        if (queued) {
            res.writeHead(queued.status, {
                'Content-Type': 'application/json',
            });
            res.end(
                queued.body !== undefined ? JSON.stringify(queued.body) : '',
            );
            return;
        }

        if (this.overrideStatus !== null) {
            res.writeHead(this.overrideStatus, {
                'Content-Type': 'application/json',
            });
            res.end(
                this.overrideBody !== null
                    ? JSON.stringify(this.overrideBody)
                    : '',
            );
            return;
        }

        // Validate API Key header (except for health)
        const apiKey = req.headers['x-api-key'];
        if (!apiKey && url !== '/health') {
            res.writeHead(401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing API key' }));
            return;
        }

        // Route: Token exchange POST /api/auth/token
        if (method === 'POST' && url === '/api/auth/token') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    token: 'fake_jwt_token',
                    expiresAt: new Date(Date.now() + 3600000).toISOString(),
                    refreshToken: 'fake_refresh_token',
                    member: {
                        id: '123456789012345678',
                        username: 'fake_user',
                        globalName: 'Fake User',
                        displayName: 'Fake',
                        avatar: null,
                    },
                    roles: [
                        {
                            roleId: 'role_admin',
                            roleName: 'Admin',
                            roleColor: null,
                            rolePosition: 1,
                        },
                    ],
                }),
            );
            return;
        }

        // Route: POST /api/permissions/check-batch
        if (method === 'POST' && url === '/api/permissions/check-batch') {
            const mode = body.mode ?? 'ANY';
            res.writeHead(200, { 'Content-Type': 'application/json' });
            if (mode === 'ALL') {
                res.end(JSON.stringify({ allowed: true, missing: [] }));
            } else {
                res.end(
                    JSON.stringify({
                        allowed: true,
                        matched: (
                            (body.permissions as string[] | undefined) ?? []
                        ).map(permission => permission.toUpperCase()),
                    }),
                );
            }
            return;
        }

        // Route: POST /api/permissions/check
        if (method === 'POST' && url === '/api/permissions/check') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ allowed: true, source: 'fake' }));
            return;
        }

        // Route: GET /api/permissions/:serverId/:discordId
        if (
            method === 'GET' &&
            /^\/api\/permissions\/[^/]+\/[^/]+$/.test(url)
        ) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    // MCID uppercases permission names.
                    permissions: [
                        'EVENTS.CREATE',
                        'EVENTS.REVIEW',
                        'EVENTS.CHECKIN',
                        'EVENTS.RESPONSES.READ',
                        'EVENTS.EMAIL.SEND',
                    ],
                }),
            );
            return;
        }

        // Route: GET /api/servers/:serverId/members/:discordId
        if (
            method === 'GET' &&
            /^\/api\/servers\/[^/]+\/members\/[^/]+$/.test(url)
        ) {
            const parts = url.split('/');
            const discordId = parts[parts.length - 1];

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    discordId,
                    username: 'club_member_jane',
                    globalName: 'Jane Doe',
                    displayName: 'Jane',
                    avatar: null,
                    isClubMember: true,
                    joinedAt: '2025-01-15T10:00:00.000Z',
                    roles: [
                        {
                            id: 'role_staff',
                            name: 'Staff',
                            color: 16711680,
                            position: 2,
                        },
                    ],
                }),
            );
            return;
        }

        // Route: POST /api/inbound-webhooks/:id/submit
        if (
            method === 'POST' &&
            /^\/api\/inbound-webhooks\/[^/]+\/submit$/.test(url)
        ) {
            const sigHeader = req.headers[SIGNATURE_HEADER] as
                string | undefined;
            let sigResult = verifySignature({
                header: sigHeader,
                secret: this.webhookSecret,
                rawBody,
            });

            // A webhook created through the fake is signed with the secret it issued.
            if (!sigResult.ok) {
                sigResult = verifySignature({
                    header: sigHeader,
                    secret: FakeIssuedWebhookSecret,
                    rawBody,
                });
            }

            if (!sigResult.ok) {
                res.writeHead(401, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'InvalidSignature',
                        reason: sigResult.reason,
                    }),
                );
                return;
            }

            res.writeHead(201, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ id: 'sub_123', accepted: true }));
            return;
        }

        // Route: GET /api/project/inbound-webhooks
        if (method === 'GET' && pathname === '/api/project/inbound-webhooks') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    items: [
                        {
                            id: 'wh_fake_1',
                            name: 'Registration Form',
                            slug: 'reg-form',
                            schema: {},
                        },
                    ],
                    total: 1,
                }),
            );
            return;
        }

        // Route: GET /api/project/inbound-webhooks/:id/submissions/:submissionId
        if (
            method === 'GET' &&
            /^\/api\/project\/inbound-webhooks\/[^/]+\/submissions\/[^/]+$/.test(
                pathname,
            )
        ) {
            if (!serverId) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing serverId query parameter',
                    }),
                );
                return;
            }
            if (!this.scopes.has('read_inbound_submissions')) {
                res.writeHead(403, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing read_inbound_submissions scope',
                    }),
                );
                return;
            }
            const parts = pathname.split('/');
            const subId = parts[parts.length - 1];
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    id: subId,
                    receivedAt: '2026-10-24T00:00:00.000Z',
                    payload: { email: 'staff@microclub.dz' },
                }),
            );
            return;
        }

        // Route: GET /api/project/inbound-webhooks/:id/submissions
        if (
            method === 'GET' &&
            /^\/api\/project\/inbound-webhooks\/[^/]+\/submissions$/.test(
                pathname,
            )
        ) {
            if (!serverId) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing serverId query parameter',
                    }),
                );
                return;
            }
            if (!this.scopes.has('read_inbound_submissions')) {
                res.writeHead(403, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing read_inbound_submissions scope',
                    }),
                );
                return;
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    items: [
                        {
                            id: 'sub_fake_1',
                            receivedAt: '2026-10-24T00:00:00.000Z',
                            payload: { email: 'staff@microclub.dz' },
                        },
                    ],
                    submissions: [
                        {
                            id: 'sub_fake_1',
                            receivedAt: '2026-10-24T00:00:00.000Z',
                            payload: { email: 'staff@microclub.dz' },
                        },
                    ],
                    nextCursor: null,
                }),
            );
            return;
        }

        // Route: POST /api/project/inbound-webhooks
        if (method === 'POST' && pathname === '/api/project/inbound-webhooks') {
            if (!serverId) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing serverId query parameter',
                    }),
                );
                return;
            }
            if (!this.scopes.has('manage_inbound_webhooks')) {
                res.writeHead(403, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing manage_inbound_webhooks scope',
                    }),
                );
                return;
            }
            // MCID keeps one webhook per slug in a project.
            const slug = typeof body.slug === 'string' ? body.slug : 'new-slug';
            if (this.webhookSlugs.has(slug)) {
                res.writeHead(409, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({ message: 'Slug already used in project' }),
                );
                return;
            }
            const id = `wh_new_${this.webhookSlugs.size + 1}`;
            this.webhookSlugs.set(slug, id);
            res.writeHead(201, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({ id, slug, secret: FakeIssuedWebhookSecret }),
            );
            return;
        }

        // Route: PATCH /api/project/inbound-webhooks/:id
        const patched = /^\/api\/project\/inbound-webhooks\/([^/]+)$/.exec(
            pathname,
        );
        if (method === 'PATCH' && patched) {
            if (!serverId) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing serverId query parameter',
                    }),
                );
                return;
            }
            if (!this.scopes.has('manage_inbound_webhooks')) {
                res.writeHead(403, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing manage_inbound_webhooks scope',
                    }),
                );
                return;
            }
            const id = patched[1];
            const slug = [...this.webhookSlugs].find(
                ([, webhookId]) => webhookId === id,
            )?.[0];
            if (!slug) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: 'Webhook not found' }));
                return;
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    id,
                    name: body.name ?? slug,
                    slug,
                    schema: body.schema ?? {},
                    active: true,
                    createdAt: '2026-11-18T00:00:00.000Z',
                }),
            );
            return;
        }

        // Route: POST /api/project/inbound-webhooks/:id/rotate-secret
        if (
            method === 'POST' &&
            /^\/api\/project\/inbound-webhooks\/[^/]+\/rotate-secret$/.test(
                pathname,
            )
        ) {
            if (!serverId) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing serverId query parameter',
                    }),
                );
                return;
            }
            if (!this.scopes.has('manage_inbound_webhooks')) {
                res.writeHead(403, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({
                        error: 'Missing manage_inbound_webhooks scope',
                    }),
                );
                return;
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    secret: 'whsec_rotated_secret',
                    signingSecret: 'whsec_rotated_secret',
                }),
            );
            return;
        }

        // Routes: POST /api/servers/:serverId/{categories,channels,roles,scheduled-events}
        const created =
            /^\/api\/servers\/[^/]+\/(categories|channels|roles|scheduled-events)$/.exec(
                url,
            );
        if (method === 'POST' && created) {
            // MCID refuses a category or channel create without the key.
            if (
                (created[1] === 'categories' || created[1] === 'channels') &&
                typeof req.headers['idempotency-key'] !== 'string'
            ) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(
                    JSON.stringify({ message: 'Idempotency-Key is required' }),
                );
                return;
            }
            this.respondCreated(req, res, id => ({
                id,
                name: body.name ?? created[1],
            }));
            return;
        }

        // Route: POST /api/servers/:serverId/channels/:channelId/invites
        if (
            method === 'POST' &&
            /^\/api\/servers\/[^/]+\/channels\/[^/]+\/invites$/.test(url)
        ) {
            this.respondCreated(req, res, id => ({
                code: id,
                url: `https://discord.gg/${id}`,
                expiresAt: null,
            }));
            return;
        }

        // Route: PUT /api/servers/:serverId/members/:discordId/roles/:roleId
        if (
            method === 'PUT' &&
            /^\/api\/servers\/[^/]+\/members\/[^/]+\/roles\/[^/]+$/.test(url)
        ) {
            res.writeHead(204);
            res.end();
            return;
        }

        // Route: DELETE /api/servers/:serverId/members/:discordId/roles/:roleId
        if (
            method === 'DELETE' &&
            /^\/api\/servers\/[^/]+\/members\/[^/]+\/roles\/[^/]+$/.test(url)
        ) {
            res.writeHead(204);
            res.end();
            return;
        }

        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: `Not found: ${method} ${url}` }));
    }

    setOverride(status: number, body: unknown = null) {
        this.overrideStatus = status;
        this.overrideBody = body;
    }

    setOverrideQueue(queue: Array<{ status: number; body?: unknown }>) {
        this.overrideQueue = [...queue];
    }

    getRequestCount(): number {
        return this.requestCount;
    }

    resetRequestCount() {
        this.requestCount = 0;
    }

    setScopes(scopes: string[]) {
        this.scopes = new Set(scopes);
    }

    getScopes(): string[] {
        return Array.from(this.scopes);
    }

    clearOverride() {
        this.overrideStatus = null;
        this.overrideBody = null;
        this.overrideQueue = [];
        this.requestCount = 0;
        this.scopes = new Set(this.initialScopes);
        this.webhookSlugs.clear();
    }

    async start(): Promise<string> {
        return new Promise(resolve => {
            this.server.listen(this.listenPort, '127.0.0.1', () => {
                const addr = this.server.address();
                if (typeof addr === 'object' && addr !== null) {
                    this.port = addr.port;
                    this.baseUrl = `http://127.0.0.1:${this.port}`;
                    resolve(this.baseUrl);
                }
            });
        });
    }

    async stop(): Promise<void> {
        return new Promise((resolve, reject) => {
            this.server.close(err => (err ? reject(err) : resolve()));
        });
    }

    getBaseUrl(): string {
        return this.baseUrl;
    }
}
