import { SetMetadata } from '@nestjs/common';
import { AppPublicMetaKey } from '@app/constants/app.constant';

/**
 * Marks a route or controller as reachable without a session.
 * @public
 */
export const AppPublic = (): MethodDecorator & ClassDecorator =>
    SetMetadata(AppPublicMetaKey, true);
