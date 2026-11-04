import type { DatabaseUtil } from '@common/database/utils/database.util';
import { EmailTemplateDomain } from '@modules/email/domains/email.template.domain';
import { EmailTemplateDuplicateScopeException } from '@modules/email/exceptions/email.template.duplicate-scope.exception';
import { EmailTemplateNotFoundException } from '@modules/email/exceptions/email.template.not-found.exception';
import { EmailTemplateUnknownVariableException } from '@modules/email/exceptions/email.template.unknown-variable.exception';
import type { IEmailTemplate } from '@modules/email/interfaces/email.template.interface';
import type { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { PersonTypeDomain } from '@modules/person/domains/person.type.domain';

const EventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const TypeId = '1c1c8b6e-8f0f-4a53-9a43-2a5f3f2d9e22';

function template(
    id: string,
    eventId: string | null,
    personTypeId: string | null,
): IEmailTemplate {
    return {
        id,
        eventId,
        personTypeId,
        kind: 'accepted',
        subject: 's',
        body: 'b',
        updatedBy: '1',
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

describe('EmailTemplateDomain', () => {
    const repository = {
        findByScope: vi.fn(),
        findCandidates: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        updateById: vi.fn(),
        deleteById: vi.fn(),
    };
    const eventDomain = { getOneById: vi.fn() };
    const personTypeDomain = { assertUsable: vi.fn() };
    const databaseUtil = { isUniqueViolation: vi.fn() };
    const domain = new EmailTemplateDomain(
        repository as unknown as EmailTemplateRepository,
        eventDomain as unknown as EventDomain,
        personTypeDomain as unknown as PersonTypeDomain,
        databaseUtil as unknown as DatabaseUtil,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('resolve', () => {
        const all = [
            template('default', null, null),
            template('default-type', null, TypeId),
            template('event', EventId, null),
            template('event-type', EventId, TypeId),
        ];

        it.each([
            ['event + type', all, 'event-type'],
            ['event', all.filter(t => t.id !== 'event-type'), 'event'],
            ['default + type', all.filter(t => !t.eventId), 'default-type'],
            ['default', [all[0]], 'default'],
        ])('prefers %s', async (_label, candidates, expected) => {
            repository.findCandidates.mockResolvedValue(
                [...candidates].reverse(),
            );

            const result = await domain.resolve(EventId, TypeId, 'accepted');

            expect(result.id).toBe(expected);
        });

        it('asks only for the event, the type and the defaults', async () => {
            repository.findCandidates.mockResolvedValue([all[0]]);

            await domain.resolve(EventId, null, 'accepted');

            expect(repository.findCandidates).toHaveBeenCalledWith(
                EventId,
                null,
                'accepted',
            );
        });

        it('throws not found when nothing applies', async () => {
            repository.findCandidates.mockResolvedValue([]);

            await expect(
                domain.resolve(EventId, null, 'rejected'),
            ).rejects.toBeInstanceOf(EmailTemplateNotFoundException);
        });
    });

    describe('create', () => {
        const dto = {
            eventId: EventId,
            personTypeId: null,
            kind: 'accepted' as const,
            subject: 'Hi {{name}}',
            body: '{{qrCode}}',
        };

        it('stores the template with the author', async () => {
            repository.create.mockResolvedValue(template('new', EventId, null));

            await domain.create(dto, '42');

            expect(eventDomain.getOneById).toHaveBeenCalledWith(EventId);
            expect(repository.create).toHaveBeenCalledWith({
                ...dto,
                updatedBy: '42',
            });
        });

        it('checks the person type when given', async () => {
            repository.create.mockResolvedValue(
                template('new', EventId, TypeId),
            );

            await domain.create({ ...dto, personTypeId: TypeId }, '42');

            expect(personTypeDomain.assertUsable).toHaveBeenCalledWith(TypeId);
        });

        it('names the unknown variables and writes nothing', async () => {
            const error = await domain
                .create({ ...dto, body: '{{secret}} {{foo}}' }, '42')
                .catch((caught: unknown) => caught);

            expect(error).toBeInstanceOf(EmailTemplateUnknownVariableException);
            expect(
                (error as EmailTemplateUnknownVariableException).metadata,
            ).toMatchObject({ unknown: ['secret', 'foo'] });
            expect(repository.create).not.toHaveBeenCalled();
        });

        it('refuses the QR code outside an acceptance', async () => {
            await expect(
                domain.create({ ...dto, kind: 'rejected' }, '42'),
            ).rejects.toBeInstanceOf(EmailTemplateUnknownVariableException);
        });

        it('propagates a missing event', async () => {
            eventDomain.getOneById.mockRejectedValue(
                new EventNotFoundException(),
            );

            await expect(domain.create(dto, '42')).rejects.toBeInstanceOf(
                EventNotFoundException,
            );
            expect(repository.create).not.toHaveBeenCalled();
        });

        it('turns a unique violation into a duplicate scope', async () => {
            repository.create.mockRejectedValue(new Error('dup'));
            databaseUtil.isUniqueViolation.mockReturnValue(true);

            await expect(domain.create(dto, '42')).rejects.toBeInstanceOf(
                EmailTemplateDuplicateScopeException,
            );
        });
    });

    describe('update', () => {
        it('validates against the stored kind', async () => {
            repository.findOneById.mockResolvedValue({
                ...template('t', null, null),
                kind: 'waitlisted',
            });

            await expect(
                domain.update('t', { subject: 's', body: '{{qrCode}}' }, '42'),
            ).rejects.toBeInstanceOf(EmailTemplateUnknownVariableException);
        });

        it('updates subject, body and author', async () => {
            repository.findOneById.mockResolvedValue(template('t', null, null));
            repository.updateById.mockResolvedValue(template('t', null, null));

            await domain.update('t', { subject: 'S', body: 'B' }, '42');

            expect(repository.updateById).toHaveBeenCalledWith('t', {
                subject: 'S',
                body: 'B',
                updatedBy: '42',
            });
        });

        it('throws not found for a missing template', async () => {
            repository.findOneById.mockResolvedValue(null);

            await expect(
                domain.update('t', { subject: 's', body: 'b' }, '42'),
            ).rejects.toBeInstanceOf(EmailTemplateNotFoundException);
        });
    });

    describe('delete', () => {
        it('throws not found for a missing template', async () => {
            repository.deleteById.mockResolvedValue(null);

            await expect(domain.delete('x')).rejects.toBeInstanceOf(
                EmailTemplateNotFoundException,
            );
        });

        it('removes an event override', async () => {
            const override = template('o', EventId, null);
            repository.deleteById.mockResolvedValue(override);

            await expect(domain.delete('o')).resolves.toBe(override);
        });

        it('removes a per-type default', async () => {
            const perType = template('p', null, TypeId);
            repository.deleteById.mockResolvedValue(perType);

            await expect(domain.delete('p')).resolves.toBe(perType);
        });
    });

    describe('getListByStaff', () => {
        it('checks the event when given', async () => {
            repository.findByScope.mockResolvedValue([]);

            await domain.getListByStaff(EventId);

            expect(eventDomain.getOneById).toHaveBeenCalledWith(EventId);
            expect(repository.findByScope).toHaveBeenCalledWith(EventId);
        });

        it('lists only the defaults without an event', async () => {
            repository.findByScope.mockResolvedValue([]);

            await domain.getListByStaff(null);

            expect(eventDomain.getOneById).not.toHaveBeenCalled();
            expect(repository.findByScope).toHaveBeenCalledWith(null);
        });
    });

    describe('preview', () => {
        const dto = {
            kind: 'accepted' as const,
            subject: 'Hi {{name}} at {{eventName}}',
            body: '{{name}} {{eventDate}} {{eventLocation}} {{qrCode}}',
        };

        it('renders a fixed sample and escapes a person name with html', async () => {
            const result = await domain.preview({
                ...dto,
                sample: { name: '<img src=x onerror=alert(1)>' },
            });

            expect(result.body).toContain('&lt;img src=x onerror=alert(1)&gt;');
            expect(result.body).not.toContain('<img');
            expect(result.body).toContain('[QR code]');
        });

        it('uses the real event when given', async () => {
            eventDomain.getOneById.mockResolvedValue({
                name: 'Hack <Night>',
                location: 'Room 1',
                startsAt: new Date('2026-03-01T10:00:00.000Z'),
            });

            const result = await domain.preview({ ...dto, eventId: EventId });

            expect(result.subject).toBe('Hi Sample Person at Hack <Night>');
            expect(result.body).toContain('1 Mar 2026, 11:00 Room 1');
        });

        it('rejects unknown variables before rendering', async () => {
            await expect(
                domain.preview({ ...dto, body: '{{nope}}' }),
            ).rejects.toBeInstanceOf(EmailTemplateUnknownVariableException);
        });
    });
});
