import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Controller, Get, Module, Post, VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import request from 'supertest';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import { RequirePermission } from '@modules/auth/decorators/auth.permission.decorator';
import { SwaggerStatusCodeEnums, setupSwagger } from '@configs/swagger.config';

@Controller({ version: '1', path: '/fixture' })
class SwaggerFixtureController {
    @Get('/health')
    @ApiSuccessResponse(
        'Get fixture health',
        z.object({ ok: z.boolean() }),
        200,
    )
    health(): { ok: true } {
        return { ok: true };
    }

    @Get('/search')
    @ApiSuccessResponse(
        'Search fixture records',
        z.array(z.string()),
        200,
        'list',
    )
    search(
        @Query({ schema: z.object({ term: z.string().min(1) }) })
        query: {
            term: string;
        },
    ): { data: string[] } {
        return { data: [query.term] };
    }

    @Get('/get/:id')
    @ApiSuccessResponse(
        'Get fixture record by ID',
        z.object({ id: z.uuid() }),
        200,
    )
    get(
        @Param({ schema: z.object({ id: z.uuid() }) }) params: { id: string },
    ): { data: { id: string } } {
        return { data: params };
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create fixture record',
        z.object({ name: z.string() }),
        201,
    )
    @RequirePermission('fixtures.create')
    create(
        @Body({ schema: z.object({ name: z.string().min(1) }) })
        body: {
            name: string;
        },
    ): { data: { name: string } } {
        return { data: body };
    }
}

@Module({ controllers: [SwaggerFixtureController] })
class SwaggerFixtureModule {}

describe('setupSwagger', () => {
    let app: INestApplication;

    afterEach(async () => {
        await app?.close();
    });

    it('serves the UI and OpenAPI document in development', async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [SwaggerFixtureModule],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        setupSwagger(app, 'development');
        await app.init();

        await request(app.getHttpServer()).get('/docs').expect(200);
        const document = await request(app.getHttpServer())
            .get('/openapi.json')
            .expect(200);

        expect(document.body.info).toMatchObject({
            title: 'HR Events API',
            version: '1.0.0',
        });
        expect(document.body.info.description).toContain(
            '| event | 51000 | notFound |',
        );
        expect(document.body.info.description).toContain(
            '| app | 50001 | unauthorized |',
        );
        expect(
            document.body.components.securitySchemes.hr_session,
        ).toMatchObject({
            type: 'apiKey',
            in: 'cookie',
            name: 'hr_session',
        });
        expect(
            document.body.paths['/v1/fixture/search'].get.parameters,
        ).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'term',
                    in: 'query',
                    required: true,
                    schema: expect.objectContaining({ type: 'string' }),
                }),
            ]),
        );
        expect(
            document.body.paths['/v1/fixture/get/{id}'].get.parameters,
        ).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'id',
                    in: 'path',
                    required: true,
                    schema: expect.objectContaining({ format: 'uuid' }),
                }),
            ]),
        );
        expect(
            document.body.paths['/v1/fixture/create'].post.requestBody.content[
                'application/json'
            ].schema.properties.name,
        ).toMatchObject({ type: 'string', minLength: 1 });
        expect(document.body.paths['/v1/fixture/create'].post.security).toEqual(
            [{ hr_session: [] }],
        );
        expect(
            document.body.paths['/v1/fixture/create'].post.description,
        ).toContain('fixtures.create');
        expect(
            document.body.paths['/v1/fixture/create'].post.responses.default
                .content['application/json'].schema.properties,
        ).toHaveProperty('statusCodeKey');
        expect(
            document.body.paths['/v1/fixture/create'].post.responses,
        ).toHaveProperty('401');
        expect(
            document.body.paths['/v1/fixture/create'].post.responses,
        ).toHaveProperty('403');
        expect(
            document.body.paths['/v1/fixture/create'].post.responses,
        ).toHaveProperty('422');
    });

    it.each(['test', 'production'] as const)(
        'does not serve Swagger in %s',
        async env => {
            const moduleRef = await Test.createTestingModule({
                imports: [SwaggerFixtureModule],
            }).compile();
            app = moduleRef.createNestApplication();
            app.enableVersioning({ type: VersioningType.URI });
            setupSwagger(app, env);
            await app.init();

            await request(app.getHttpServer()).get('/docs').expect(404);
            await request(app.getHttpServer()).get('/openapi.json').expect(404);
        },
    );

    it('lists every status-code enum file in the documented status codes', () => {
        const src = join(import.meta.dirname, '../../src');
        const modules = readdirSync(src, { recursive: true, encoding: 'utf8' })
            .filter(file => file.endsWith('.status-code.enum.ts'))
            .map(file => basename(file, '.status-code.enum.ts'))
            .sort();

        expect(Object.keys(SwaggerStatusCodeEnums).sort()).toEqual(modules);
    });
});
