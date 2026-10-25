import { SetMetadata } from '@nestjs/common';
import { AppPublicMetaKey } from '@app/constants/app.constant';

/**
 * Options for the `@AppPublic` decorator.
 *
 * @public
 */
export interface IAppPublicOptions {
    reason: string;
}

/**
 * Marks a route or controller as reachable without a session.
 *
 * @public
 */
export const AppPublic = (
    options?: IAppPublicOptions,
): MethodDecorator & ClassDecorator =>
    SetMetadata(AppPublicMetaKey, options ?? true);
