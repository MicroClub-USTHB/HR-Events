import { Module } from '@nestjs/common';
import { McidAuthService } from '@common/mcid/services/mcid.auth.service';
import { McidDiscordService } from '@common/mcid/services/mcid.discord.service';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';

@Module({
    providers: [
        McidHttpService,
        McidAuthService,
        McidPermissionService,
        McidMemberService,
        McidWebhookService,
        McidDiscordService,
    ],
    exports: [
        McidHttpService,
        McidAuthService,
        McidPermissionService,
        McidMemberService,
        McidWebhookService,
        McidDiscordService,
    ],
})
export class McidModule {}
