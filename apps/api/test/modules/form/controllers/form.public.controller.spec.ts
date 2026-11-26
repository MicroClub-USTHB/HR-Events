import { describe, expect, it, vi } from 'vitest';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { FormPublicController } from '@modules/form/controllers/form.public.controller';
import type { FormHttpService } from '@modules/form/services/form.http.service';

describe('FormPublicController', () => {
    it('is marked with @AppPublic', () => {
        const handler = (
            FormPublicController.prototype as unknown as Record<string, unknown>
        )['getPublicDefinition'];
        const metadata = Reflect.getMetadata(
            AppPublicMetaKey,
            handler as object,
        );
        expect(metadata).toEqual({
            reason: 'Public form definition for participants',
        });
    });

    it('delegates getPublicDefinition to FormHttpService', async () => {
        const mockForm = {
            id: '11111111-1111-1111-1111-111111111111',
            slug: 'hackathon',
            name: 'Hackathon',
            description: null,
            fields: [],
        };
        const formHttpService = {
            getPublicDefinition: vi.fn().mockResolvedValue({ data: mockForm }),
        };
        const controller = new FormPublicController(
            formHttpService as unknown as FormHttpService,
        );

        const result = await controller.getPublicDefinition({
            slug: 'hackathon',
        });
        expect(formHttpService.getPublicDefinition).toHaveBeenCalledWith({
            slug: 'hackathon',
        });
        expect(result).toEqual({ data: mockForm });
    });
});
