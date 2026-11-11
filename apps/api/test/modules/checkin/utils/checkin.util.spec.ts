import { CheckinTokenMaxLength } from '@modules/checkin/constants/checkin.constant';
import type { ICheckinAttendance } from '@modules/checkin/interfaces/checkin.interface';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';

describe('CheckinUtil', () => {
    const util = new CheckinUtil();

    describe('generateToken', () => {
        it('returns 32 random bytes encoded as base64url', () => {
            const token = util.generateToken();

            expect(token).toHaveLength(43);
            expect(token.length).toBeLessThanOrEqual(CheckinTokenMaxLength);
            expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
            expect(token).not.toContain('=');
        });

        it('does not repeat itself', () => {
            const tokens = new Set(
                Array.from({ length: 20 }, () => util.generateToken()),
            );

            expect(tokens.size).toBe(20);
        });
    });

    describe('renderQr', () => {
        it('renders the token as a PNG data URL', async () => {
            const qr = await util.renderQr('a-token');

            expect(qr).toMatch(/^data:image\/png;base64,/);
        });
    });

    describe('mapScan', () => {
        it('maps the outcome and flags a repeat scan', () => {
            const checkedInAt = new Date('2026-12-05T08:41:12Z');
            const person = { name: 'Sara B.', type: 'participant', team: null };

            expect(
                util.mapScan({
                    result: 'checked_in',
                    checkedInAt,
                    person,
                }),
            ).toEqual({
                result: 'checked_in',
                alreadyCheckedIn: false,
                checkedInAt: '2026-12-05T08:41:12.000Z',
                person,
            });
            expect(
                util.mapScan({
                    result: 'already_checked_in',
                    checkedInAt,
                    person,
                }),
            ).toEqual({
                result: 'already_checked_in',
                alreadyCheckedIn: true,
                checkedInAt: '2026-12-05T08:41:12.000Z',
                person,
            });
        });
    });

    describe('mapAttendance', () => {
        it('maps dates to ISO strings and keeps a null arrival null', () => {
            const attendance: ICheckinAttendance = {
                id: 'a1',
                eventPersonId: 'ep1',
                eventId: 'e1',
                issuedAt: new Date('2026-12-02T00:00:00Z'),
                checkedInAt: null,
                checkedInBy: null,
                person: { name: 'Sara B.', type: 'participant', team: null },
            };

            expect(util.mapAttendance(attendance)).toEqual({
                id: 'a1',
                eventPersonId: 'ep1',
                eventId: 'e1',
                issuedAt: '2026-12-02T00:00:00.000Z',
                checkedInAt: null,
                checkedInBy: null,
                person: {
                    name: 'Sara B.',
                    type: 'participant',
                    team: null,
                },
            });
        });
    });

    describe('mapReissue', () => {
        it('maps the fresh token to the wire shape', () => {
            expect(
                util.mapReissue({
                    token: 'fresh',
                    issuedAt: new Date('2026-12-04T01:00:00Z'),
                    qr: 'data:image/png;base64,qr',
                }),
            ).toEqual({
                token: 'fresh',
                issuedAt: '2026-12-04T01:00:00.000Z',
                qr: 'data:image/png;base64,qr',
            });
        });
    });
});
