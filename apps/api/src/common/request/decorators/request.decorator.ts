import {
    Body as NestBody,
    Param as NestParam,
    Query as NestQuery,
} from '@nestjs/common';
import { RequestSchemaValidationPipe } from '@common/request/pipes/request.schema-validation.pipe';
import type { IRequestSchemaOptions } from '@common/request/interfaces/request.interface';

/**
 * Body parameter validated by a zod schema. Controllers use this, never Nest's `@Body`.
 * @public
 */
export const Body = ({
    schema,
    httpStatus,
}: IRequestSchemaOptions): ParameterDecorator =>
    NestBody(new RequestSchemaValidationPipe(schema, httpStatus));

/**
 * Query parameters validated by a zod schema. Controllers use this, never Nest's `@Query`.
 * @public
 */
export const Query = ({
    schema,
    httpStatus,
}: IRequestSchemaOptions): ParameterDecorator =>
    NestQuery(new RequestSchemaValidationPipe(schema, httpStatus));

/**
 * Route parameters validated by a zod schema. Controllers use this, never Nest's `@Param`.
 * @public
 */
export const Param = ({
    schema,
    httpStatus,
}: IRequestSchemaOptions): ParameterDecorator =>
    NestParam(new RequestSchemaValidationPipe(schema, httpStatus));
