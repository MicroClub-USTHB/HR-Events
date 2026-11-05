import { z } from 'zod';
import type { ZodType } from 'zod';
import { ApiResponse } from '@nestjs/swagger';
import type { SchemaObject } from '@nestjs/swagger';

export type OpenApiSchemaDirection = 'input' | 'output';

export function toOpenApiSchema(
    schema: ZodType,
    direction: OpenApiSchemaDirection,
): SchemaObject {
    return z.toJSONSchema(schema, {
        target: 'openapi-3.0',
        io: direction,
    }) as SchemaObject;
}

const errorSchema: SchemaObject = {
    type: 'object',
    required: ['statusCode', 'statusCodeKey', 'module', 'message'],
    properties: {
        statusCode: { type: 'integer' },
        statusCodeKey: { type: 'string' },
        module: { type: 'string' },
        message: { type: 'string' },
        metadata: { type: 'object', additionalProperties: true },
        errors: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    path: { type: 'string' },
                    message: { type: 'string' },
                },
            },
        },
    },
};

export const ApiErrorResponse = (
    status: number | 'default',
    description = 'Error envelope. See statusCode, statusCodeKey, and module for the specific failure.',
): MethodDecorator =>
    ApiResponse({
        status,
        description,
        schema: errorSchema,
    });
