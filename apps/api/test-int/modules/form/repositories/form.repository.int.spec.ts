import { eq } from 'drizzle-orm';
import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { SecretService } from '@common/secret/services/secret.service';
import type { ConfigService } from '@nestjs/config';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';
import { FormFieldRepository } from '@modules/form/repositories/form.field.repository';
import { FormRepository } from '@modules/form/repositories/form.repository';
import { formTable } from '@modules/form/tables/form.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const EventA = crypto.randomUUID();
const WorkflowA = crypto.randomUUID();

function buildRepositories(database: ITestDatabaseService) {
    const mockConfig = {
        getOrThrow: () => ({
            encryptionKey:
                '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        }),
    } as unknown as ConfigService;

    return {
        formRepository: new FormRepository(
            database as DatabaseService,
            new PaginationService(),
        ),
        fieldRepository: new FormFieldRepository(database as DatabaseService),
        databaseUtil: new DatabaseUtil(),
        secretService: new SecretService(mockConfig),
    };
}

describe('Form & FormField Repositories (Integration)', () => {
    it('creates, reads, updates and deletes a form', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository } = buildRepositories(database);
            const slug = `form-${Date.now()}`;

            const created = await formRepository.create({
                eventId: EventA,
                workflowId: WorkflowA,
                name: 'Registration Form',
                slug,
                description: 'Initial description',
                purpose: EnumFormPurpose.registration,
                status: EnumFormStatus.draft,
            });

            expect(created.id).toHaveLength(36);
            expect(created.slug).toBe(slug);
            expect(created.status).toBe(EnumFormStatus.draft);
            expect(created.purpose).toBe(EnumFormPurpose.registration);

            const byId = await formRepository.findOneById(created.id);
            expect(byId).toEqual(created);

            const bySlug = await formRepository.findOneBySlug(slug);
            expect(bySlug).toEqual(created);

            const updated = await formRepository.updateById(created.id, {
                name: 'Updated Registration',
                status: EnumFormStatus.open,
            });
            expect(updated?.name).toBe('Updated Registration');
            expect(updated?.status).toBe(EnumFormStatus.open);

            await database.client
                .delete(formTable)
                .where(eq(formTable.id, created.id));
            expect(await formRepository.findOneById(created.id)).toBeNull();
        });
    });

    it('enforces slug uniqueness across forms', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository, databaseUtil } =
                buildRepositories(database);
            const slug = `duplicate-slug-${Date.now()}`;

            await formRepository.create({
                eventId: EventA,
                workflowId: WorkflowA,
                name: 'Form 1',
                slug,
                description: null,
                purpose: EnumFormPurpose.registration,
                status: EnumFormStatus.draft,
            });

            await database.client.execute('SAVEPOINT duplicate_slug');
            const error = await formRepository
                .create({
                    eventId: EventA,
                    workflowId: WorkflowA,
                    name: 'Form 2',
                    slug,
                    description: null,
                    purpose: EnumFormPurpose.registration,
                    status: EnumFormStatus.draft,
                })
                .catch((caught: unknown) => caught);

            expect(databaseUtil.isUniqueViolation(error)).toBe(true);
            await database.client.execute(
                'ROLLBACK TO SAVEPOINT duplicate_slug',
            );
        });
    });

    it('cascades field deletion when a form is deleted', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository, fieldRepository } =
                buildRepositories(database);
            const form = await formRepository.create({
                eventId: EventA,
                workflowId: WorkflowA,
                name: 'Form with fields',
                slug: `cascade-${Date.now()}`,
                description: null,
                purpose: EnumFormPurpose.registration,
                status: EnumFormStatus.draft,
            });

            const field = await fieldRepository.create({
                formId: form.id,
                key: 'first_name',
                label: 'First Name',
                type: EnumFormFieldType.short_text,
                required: true,
                position: 1,
            });

            expect(field.id).toHaveLength(36);
            const fieldsBefore = await fieldRepository.findAllByFormId(form.id);
            expect(fieldsBefore).toHaveLength(1);

            await database.client
                .delete(formTable)
                .where(eq(formTable.id, form.id));

            const fieldsAfter = await fieldRepository.findAllByFormId(form.id);
            expect(fieldsAfter).toHaveLength(0);
        });
    });

    it('swaps field positions without breaking the position unique index', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository, fieldRepository } =
                buildRepositories(database);
            const form = await formRepository.create({
                eventId: EventA,
                workflowId: WorkflowA,
                name: 'Reorder Form',
                slug: `reorder-${Date.now()}`,
                description: null,
                purpose: EnumFormPurpose.registration,
                status: EnumFormStatus.draft,
            });

            const f1 = await fieldRepository.create({
                formId: form.id,
                key: 'f1',
                label: 'Field 1',
                type: EnumFormFieldType.short_text,
                required: false,
                position: 1,
            });
            const f2 = await fieldRepository.create({
                formId: form.id,
                key: 'f2',
                label: 'Field 2',
                type: EnumFormFieldType.short_text,
                required: false,
                position: 2,
            });

            await database.withTransaction(tx =>
                fieldRepository.reorderInTx(tx, [
                    { id: f2.id, position: 1 },
                    { id: f1.id, position: 2 },
                ]),
            );

            const reordered = await fieldRepository.findAllByFormId(form.id);
            expect(reordered[0].id).toBe(f2.id);
            expect(reordered[0].position).toBe(1);
            expect(reordered[1].id).toBe(f1.id);
            expect(reordered[1].position).toBe(2);
        });
    });

    it('verifies round-trip encryption of webhook secret in database', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository, secretService } =
                buildRepositories(database);
            const rawSecret = 'whsec_very_secret_key_12345';
            const encryptedSecret = secretService.encrypt(rawSecret);

            const form = await formRepository.create({
                eventId: EventA,
                workflowId: WorkflowA,
                name: 'Webhook Form',
                slug: `webhook-${Date.now()}`,
                description: null,
                purpose: EnumFormPurpose.registration,
                status: EnumFormStatus.draft,
                webhookId: 'mcid-wh-1',
                webhookSecretEnc: encryptedSecret,
            });

            const stored = await formRepository.findOneById(form.id);
            expect(stored?.webhookSecretEnc).toBe(encryptedSecret);
            expect(stored?.webhookSecretEnc).not.toBe(rawSecret);

            const decrypted = secretService.decrypt(stored!.webhookSecretEnc!);
            expect(decrypted).toBe(rawSecret);
        });
    });

    it('lists only forms the scheduled pull can read: linked, not gone, not archived', async () => {
        await withIsolatedDatabase(async database => {
            const { formRepository } = buildRepositories(database);
            const make = (name: string, extra: Record<string, unknown>) =>
                formRepository.create({
                    eventId: EventA,
                    workflowId: WorkflowA,
                    name,
                    slug: `${name}-${crypto.randomUUID()}`,
                    purpose: EnumFormPurpose.registration,
                    status: EnumFormStatus.open,
                    ...extra,
                });

            const linked = await make('linked', { webhookId: 'wh-linked' });
            await make('unlinked', {});
            await make('gone', {
                webhookId: 'wh-gone',
                webhookGoneAt: new Date(),
            });
            await make('archived', {
                webhookId: 'wh-archived',
                archivedAt: new Date(),
            });

            const forms = await formRepository.findFormsWithLinkedWebhooks();

            expect(forms.map(form => form.id)).toEqual([linked.id]);
        });
    });
});
