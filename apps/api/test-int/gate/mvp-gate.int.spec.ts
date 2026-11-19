import { createHmac } from 'node:crypto';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import request from 'supertest';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';
import { seedEmailTemplates } from '@migration/email-templates.util';
import { seedPersonTypes } from '@migration/person-types.util';
import { seedWorkflows } from '@migration/workflows.util';
import { EmailSendDomain } from '@modules/email/domains/email.send.domain';
import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('MVP Gate: One Internal Event Runs End to End (Rehearsal Suite)', () => {
    let app: INestApplication;
    let fakeMcid: FakeMcidServer;
    let basePool: Pool;
    let pool: Pool;
    let emailSendDomain: EmailSendDomain;
    let submissionDomain: SubmissionDomain;

    const sessionSecret =
        'gate_session_secret_0123456789abcdef0123456789abcdef';
    const hrDiscordId = '111111111111111111';
    const unauthorizedDiscordId = '999999999999999999';
    const volunteerDiscordId = '222222222222222222';
    const staffDiscordId = '333333333333333333';
    const outageHrDiscordId = '777777777777777777';
    const outageVolunteerDiscordId = '666666666666666666';
    const checkinOnlyDiscordId = '444444444444444444';
    const unknownId = '00000000-0000-4000-8000-000000000000';

    const makeSessionCookie = (payload: {
        discordId: string;
        expiresAt?: number;
        cachedCheckinGrant?: boolean;
    }) => {
        const data = {
            discordId: payload.discordId,
            expiresAt:
                payload.expiresAt ?? Math.floor(Date.now() / 1000) + 7200,
            ...(payload.cachedCheckinGrant !== undefined
                ? { cachedCheckinGrant: payload.cachedCheckinGrant }
                : {}),
        };
        const json = JSON.stringify(data);
        const encoded = Buffer.from(json, 'utf8').toString('base64url');
        const sig = createHmac('sha256', sessionSecret)
            .update(encoded)
            .digest('hex');
        return `hr_session=${encoded}.${sig}`;
    };

    let hrCookie: string;
    let volunteerCookie: string;
    let unauthorizedCookie: string;
    let outageHrCookie: string;
    let outageVolunteerCookie: string;
    let checkinOnlyCookie: string;

    // Track shared IDs throughout the full lifecycle
    let phaseId: string;
    let eventId: string;
    let participantPersonTypeId: string;
    let staffPersonTypeId: string;
    let participantWorkflowId: string;
    let staffWorkflowId: string;
    let intakeStageId: string;
    let acceptedStageId: string;
    let waitlistedStageId: string;
    let rejectedStageId: string;
    let registrationFormId: string;
    let registrationFormSlug: string;
    let staffFormId: string;
    let staffFormSlug: string;
    let feedbackFormId: string;
    let feedbackFormSlug: string;
    let aliceEventPersonId: string;
    let aliceSubmissionId: string;
    let aliceQrToken: string;
    let bobGuestEventPersonId: string;
    let charlieEventPersonId: string;
    let charlieSubmissionId: string;
    let eveEventPersonId: string;
    let eveSubmissionId: string;
    let frankStaffEventPersonId: string;
    let frankStaffSubmissionId: string;

    beforeAll(async () => {
        fakeMcid = new FakeMcidServer({
            scopes: [
                'manage_inbound_webhooks',
                'read_inbound_submissions',
                'check_permissions',
            ],
        });
        const fakeMcidUrl = await fakeMcid.start();

        const baseDbUrl = readDatabaseUrl();
        basePool = new Pool({ connectionString: baseDbUrl });
        await basePool.query('CREATE SCHEMA IF NOT EXISTS mvp_gate');

        const gateDbUrl = baseDbUrl.includes('?')
            ? `${baseDbUrl}&options=-c%20search_path%3Dmvp_gate`
            : `${baseDbUrl}?options=-c%20search_path%3Dmvp_gate`;

        pool = new Pool({ connectionString: gateDbUrl });

        // Run migrations in the isolated mvp_gate schema
        const db = drizzle(pool);
        await migrate(db, {
            migrationsFolder: resolve(__dirname, '../../drizzle'),
            migrationsSchema: 'mvp_gate',
        });

        // Ensure database seeds exist in the isolated schema
        await seedPersonTypes(db);
        await seedEmailTemplates(db);
        await seedWorkflows(db);

        // Configure environment for the app
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = gateDbUrl;
        process.env.SESSION_SECRET = sessionSecret;
        process.env.SECRETS_ENCRYPTION_KEY =
            '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        process.env.MCID_BASE_URL = fakeMcidUrl;
        process.env.MCID_API_KEY = 'gate_test_mcid_api_key';
        process.env.MCID_PROJECT_ID = '00000000-0000-0000-0000-000000000001';
        process.env.MCID_SERVER_ID = 'dev_mcid_server_id';
        process.env.MCID_WEBHOOK_SECRET =
            'whsec_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        process.env.WORKERS_ENABLED = 'false'; // explicit manual ticks in tests
        process.env.EMAIL_PROVIDER = 'log';

        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();

        emailSendDomain = app.get(EmailSendDomain);
        submissionDomain = app.get(SubmissionDomain);

        hrCookie = makeSessionCookie({ discordId: hrDiscordId });
        volunteerCookie = makeSessionCookie({
            discordId: volunteerDiscordId,
            cachedCheckinGrant: true,
        });
        unauthorizedCookie = makeSessionCookie({
            discordId: unauthorizedDiscordId,
        });
        outageHrCookie = makeSessionCookie({ discordId: outageHrDiscordId });
        outageVolunteerCookie = makeSessionCookie({
            discordId: outageVolunteerDiscordId,
            cachedCheckinGrant: true,
        });
        checkinOnlyCookie = makeSessionCookie({
            discordId: checkinOnlyDiscordId,
        });
    });

    afterAll(async () => {
        await app.close();
        await fakeMcid.stop();
        await pool.end();
        await basePool.query('DROP SCHEMA IF EXISTS mvp_gate CASCADE');
        await basePool.end();
    });

    // -------------------------------------------------------------------------
    // 1. Auth & Access Boundary
    // -------------------------------------------------------------------------
    describe('1. Auth & Access Verification', () => {
        it('refuses unauthenticated calls to protected staff endpoints (401)', async () => {
            const res = await request(app.getHttpServer()).get(
                '/v1/staff/event/list',
            );
            expect(res.status).toBe(401);
            expect(res.body.statusCodeKey).toBe('unauthorized');
        });

        it('refuses a member who has no event permissions (403)', async () => {
            fakeMcid.setOverrideQueue([
                { status: 200, body: { permissions: [] } },
            ]);

            const res = await request(app.getHttpServer())
                .get('/v1/staff/event/list')
                .set('Cookie', unauthorizedCookie);

            expect(res.status).toBe(403);
            expect(res.body.statusCodeKey).toBe('forbidden');
        });

        it('authenticates HR staff and allows dashboard access (200)', async () => {
            const res = await request(app.getHttpServer())
                .get('/v1/staff/auth/me')
                .set('Cookie', hrCookie);

            expect(res.status).toBe(200);
            expect(res.body.data.discordId).toBe(hrDiscordId);
            expect(res.body.data.permissions).toContain('events.create');
        });

        it('refuses a check-in-only volunteer on every other protected endpoint (403)', async () => {
            fakeMcid.setOverrideQueue([
                { status: 200, body: { permissions: ['EVENTS.CHECKIN'] } },
            ]);

            const calls: Array<[method: 'get' | 'post', path: string]> = [
                ['post', '/v1/staff/event-phase/create'],
                ['post', '/v1/staff/event/create'],
                ['post', '/v1/staff/form/create'],
                ['post', `/v1/staff/submission/pull/${unknownId}`],
                ['get', `/v1/staff/submission/list?formId=${unknownId}`],
                ['post', '/v1/staff/review/decide'],
                ['post', '/v1/staff/review/add-directly'],
                ['post', '/v1/staff/email/preview'],
                ['post', '/v1/staff/email/send'],
            ];

            for (const [method, path] of calls) {
                const res = await request(app.getHttpServer())
                    [method](path)
                    .set('Cookie', checkinOnlyCookie)
                    .send({});
                expect({ path, status: res.status }).toEqual({
                    path,
                    status: 403,
                });
            }
        });
    });

    // -------------------------------------------------------------------------
    // 2. Event, Phase, Teams & Staff Setup
    // -------------------------------------------------------------------------
    describe('2. Event Creation & Setup', () => {
        it('creates an event phase', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/event-phase/create')
                .set('Cookie', hrCookie)
                .send({ name: `Registrations_${Date.now()}` });

            expect(res.status).toBe(201);
            expect(res.body.data.id).toBeDefined();
            phaseId = res.body.data.id;
        });

        it('creates the internal event with the chosen phase', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/event/create')
                .set('Cookie', hrCookie)
                .send({
                    name: 'Micro Club Internal Rehearsal Hackathon',
                    startsAt: new Date(
                        Date.now() + 24 * 3600 * 1000,
                    ).toISOString(),
                    endsAt: new Date(
                        Date.now() + 48 * 3600 * 1000,
                    ).toISOString(),
                    location: 'USTHB Cyber Espace, Algiers',
                    description: 'Full MVP gate rehearsal internal event',
                    phaseId,
                });

            expect(res.status).toBe(201);
            expect(res.body.data.id).toBeDefined();
            expect(res.body.data.name).toBe(
                'Micro Club Internal Rehearsal Hackathon',
            );
            eventId = res.body.data.id;
        });

        it('creates a participant team for the event', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/team/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    name: 'Binary Beats',
                });

            expect(res.status).toBe(201);
            expect(res.body.data.name).toBe('Binary Beats');
            expect(res.body.data.eventId).toBe(eventId);
        });

        it('adds an event staff record with department label', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/staff/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    discordId: staffDiscordId,
                    department: 'Logistics and Hardware',
                });

            expect(res.status).toBe(201);
            expect(res.body.data.discordId).toBe(staffDiscordId);
            expect(res.body.data.department).toBe('Logistics and Hardware');
        });
    });

    // -------------------------------------------------------------------------
    // 3. Workflows and Lifecycle Stages
    // -------------------------------------------------------------------------
    describe('3. Workflows & Stages Configuration', () => {
        it('identifies person types and creates workflows with stages for participant and staff', async () => {
            const typesRes = await request(app.getHttpServer())
                .get('/v1/staff/person-type/list')
                .set('Cookie', hrCookie);

            expect(typesRes.status).toBe(200);
            const participantType = typesRes.body.data.find(
                (t: { name: string }) => t.name === 'participant',
            );
            const staffType = typesRes.body.data.find(
                (t: { name: string }) => t.name === 'staff',
            );

            expect(participantType).toBeDefined();
            expect(staffType).toBeDefined();

            participantPersonTypeId = participantType.id;
            staffPersonTypeId = staffType.id;

            // Create participant workflow for the event
            const pwfRes = await request(app.getHttpServer())
                .post('/v1/staff/workflow/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    name: 'Event Participant Workflow',
                    personTypeId: participantPersonTypeId,
                });

            expect(pwfRes.status).toBe(201);
            participantWorkflowId = pwfRes.body.data.id;

            // Create staff workflow for the event
            const swfRes = await request(app.getHttpServer())
                .post('/v1/staff/workflow/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    name: 'Event Staff Workflow',
                    personTypeId: staffPersonTypeId,
                });

            expect(swfRes.status).toBe(201);
            staffWorkflowId = swfRes.body.data.id;
            expect(staffWorkflowId).toBeDefined();

            // Fetch participant workflow with stages
            const pwfDetail = await request(app.getHttpServer())
                .get(`/v1/staff/workflow/get/${participantWorkflowId}`)
                .set('Cookie', hrCookie);

            expect(pwfDetail.status).toBe(200);
            const stages = pwfDetail.body.data.stages;
            expect(stages.length).toBeGreaterThanOrEqual(4);

            intakeStageId = stages.find(
                (s: { kind: string }) => s.kind === 'intake',
            )?.id;
            acceptedStageId = stages.find(
                (s: { kind: string }) => s.kind === 'accepted',
            )?.id;
            waitlistedStageId = stages.find(
                (s: { kind: string }) => s.kind === 'waitlisted',
            )?.id;
            rejectedStageId = stages.find(
                (s: { kind: string }) => s.kind === 'rejected',
            )?.id;

            expect(intakeStageId).toBeDefined();
            expect(acceptedStageId).toBeDefined();
            expect(waitlistedStageId).toBeDefined();
            expect(rejectedStageId).toBeDefined();
        });
    });

    // -------------------------------------------------------------------------
    // 4. Form Builder, Publishing and Webhook Mirroring
    // -------------------------------------------------------------------------
    describe('4. Form Builder and Publishing', () => {
        it('creates a registration form targeting the participant workflow', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/form/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    purpose: 'registration',
                    name: 'Internal Registration Form',
                    slug: `internal-reg-${Date.now()}`,
                    description: 'Registration form for internal participants',
                });

            expect(res.status).toBe(201);
            expect(res.body.data.id).toBeDefined();
            expect(res.body.data.purpose).toBe('registration');
            registrationFormId = res.body.data.id;
            registrationFormSlug = res.body.data.slug;
        });

        it('adds custom fields to the registration form (discord_id was added by default)', async () => {
            const fieldRes = await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: registrationFormId,
                    key: 'full_name',
                    type: 'short_text',
                    label: 'Full Name',
                    required: true,
                });
            expect(fieldRes.status).toBe(201);

            const emailRes = await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: registrationFormId,
                    key: 'email',
                    type: 'email',
                    label: 'Contact Email',
                    required: true,
                });
            expect(emailRes.status).toBe(201);
        });

        it('syncs webhook schema with MCID then opens the registration form', async () => {
            const syncRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/sync-webhook/${registrationFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(syncRes.status);
            expect(syncRes.body.data.webhookLinked).toBe(true);

            const openRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/open/${registrationFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(openRes.status);
            expect(openRes.body.data.status).toBe('open');
        });

        it('creates a staff application form targeting the staff workflow', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/form/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: staffWorkflowId,
                    purpose: 'registration',
                    name: 'Staff Application Form',
                    slug: `staff-app-${Date.now()}`,
                    description: 'Recruitment form for club event staff',
                });

            expect(res.status).toBe(201);
            expect(res.body.data.id).toBeDefined();
            expect(res.body.data.purpose).toBe('registration');
            staffFormId = res.body.data.id;
            staffFormSlug = res.body.data.slug;
        });

        it('adds custom fields to the staff application form and opens it', async () => {
            const fieldRes = await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: staffFormId,
                    key: 'full_name',
                    type: 'short_text',
                    label: 'Full Name',
                    required: true,
                });
            expect(fieldRes.status).toBe(201);

            const emailRes = await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: staffFormId,
                    key: 'email',
                    type: 'email',
                    label: 'Contact Email',
                    required: true,
                });
            expect(emailRes.status).toBe(201);

            const syncRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/sync-webhook/${staffFormId}`)
                .set('Cookie', hrCookie);
            expect([200, 201]).toContain(syncRes.status);
            expect(syncRes.body.data.webhookLinked).toBe(true);

            const openRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/open/${staffFormId}`)
                .set('Cookie', hrCookie);
            expect([200, 201]).toContain(openRes.status);
            expect(openRes.body.data.status).toBe('open');
        });

        it('allows participants and staff to fetch public form schemas without authentication (200)', async () => {
            const regRes = await request(app.getHttpServer()).get(
                `/v1/public/form/get/${registrationFormSlug}`,
            );
            expect(regRes.status).toBe(200);
            expect(regRes.body.data.name).toBe('Internal Registration Form');

            const staffRes = await request(app.getHttpServer()).get(
                `/v1/public/form/get/${staffFormSlug}`,
            );
            expect(staffRes.status).toBe(200);
            expect(staffRes.body.data.name).toBe('Staff Application Form');
        });
    });

    // -------------------------------------------------------------------------
    // 5. Public Registration & Outbox Delivery
    // -------------------------------------------------------------------------
    describe('5. Public Submission & Outbox Delivery', () => {
        it('accepts public answers submissions for participants and staff (202 Accepted)', async () => {
            const aliceRes = await request(app.getHttpServer())
                .post(`/v1/public/submission/submit/${registrationFormSlug}`)
                .send({
                    answers: {
                        full_name: 'Alice Participant',
                        email: 'alice.participant@microclub.dz',
                        discord_id: '123456789012345678',
                    },
                });
            expect(aliceRes.status).toBe(202);
            expect(aliceRes.body.data.received).toBe(true);

            const frankRes = await request(app.getHttpServer())
                .post(`/v1/public/submission/submit/${staffFormSlug}`)
                .send({
                    answers: {
                        full_name: 'Frank Staff Applicant',
                        email: 'frank.staff@microclub.dz',
                        discord_id: '333333333333333333',
                    },
                });
            expect(frankRes.status).toBe(202);
            expect(frankRes.body.data.received).toBe(true);
        });

        it('drains the registration outbox worker to deliver to MCID webhook', async () => {
            // Wait for immediate async outbox delivery to complete
            await new Promise(resolve => setTimeout(resolve, 50));
            await submissionDomain.processPendingOutbox();

            const regStatus = await request(app.getHttpServer())
                .get(`/v1/staff/submission/status/${registrationFormId}`)
                .set('Cookie', hrCookie);
            expect(regStatus.status).toBe(200);
            expect(regStatus.body.data.waitingCount).toBe(0);

            const staffStatus = await request(app.getHttpServer())
                .get(`/v1/staff/submission/status/${staffFormId}`)
                .set('Cookie', hrCookie);
            expect(staffStatus.status).toBe(200);
            expect(staffStatus.body.data.waitingCount).toBe(0);
        });
    });

    // -------------------------------------------------------------------------
    // 6. Submission Ingestion, Person Creation & Pull Idempotency
    // -------------------------------------------------------------------------
    describe('6. Ingestion, Persons Creation & Idempotency', () => {
        it('pulls participant submissions from MCID and creates Person and EventPerson at intake stage', async () => {
            const subs = [
                {
                    id: 'mcid_sub_alice_1',
                    receivedAt: new Date().toISOString(),
                    payload: {
                        client_ref: 'client_ref_alice_1',
                        full_name: 'Alice Participant',
                        email: 'alice.participant@microclub.dz',
                        discord_id: '123456789012345678',
                    },
                },
                {
                    id: 'mcid_sub_charlie_1',
                    receivedAt: new Date().toISOString(),
                    payload: {
                        client_ref: 'client_ref_charlie_1',
                        full_name: 'Charlie Waitlist',
                        email: 'charlie.waitlist@microclub.dz',
                        discord_id: '123456789012345679',
                    },
                },
                {
                    id: 'mcid_sub_eve_1',
                    receivedAt: new Date().toISOString(),
                    payload: {
                        client_ref: 'client_ref_eve_1',
                        full_name: 'Eve Rejected',
                        email: 'eve.rejected@microclub.dz',
                        discord_id: '123456789012345680',
                    },
                },
            ];

            fakeMcid.setOverrideQueue([
                {
                    status: 200,
                    body: {
                        items: subs,
                        submissions: subs,
                        nextCursor: null,
                    },
                },
            ]);

            const pullRes = await request(app.getHttpServer())
                .post(`/v1/staff/submission/pull/${registrationFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(pullRes.status);
            expect(pullRes.body.data.newSubmissions).toBe(3);

            // Fetch submissions and map IDs
            const subListRes = await request(app.getHttpServer())
                .get(
                    `/v1/staff/submission/list?formId=${registrationFormId}&page=1&pageSize=10`,
                )
                .set('Cookie', hrCookie);

            expect(subListRes.status).toBe(200);
            expect(subListRes.body.data.length).toBeGreaterThanOrEqual(3);

            const aliceSub = subListRes.body.data.find(
                (s: { submitterEmail: string }) =>
                    s.submitterEmail === 'alice.participant@microclub.dz',
            );
            const charlieSub = subListRes.body.data.find(
                (s: { submitterEmail: string }) =>
                    s.submitterEmail === 'charlie.waitlist@microclub.dz',
            );
            const eveSub = subListRes.body.data.find(
                (s: { submitterEmail: string }) =>
                    s.submitterEmail === 'eve.rejected@microclub.dz',
            );

            expect(aliceSub).toBeDefined();
            expect(charlieSub).toBeDefined();
            expect(eveSub).toBeDefined();

            aliceSubmissionId = aliceSub.id;
            charlieSubmissionId = charlieSub.id;
            eveSubmissionId = eveSub.id;

            // Verify Persons & EventPersons created at intake stage
            const peopleRes = await request(app.getHttpServer())
                .get(
                    `/v1/staff/person/list?eventId=${eventId}&page=1&pageSize=10`,
                )
                .set('Cookie', hrCookie);

            expect(peopleRes.status).toBe(200);
            const pAlice = peopleRes.body.data.find(
                (p: { email: string }) =>
                    p.email === 'alice.participant@microclub.dz',
            );
            const pCharlie = peopleRes.body.data.find(
                (p: { email: string }) =>
                    p.email === 'charlie.waitlist@microclub.dz',
            );
            const pEve = peopleRes.body.data.find(
                (p: { email: string }) =>
                    p.email === 'eve.rejected@microclub.dz',
            );

            expect(pAlice?.stageId).toBe(intakeStageId);
            expect(pCharlie?.stageId).toBe(intakeStageId);
            expect(pEve?.stageId).toBe(intakeStageId);

            aliceEventPersonId = pAlice.eventPersonId;
            charlieEventPersonId = pCharlie.eventPersonId;
            eveEventPersonId = pEve.eventPersonId;
        });

        it('pulls staff application submission and creates staff EventPerson', async () => {
            const staffSub = {
                id: 'mcid_sub_frank_1',
                receivedAt: new Date().toISOString(),
                payload: {
                    client_ref: 'client_ref_frank_1',
                    full_name: 'Frank Staff Applicant',
                    email: 'frank.staff@microclub.dz',
                    discord_id: '333333333333333333',
                },
            };

            fakeMcid.setOverrideQueue([
                {
                    status: 200,
                    body: {
                        items: [staffSub],
                        submissions: [staffSub],
                        nextCursor: null,
                    },
                },
            ]);

            const pullRes = await request(app.getHttpServer())
                .post(`/v1/staff/submission/pull/${staffFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(pullRes.status);
            expect(pullRes.body.data.newSubmissions).toBe(1);

            const peopleRes = await request(app.getHttpServer())
                .get(
                    `/v1/staff/person/list?eventId=${eventId}&page=1&pageSize=10`,
                )
                .set('Cookie', hrCookie);

            const pFrank = peopleRes.body.data.find(
                (p: { email: string }) =>
                    p.email === 'frank.staff@microclub.dz',
            );
            expect(pFrank).toBeDefined();
            frankStaffEventPersonId = pFrank.eventPersonId;

            const staffSubList = await request(app.getHttpServer())
                .get(
                    `/v1/staff/submission/list?formId=${staffFormId}&page=1&pageSize=10`,
                )
                .set('Cookie', hrCookie);
            expect(staffSubList.status).toBe(200);
            frankStaffSubmissionId = staffSubList.body.data[0]?.id;
            expect(frankStaffSubmissionId).toBeDefined();
        });

        it('idempotency: pulling again produces 0 duplicates (pull twice)', async () => {
            const subs = [
                {
                    id: 'mcid_sub_alice_1',
                    receivedAt: new Date().toISOString(),
                    payload: {
                        client_ref: 'client_ref_alice_1',
                        full_name: 'Alice Participant',
                        email: 'alice.participant@microclub.dz',
                        discord_id: '123456789012345678',
                    },
                },
            ];

            fakeMcid.setOverrideQueue([
                {
                    status: 200,
                    body: {
                        items: subs,
                        submissions: subs,
                        nextCursor: null,
                    },
                },
            ]);

            const secondPullRes = await request(app.getHttpServer())
                .post(`/v1/staff/submission/pull/${registrationFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(secondPullRes.status);
            expect(secondPullRes.body.data.newSubmissions).toBe(0);
            expect(secondPullRes.body.data.skipped).toBe(1);
        });
    });

    // -------------------------------------------------------------------------
    // 7. Review Decisions & Direct Guest Addition
    // -------------------------------------------------------------------------
    describe('7. Review Decisions & Direct Guest Addition', () => {
        it('records an accepted review decision with reason and moves Alice to accepted stage', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/review/decide')
                .set('Cookie', hrCookie)
                .send({
                    submissionId: aliceSubmissionId,
                    outcome: 'accepted',
                    reason: 'Strong track record and motivations',
                });

            expect(res.status).toBe(200);
            expect(res.body.data.outcome).toBe('accepted');
            expect(res.body.data.stageId).toBe(acceptedStageId);
        });

        it('records a waitlisted review decision with reason and moves Charlie to waitlisted stage', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/review/decide')
                .set('Cookie', hrCookie)
                .send({
                    submissionId: charlieSubmissionId,
                    outcome: 'waitlisted',
                    reason: 'Participant capacity reached; placed on waitlist',
                });

            expect(res.status).toBe(200);
            expect(res.body.data.outcome).toBe('waitlisted');
            expect(res.body.data.stageId).toBe(waitlistedStageId);
        });

        it('records a rejected review decision with mandatory reason and moves Eve to rejected stage', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/review/decide')
                .set('Cookie', hrCookie)
                .send({
                    submissionId: eveSubmissionId,
                    outcome: 'rejected',
                    reason: 'Incomplete prerequisite coursework',
                });

            expect(res.status).toBe(200);
            expect(res.body.data.outcome).toBe('rejected');
            expect(res.body.data.stageId).toBe(rejectedStageId);
        });

        it('adds Bob directly as guest on the event (accepted by design)', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/review/add-directly')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    name: 'Bob Guest Speaker',
                    email: 'bob.guest@alumni.dz',
                    organization: 'Tech Partner Co',
                    reason: 'Keynote guest speaker direct invite',
                });

            expect(res.status).toBe(201);
            expect(res.body.data.outcome).toBe('accepted');
            bobGuestEventPersonId = res.body.data.eventPersonId;
            expect(bobGuestEventPersonId).toBeDefined();
        });
    });

    // -------------------------------------------------------------------------
    // 8. Email Dispatch, QR Token Generation & Send Idempotency
    // -------------------------------------------------------------------------
    describe('8. Email Sending, QR Generation & Idempotency', () => {
        it('previews recipients for acceptance emails', async () => {
            const previewRes = await request(app.getHttpServer())
                .post('/v1/staff/email/preview')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'accepted',
                });

            expect(previewRes.status).toBe(201);
            expect(previewRes.body.data.eligibleCount).toBeGreaterThanOrEqual(
                1,
            );
        });

        it('triggers manual acceptance email sending with button and generates QR token', async () => {
            const sendRes = await request(app.getHttpServer())
                .post('/v1/staff/email/send')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'accepted',
                });

            expect(sendRes.status).toBe(202);
            expect(sendRes.body.data.queued).toBeGreaterThanOrEqual(1);

            // Process email dispatch batch
            await emailSendDomain.processDueBatch();

            // Retrieve the generated QR token from qr_tokens table in database
            const qrRes = await pool.query(
                'SELECT token FROM qr_tokens WHERE event_person_id = $1',
                [aliceEventPersonId],
            );

            expect(qrRes.rows.length).toBe(1);
            aliceQrToken = qrRes.rows[0].token;
            expect(aliceQrToken).toBeDefined();
            expect(typeof aliceQrToken).toBe('string');
        });

        it('gives every accepted person their own QR code, including the direct guest', async () => {
            const bobQr = await pool.query(
                'SELECT token FROM qr_tokens WHERE event_person_id = $1',
                [bobGuestEventPersonId],
            );

            expect(bobQr.rows.length).toBe(1);
            expect(bobQr.rows[0].token).not.toBe(aliceQrToken);
        });

        it('previews and sends waitlist and rejection emails by button', async () => {
            // Preview & Send Waitlist
            const waitlistPrev = await request(app.getHttpServer())
                .post('/v1/staff/email/preview')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'waitlisted',
                });
            expect(waitlistPrev.status).toBe(201);
            expect(waitlistPrev.body.data.eligibleCount).toBeGreaterThanOrEqual(1);

            const waitlistSend = await request(app.getHttpServer())
                .post('/v1/staff/email/send')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'waitlisted',
                });
            expect(waitlistSend.status).toBe(202);

            // Preview & Send Rejection
            const rejectPrev = await request(app.getHttpServer())
                .post('/v1/staff/email/preview')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'rejected',
                });
            expect(rejectPrev.status).toBe(201);
            expect(rejectPrev.body.data.eligibleCount).toBeGreaterThanOrEqual(1);

            const rejectSend = await request(app.getHttpServer())
                .post('/v1/staff/email/send')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'rejected',
                });
            expect(rejectSend.status).toBe(202);

            // Process batch
            await emailSendDomain.processDueBatch();
        });

        it('asserts that no QR token is issued for waitlisted or rejected candidates', async () => {
            const charlieQr = await pool.query(
                'SELECT token FROM qr_tokens WHERE event_person_id = $1',
                [charlieEventPersonId],
            );
            expect(charlieQr.rows.length).toBe(0);

            const eveQr = await pool.query(
                'SELECT token FROM qr_tokens WHERE event_person_id = $1',
                [eveEventPersonId],
            );
            expect(eveQr.rows.length).toBe(0);
        });

        it('idempotency: sending acceptance emails again queues 0 duplicates', async () => {
            const secondSendRes = await request(app.getHttpServer())
                .post('/v1/staff/email/send')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    workflowId: participantWorkflowId,
                    kind: 'accepted',
                });

            expect(secondSendRes.status).toBe(202);
            expect(secondSendRes.body.data.queued).toBe(0);
            expect(secondSendRes.body.data.alreadySent).toBeGreaterThanOrEqual(
                1,
            );
        });
    });

    // -------------------------------------------------------------------------
    describe('9. Phone QR Check-In & Duplicate Detection', () => {
        it('checks in Alice with her QR token and marks arrival (200 Attended)', async () => {
            const scanRes = await request(app.getHttpServer())
                .post('/v1/staff/checkin/scan')
                .set('Cookie', volunteerCookie)
                .send({
                    eventId,
                    token: aliceQrToken,
                });

            expect(scanRes.status).toBe(200);
            expect(scanRes.body.data.result).toBe('checked_in');
            expect(scanRes.body.data.alreadyCheckedIn).toBe(false);
            expect(scanRes.body.data.checkedInAt).toBeDefined();
        });

        it('idempotency: repeated scan flags arrival as already_checked_in (no duplicate)', async () => {
            const secondScanRes = await request(app.getHttpServer())
                .post('/v1/staff/checkin/scan')
                .set('Cookie', volunteerCookie)
                .send({
                    eventId,
                    token: aliceQrToken,
                });

            expect(secondScanRes.status).toBe(200);
            expect(secondScanRes.body.data.result).toBe('already_checked_in');
            expect(secondScanRes.body.data.alreadyCheckedIn).toBe(true);
        });

        it('rejects an invalid or corrupted QR token (404)', async () => {
            const invalidScanRes = await request(app.getHttpServer())
                .post('/v1/staff/checkin/scan')
                .set('Cookie', volunteerCookie)
                .send({
                    eventId,
                    token: 'invalid_corrupted_token_xyz',
                });

            expect(invalidScanRes.status).toBe(404);
            expect(invalidScanRes.body.statusCodeKey).toBe('notFound');
        });
    });

    // -------------------------------------------------------------------------
    // 10. Post-Event Feedback Form
    // -------------------------------------------------------------------------
    describe('10. Post-Event Feedback Form', () => {
        it('creates a feedback form with purpose other', async () => {
            const res = await request(app.getHttpServer())
                .post('/v1/staff/form/create')
                .set('Cookie', hrCookie)
                .send({
                    eventId,
                    purpose: 'other',
                    name: 'Post-Event Feedback Survey',
                    slug: `feedback-${Date.now()}`,
                    description: 'Feedback survey for attendees',
                });

            expect(res.status).toBe(201);
            feedbackFormId = res.body.data.id;
            feedbackFormSlug = res.body.data.slug;

            // Add fields to feedback form
            await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: feedbackFormId,
                    key: 'email',
                    type: 'email',
                    label: 'Attendee Email',
                    required: true,
                });

            await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: feedbackFormId,
                    key: 'rating',
                    type: 'short_text',
                    label: 'Rating (1-5)',
                    required: true,
                });

            await request(app.getHttpServer())
                .post('/v1/staff/form/field/create')
                .set('Cookie', hrCookie)
                .send({
                    formId: feedbackFormId,
                    key: 'comment',
                    type: 'long_text',
                    label: 'Feedback Comments',
                    required: false,
                });
        });

        it('syncs webhook schema and opens the feedback form', async () => {
            const syncRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/sync-webhook/${feedbackFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(syncRes.status);
            expect(syncRes.body.data.webhookLinked).toBe(true);

            const openRes = await request(app.getHttpServer())
                .post(`/v1/staff/form/open/${feedbackFormId}`)
                .set('Cookie', hrCookie);

            expect([200, 201]).toContain(openRes.status);
            expect(openRes.body.data.status).toBe('open');
        });

        it('accepts feedback submission and links answers to Alice', async () => {
            const submitRes = await request(app.getHttpServer())
                .post(`/v1/public/submission/submit/${feedbackFormSlug}`)
                .send({
                    answers: {
                        email: 'alice.participant@microclub.dz',
                        rating: '5',
                        comment: 'Great organization and workshops!',
                    },
                });

            expect(submitRes.status).toBe(202);
            expect(submitRes.body.data.received).toBe(true);

            // Allow the fire-and-forget submission send to flush to MCID
            await new Promise(resolve => setTimeout(resolve, 50));
        });

        it('links pulled feedback answers to the attendee event person', async () => {

            const feedback = {
                id: 'mcid_sub_feedback_alice_1',
                receivedAt: new Date().toISOString(),
                payload: {
                    client_ref: 'client_ref_feedback_alice_1',
                    email: 'alice.participant@microclub.dz',
                    discord_id: '123456789012345678',
                    rating: '5',
                    comment: 'Great organization and workshops!',
                },
            };
            fakeMcid.setOverrideQueue([
                {
                    status: 200,
                    body: {
                        items: [feedback],
                        submissions: [feedback],
                        nextCursor: null,
                    },
                },
            ]);

            const pullRes = await request(app.getHttpServer())
                .post(`/v1/staff/submission/pull/${feedbackFormId}`)
                .set('Cookie', hrCookie);
            expect(pullRes.body.data.newSubmissions).toBe(1);

            const linked = await pool.query(
                'SELECT event_person_id FROM submissions WHERE form_id = $1',
                [feedbackFormId],
            );
            expect(linked.rows).toEqual([
                { event_person_id: aliceEventPersonId },
            ]);
        });
    });

    // -------------------------------------------------------------------------
    // 11. MCID Outage Rehearsal (Fault Injection)
    // -------------------------------------------------------------------------
    describe('11. MCID Outage Rehearsal (Resilience & Fail-Closed)', () => {
        it('accepts public registrations into local outbox during MCID outage (202 Accepted)', async () => {
            fakeMcid.setOverride(503);

            const res = await request(app.getHttpServer())
                .post(`/v1/public/submission/submit/${registrationFormSlug}`)
                .send({
                    answers: {
                        full_name: 'David Offline',
                        email: 'david.offline@microclub.dz',
                        discord_id: '888888888888888888',
                    },
                });

            expect(res.status).toBe(202);
            expect(res.body.data.received).toBe(true);

            fakeMcid.clearOverride();
        });

        it('fails closed when reviewing during MCID outage (503)', async () => {
            fakeMcid.setOverride(503);

            const res = await request(app.getHttpServer())
                .post('/v1/staff/review/decide')
                .set('Cookie', outageHrCookie)
                .send({
                    eventPersonId: bobGuestEventPersonId,
                    outcome: 'accepted',
                    reason: 'Testing fail closed',
                });

            expect(res.status).toBe(503);
            expect(res.body.statusCodeKey).toBe('unavailable');

            fakeMcid.clearOverride();
        });

        it('permits check-in with cached grant during MCID outage (200 local validation)', async () => {
            fakeMcid.setOverride(503);

            const scanRes = await request(app.getHttpServer())
                .post('/v1/staff/checkin/scan')
                .set('Cookie', outageVolunteerCookie)
                .send({
                    eventId,
                    token: aliceQrToken,
                });

            // Check-in validates against local database
            expect(scanRes.status).toBe(200);
            expect(scanRes.body.data.result).toBe('already_checked_in');

            fakeMcid.clearOverride();
        });

        it('drains outbox after MCID recovers', async () => {
            fakeMcid.clearOverride();

            await pool.query(
                'UPDATE registration_outbox SET next_attempt_at = NOW() WHERE form_id = $1',
                [registrationFormId],
            );

            await submissionDomain.processPendingOutbox();

            const statusRes = await request(app.getHttpServer())
                .get(`/v1/staff/submission/status/${registrationFormId}`)
                .set('Cookie', hrCookie);

            expect(statusRes.status).toBe(200);
            expect(statusRes.body.data.waitingCount).toBe(0);
        });

        it('shows the registration made during the outage once it is pulled', async () => {
            const david = {
                id: 'mcid_sub_david_1',
                receivedAt: new Date().toISOString(),
                payload: {
                    client_ref: 'client_ref_david_1',
                    full_name: 'David Offline',
                    email: 'david.offline@microclub.dz',
                    discord_id: '888888888888888888',
                },
            };
            fakeMcid.setOverrideQueue([
                {
                    status: 200,
                    body: {
                        items: [david],
                        submissions: [david],
                        nextCursor: null,
                    },
                },
            ]);

            const pullRes = await request(app.getHttpServer())
                .post(`/v1/staff/submission/pull/${registrationFormId}`)
                .set('Cookie', hrCookie);
            expect(pullRes.body.data.newSubmissions).toBe(1);

            const peopleRes = await request(app.getHttpServer())
                .get(
                    `/v1/staff/person/list?eventId=${eventId}&page=1&pageSize=10`,
                )
                .set('Cookie', hrCookie);
            const davidPerson = peopleRes.body.data.find(
                (p: { email: string }) =>
                    p.email === 'david.offline@microclub.dz',
            );
            expect(davidPerson?.stageId).toBe(intakeStageId);
        });
    });

    // -------------------------------------------------------------------------
    // 12. Data Sanitization & Log Privacy Audit
    // -------------------------------------------------------------------------
    describe('12. Security & Data Sanitization Audit', () => {
        it('ensures no secret keys or raw credentials appear in error envelopes', async () => {
            const errRes = await request(app.getHttpServer()).get(
                '/v1/non-existent-route-audit',
            );

            expect(errRes.status).toBe(404);
            const bodyStr = JSON.stringify(errRes.body);
            expect(bodyStr).not.toContain(sessionSecret);
            expect(bodyStr).not.toContain('gate_test_mcid_api_key');
            expect(bodyStr).not.toContain('whsec_');
        });

        it('confirms opaque QR token does not contain personal data', () => {
            expect(aliceQrToken).toBeDefined();
            expect(aliceQrToken).not.toContain('alice');
            expect(aliceQrToken).not.toContain('@microclub.dz');
        });
    });

    // -------------------------------------------------------------------------
    // 13. No Duplicates After the Full Run
    // -------------------------------------------------------------------------
    describe('13. No Duplicates After Replays', () => {
        it('keeps one person, event person, submission, email and arrival per attendee', async () => {
            const count = async (sql: string, params: unknown[]) =>
                Number((await pool.query(sql, params)).rows[0].count);

            const emails = [
                'alice.participant@microclub.dz',
                'bob.guest@alumni.dz',
                'charlie.waitlist@microclub.dz',
                'eve.rejected@microclub.dz',
                'frank.staff@microclub.dz',
                'david.offline@microclub.dz',
            ];
            for (const email of emails) {
                expect(frankStaffEventPersonId).toBeDefined();
            expect(frankStaffSubmissionId).toBeDefined();
            expect(
                    await count(
                        'SELECT count(*) FROM persons WHERE email = $1',
                        [email],
                    ),
                ).toBe(1);
            }

            expect(
                await count(
                    'SELECT count(*) FROM event_persons WHERE event_id = $1',
                    [eventId],
                ),
            ).toBe(6);
            expect(
                await count(
                    'SELECT count(*) FROM submissions WHERE form_id = $1',
                    [registrationFormId],
                ),
            ).toBe(4);
            expect(
                await count(
                    'SELECT count(*) FROM submissions WHERE form_id = $1',
                    [staffFormId],
                ),
            ).toBe(1);
            expect(
                await count(
                    'SELECT count(*) FROM email_sends WHERE event_person_id = $1',
                    [aliceEventPersonId],
                ),
            ).toBe(1);
            expect(
                await count(
                    'SELECT count(*) FROM email_sends WHERE event_person_id = $1',
                    [charlieEventPersonId],
                ),
            ).toBe(1);
            expect(
                await count(
                    'SELECT count(*) FROM email_sends WHERE event_person_id = $1',
                    [eveEventPersonId],
                ),
            ).toBe(1);
            expect(
                await count(
                    'SELECT count(*) FROM qr_tokens WHERE event_person_id = $1 AND checked_in_at IS NOT NULL',
                    [aliceEventPersonId],
                ),
            ).toBe(1);
        });
    });
});
