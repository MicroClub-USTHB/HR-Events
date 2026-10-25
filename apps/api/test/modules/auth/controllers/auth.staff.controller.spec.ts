import type { Response } from 'express';
import { AuthStaffController } from '@modules/auth/controllers/auth.staff.controller';
import type { AuthHttpService } from '@modules/auth/services/auth.http.service';

describe('AuthStaffController', () => {
    let controller: AuthStaffController;
    let authHttpService: {
        getMe: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
        authHttpService = {
            getMe: vi.fn().mockResolvedValue({
                data: {
                    discordId: '123456789012345678',
                    displayName: 'Sara B.',
                    permissions: ['events.create'],
                },
            }),
        };

        controller = new AuthStaffController(
            authHttpService as unknown as AuthHttpService,
        );
    });

    it('returns current member profile on me', async () => {
        const result = await controller.me('123456789012345678');

        expect(authHttpService.getMe).toHaveBeenCalledWith(
            '123456789012345678',
        );
        expect(result).toEqual({
            data: {
                discordId: '123456789012345678',
                displayName: 'Sara B.',
                permissions: ['events.create'],
            },
        });
    });

    it('clears session cookie on logout', () => {
        const clearCookie = vi.fn();
        const mockRes = {
            clearCookie,
        } as unknown as Response;

        controller.logout(mockRes);

        expect(clearCookie).toHaveBeenCalledWith('hr_session', {
            path: '/',
        });
    });
});
