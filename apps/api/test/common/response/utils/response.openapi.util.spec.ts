import { z } from 'zod';
import { toOpenApiSchema } from '@common/response/utils/response.openapi.util';

describe('toOpenApiSchema', () => {
    it('documents the input shape of transformed Zod schemas', () => {
        const schema = z.object({
            count: z.coerce.number().int().default(1),
            label: z.string().transform(value => value.trim()),
        });

        const openApiSchema = toOpenApiSchema(schema, 'input');

        expect(openApiSchema.properties?.count).toMatchObject({
            type: 'integer',
            default: 1,
        });
        expect(openApiSchema.properties?.label).toMatchObject({
            type: 'string',
        });
    });

    it('documents the output shape of Zod response schemas', () => {
        const schema = z.object({
            label: z.string().min(1),
        });

        const openApiSchema = toOpenApiSchema(schema, 'output');

        expect(openApiSchema.properties?.label).toMatchObject({
            type: 'string',
            minLength: 1,
        });
    });
});
