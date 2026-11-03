import type { Response } from 'express';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import type { AuthHttpService } from '@modules/auth/services/auth.http.service';

describe('AuthPublicController', () => {
    let controller: AuthPublicController;
    let authHttpService: {
        prepareLogin: ReturnType<typeof vi.fn>;
        handleCallback: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
        authHttpService = {
            prepareLogin: vi.fn().mockReturnValue({
                url: 'https://mcid.microclub.dz/auth?state=state_123',
                state: 'state_123',
            }),
            handleCallback: vi.fn().mockResolvedValue({
                redirectUrl: 'http://localhost:3000/dashboard',
                sessionToken: 'token_xyz',
                maxAgeSeconds: 3600,
                isProduction: false,
            }),
        };

        controller = new AuthPublicController(
            authHttpService as unknown as AuthHttpService,
        );
    });

    it('redirects to MCID authorize URL on login and sets state cookie', () => {
        const cookie = vi.fn();
        const redirect = vi.fn();
        const mockRes = {
            cookie,
            redirect,
        } as unknown as Response;

        controller.login(mockRes);

        expect(authHttpService.prepareLogin).toHaveBeenCalled();
        expect(cookie).toHaveBeenCalledWith(
            'hr_oauth_state',
            'state_123',
            expect.objectContaining({
                httpOnly: true,
                sameSite: 'lax',
                maxAge: 600000,
                path: '/',
            }),
        );
        expect(redirect).toHaveBeenCalledWith(
            302,
            'https://mcid.microclub.dz/auth?state=state_123',
        );
    });

    it('sets session cookie, clears state cookie and redirects to dashboard on callback', async () => {
        const cookie = vi.fn();
        const clearCookie = vi.fn();
        const redirect = vi.fn();
        const mockRes = {
            cookie,
            clearCookie,
            redirect,
        } as unknown as Response;

        await controller.callback(
            { code: 'oauth_code', state: 'state_123' },
            'hr_oauth_state=state_123',
            mockRes,
        );

        expect(authHttpService.handleCallback).toHaveBeenCalledWith(
            {
                code: 'oauth_code',
                state: 'state_123',
            },
            'hr_oauth_state=state_123',
        );
        expect(clearCookie).toHaveBeenCalledWith('hr_oauth_state', {
            path: '/',
        });
        expect(cookie).toHaveBeenCalledWith(
            'hr_session',
            'token_xyz',
            expect.objectContaining({
                httpOnly: true,
                sameSite: 'lax',
                maxAge: 3600000,
                path: '/',
            }),
        );
        expect(redirect).toHaveBeenCalledWith(
            302,
            'http://localhost:3000/dashboard',
        );
    });

    it('sets no session cookie and redirects when the member was refused', async () => {
        authHttpService.handleCallback.mockResolvedValue({
            redirectUrl: 'http://localhost:3000/no-access',
            sessionToken: null,
            maxAgeSeconds: 0,
            isProduction: false,
        });
        const cookie = vi.fn();
        const clearCookie = vi.fn();
        const redirect = vi.fn();
        const mockRes = {
            cookie,
            clearCookie,
            redirect,
        } as unknown as Response;

        await controller.callback(
            { code: 'oauth_code', state: 'state_123' },
            'hr_oauth_state=state_123',
            mockRes,
        );

        expect(clearCookie).toHaveBeenCalledWith('hr_oauth_state', {
            path: '/',
        });
        expect(cookie).not.toHaveBeenCalled();
        expect(redirect).toHaveBeenCalledWith(
            302,
            'http://localhost:3000/no-access',
        );
    });
});
