import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { IAppConfig } from '@configs/app.config';

export function setupSwagger(
    app: INestApplication,
    env: IAppConfig['env'],
): void {
    if (env !== 'development') {
        return;
    }

    const config = new DocumentBuilder()
        .setTitle('HR Events API')
        .setDescription('Staff API for the HR Events platform.')
        .setVersion('1.0.0')
        .addCookieAuth(
            'hr_session',
            { type: 'apiKey', in: 'cookie' },
            'hr_session',
        )
        .build();
    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('docs', app, document, {
        jsonDocumentUrl: 'openapi.json',
    });
}
