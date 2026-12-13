import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { MultiaiHttpService } from '@common/multiai/services/multiai.http.service';
import { EventMultiaiSyncDomain } from '@modules/event/domains/event.multiai-sync.domain';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import type { IEventMultiaiOutbox } from '@modules/event/interfaces/event.multiai-outbox.interface';
import type { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import type { EventRepository } from '@modules/event/repositories/event.repository';

const now = new Date('2026-12-01T00:00:00.000Z');

const event = {
    id: 'ev-1',
    name: 'Hackathon',
    startsAt: new Date('2026-12-01T18:00:00.000Z'),
    endsAt: new Date('2026-12-01T22:00:00.000Z'),
} as IEvent;

function row(attempts: number): IEventMultiaiOutbox {
    return { id: 'o-1', eventId: 'ev-1', attempts } as IEventMultiaiOutbox;
}

describe('EventMultiaiSyncDomain', () => {
    const outbox = {
        claimDue: vi.fn(),
        markSent: vi.fn(),
        markFailed: vi.fn(),
    };
    const events = { findOneById: vi.fn() };
    const http = { pushEvent: vi.fn() };
    let enabled = true;

    const domain = new EventMultiaiSyncDomain(
        outbox as unknown as EventMultiaiOutboxRepository,
        events as unknown as EventRepository,
        http as unknown as MultiaiHttpService,
        {
            getOrThrow: () => ({ enabled }),
        } as unknown as ConfigService,
    );

    beforeEach(() => {
        vi.resetAllMocks();
        vi.useFakeTimers();
        vi.setSystemTime(now);
        enabled = true;
        events.findOneById.mockResolvedValue(event);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('does nothing while sync is disabled', async () => {
        enabled = false;

        await domain.processPending();

        expect(outbox.claimDue).not.toHaveBeenCalled();
    });

    it('sends the event payload and marks the row sent', async () => {
        outbox.claimDue.mockResolvedValue([row(1)]);
        http.pushEvent.mockResolvedValue({ ok: true });

        await domain.processPending();

        expect(http.pushEvent).toHaveBeenCalledWith({
            external_id: 'ev-1',
            name: 'Hackathon',
            starts_at: '2026-12-01T18:00:00.000Z',
            ends_at: '2026-12-01T22:00:00.000Z',
        });
        expect(outbox.markSent).toHaveBeenCalledWith('o-1');
        expect(outbox.markFailed).not.toHaveBeenCalled();
    });

    it('reschedules a failed send with 30s backoff on the first attempt', async () => {
        outbox.claimDue.mockResolvedValue([row(1)]);
        http.pushEvent.mockResolvedValue({ ok: false, error: 'HTTP 500' });

        await domain.processPending();

        expect(outbox.markFailed).toHaveBeenCalledWith(
            'o-1',
            'HTTP 500',
            new Date(now.getTime() + 30_000),
        );
    });

    it('doubles the backoff per attempt and caps it at one hour', async () => {
        outbox.claimDue.mockResolvedValue([row(3), row(9)]);
        http.pushEvent.mockResolvedValue({ ok: false, error: 'x' });

        await domain.processPending();

        expect(outbox.markFailed).toHaveBeenNthCalledWith(
            1,
            'o-1',
            'x',
            new Date(now.getTime() + 120_000),
        );
        expect(outbox.markFailed).toHaveBeenNthCalledWith(
            2,
            'o-1',
            'x',
            new Date(now.getTime() + 3_600_000),
        );
    });

    it('marks the row failed for good after the 10th attempt', async () => {
        outbox.claimDue.mockResolvedValue([row(10)]);
        http.pushEvent.mockResolvedValue({ ok: false, error: 'HTTP 500' });

        await domain.processPending();

        expect(outbox.markFailed).toHaveBeenCalledWith('o-1', 'HTTP 500', null);
    });

    it('fails a row for good when its event no longer exists', async () => {
        outbox.claimDue.mockResolvedValue([row(1)]);
        events.findOneById.mockResolvedValue(null);

        await domain.processPending();

        expect(http.pushEvent).not.toHaveBeenCalled();
        expect(outbox.markFailed).toHaveBeenCalledWith(
            'o-1',
            'Event not found',
            null,
        );
    });

    it('keeps going when one row throws unexpectedly', async () => {
        outbox.claimDue.mockResolvedValue([
            { ...row(1), id: 'a', eventId: 'bad' },
            row(1),
        ]);
        events.findOneById
            .mockRejectedValueOnce(new Error('db blip'))
            .mockResolvedValueOnce(event);
        http.pushEvent.mockResolvedValue({ ok: true });

        await domain.processPending();

        expect(outbox.markSent).toHaveBeenCalledWith('o-1');
    });

    it('logs a row that throws without the error message', async () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        outbox.claimDue.mockResolvedValue([row(1)]);
        events.findOneById.mockRejectedValueOnce(
            new Error(
                'Failed query: insert into "persons" params: amina@example.com',
            ),
        );

        await domain.processPending();

        const output = error.mock.calls.flat().map(String).join('\n');
        expect(output).toContain('o-1');
        expect(output).not.toContain('amina@example.com');
        error.mockRestore();
    });
});
