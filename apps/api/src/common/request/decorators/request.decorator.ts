import {
    Body as NestBody,
    HttpStatus,
    Param as NestParam,
    Query as NestQuery,
} from '@nestjs/common';
import { ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import {
    ApiErrorResponse,
    toOpenApiSchema,
} from '@common/response/utils/response.openapi.util';
import { RequestSchemaValidationPipe } from '@common/request/pipes/request.schema-validation.pipe';
import type { IRequestSchemaOptions } from '@common/request/interfaces/request.interface';

const applyMethodDecorator = (
    target: object,
    propertyKey: string | symbol | undefined,
    decorator: MethodDecorator,
): void => {
    if (propertyKey === undefined) {
        return;
    }

    const descriptor = Object.getOwnPropertyDescriptor(target, propertyKey);
    if (descriptor) {
        decorator(target, propertyKey, descriptor);
    }
};

const applyObjectProperties = (
    target: object,
    propertyKey: string | symbol | undefined,
    schema: IRequestSchemaOptions['schema'],
    decorator: (
        name: string,
        required: boolean,
        schema: object,
    ) => MethodDecorator,
): void => {
    const jsonSchema = toOpenApiSchema(schema, 'input');
    const requiredProperties = new Set(jsonSchema.required ?? []);

    for (const [name, propertySchema] of Object.entries(
        jsonSchema.properties ?? {},
    )) {
        applyMethodDecorator(
            target,
            propertyKey,
            decorator(name, requiredProperties.has(name), propertySchema),
        );
    }
};

const applyValidationResponse = (
    target: object,
    propertyKey: string | symbol | undefined,
    httpStatus: IRequestSchemaOptions['httpStatus'],
): void => {
    applyMethodDecorator(
        target,
        propertyKey,
        ApiErrorResponse(
            httpStatus ?? HttpStatus.UNPROCESSABLE_ENTITY,
            'Request validation error envelope.',
        ),
    );
};

/**
 * Body parameter validated by a zod schema. Controllers use this, never Nest's `@Body`.
 * @public
 */
export const Body =
    ({ schema, httpStatus }: IRequestSchemaOptions): ParameterDecorator =>
    (target, propertyKey, parameterIndex) => {
        NestBody(new RequestSchemaValidationPipe(schema, httpStatus))(
            target,
            propertyKey,
            parameterIndex,
        );
        applyMethodDecorator(
            target,
            propertyKey,
            ApiBody({ schema: toOpenApiSchema(schema, 'input') }),
        );
        applyValidationResponse(target, propertyKey, httpStatus);
    };

/**
 * Query parameters validated by a zod schema. Controllers use this, never Nest's `@Query`.
 * @public
 */
export const Query =
    ({ schema, httpStatus }: IRequestSchemaOptions): ParameterDecorator =>
    (target, propertyKey, parameterIndex) => {
        NestQuery(new RequestSchemaValidationPipe(schema, httpStatus))(
            target,
            propertyKey,
            parameterIndex,
        );
        applyObjectProperties(
            target,
            propertyKey,
            schema,
            (name, required, propertySchema) =>
                ApiQuery({ name, required, schema: propertySchema }),
        );
        applyValidationResponse(target, propertyKey, httpStatus);
    };

/**
 * Route parameters validated by a zod schema. Controllers use this, never Nest's `@Param`.
 * @public
 */
export const Param =
    ({ schema, httpStatus }: IRequestSchemaOptions): ParameterDecorator =>
    (target, propertyKey, parameterIndex) => {
        NestParam(new RequestSchemaValidationPipe(schema, httpStatus))(
            target,
            propertyKey,
            parameterIndex,
        );
        applyObjectProperties(
            target,
            propertyKey,
            schema,
            (name, required, propertySchema) =>
                ApiParam({ name, required, schema: propertySchema }),
        );
        applyValidationResponse(target, propertyKey, httpStatus);
    };
