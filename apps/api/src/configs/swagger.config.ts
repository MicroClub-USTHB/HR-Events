import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { IAppConfig } from '@configs/app.config';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';
import { EnumRequestStatusCodeError } from '@common/request/enums/request.status-code.enum';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';
import { EnumDiscordStatusCodeError } from '@modules/discord/enums/discord.status-code.enum';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';
import { EnumReviewStatusCodeError } from '@modules/review/enums/review.status-code.enum';
import { EnumStaffStatusCodeError } from '@modules/staff/enums/staff.status-code.enum';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';
import { EnumTeamStatusCodeError } from '@modules/team/enums/team.status-code.enum';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/** Status-code enums by error-envelope `module`; a spec fails when an enum file is missing here. */
export const SwaggerStatusCodeEnums: Record<string, object> = {
    app: EnumAppStatusCodeError,
    request: EnumRequestStatusCodeError,
    mcid: EnumMcidStatusCodeError,
    event: EnumEventStatusCodeError,
    team: EnumTeamStatusCodeError,
    person: EnumPersonStatusCodeError,
    workflow: EnumWorkflowStatusCodeError,
    form: EnumFormStatusCodeError,
    submission: EnumSubmissionStatusCodeError,
    checkin: EnumCheckinStatusCodeError,
    review: EnumReviewStatusCodeError,
    email: EnumEmailStatusCodeError,
    discord: EnumDiscordStatusCodeError,
    auth: EnumAuthStatusCodeError,
    staff: EnumStaffStatusCodeError,
};

const statusCodeTable = (): string =>
    [
        '| module | statusCode | statusCodeKey |',
        '| --- | --- | --- |',
        ...Object.entries(SwaggerStatusCodeEnums).flatMap(([module, codes]) =>
            Object.entries(codes)
                .filter(([, code]) => typeof code === 'number')
                .map(([key, code]) => `| ${module} | ${code} | ${key} |`),
        ),
    ].join('\n');

export function setupSwagger(
    app: INestApplication,
    env: IAppConfig['env'],
): void {
    if (env !== 'development') {
        return;
    }

    const config = new DocumentBuilder()
        .setTitle('HR Events API')
        .setDescription(
            'Staff API for the HR Events platform.\n\n' +
                'Errors use one envelope (`statusCode`, `statusCodeKey`, `module`, `message`). ' +
                'Clients key on `module` + `statusCodeKey`:\n\n' +
                statusCodeTable(),
        )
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
