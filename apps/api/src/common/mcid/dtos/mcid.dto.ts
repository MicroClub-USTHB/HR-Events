import { z } from 'zod';

/**
 * Token response from POST /api/auth/token
 * @public
 */
export const McidTokenResponseSchema = z.object({
    token: z.string(),
    expiresAt: z.coerce.date(),
    refreshToken: z.string(),
    member: z.object({
        id: z.string(),
        username: z.string(),
        globalName: z.string().nullable().optional(),
        displayName: z.string().nullable().optional(),
        avatar: z.string().nullable().optional(),
    }),
    roles: z
        .array(
            z.object({
                roleId: z.string(),
                roleName: z.string(),
                roleColor: z.number().nullable().optional(),
                rolePosition: z.number().nullable().optional(),
            }),
        )
        .default([]),
});

/**
 * Inferred type of McidTokenResponseSchema.
 * @public
 */
export type McidTokenResponseDto = z.infer<typeof McidTokenResponseSchema>;

/**
 * Single permission check response from POST /api/permissions/check
 * @public
 */
export const McidPermissionCheckSchema = z.object({
    allowed: z.boolean(),
    source: z.string().optional(),
});

/**
 * Inferred type of McidPermissionCheckSchema.
 * @public
 */
export type McidPermissionCheckDto = z.infer<typeof McidPermissionCheckSchema>;

/**
 * Batch permission check response from POST /api/permissions/check-batch
 * @public
 */
export const McidPermissionBatchCheckSchema = z.object({
    allowed: z.boolean(),
    matched: z.array(z.string()).optional(),
    missing: z.array(z.string()).optional(),
});

/**
 * Inferred type of McidPermissionBatchCheckSchema.
 * @public
 */
export type McidPermissionBatchCheckDto = z.infer<
    typeof McidPermissionBatchCheckSchema
>;

/**
 * Member permissions list from GET /api/permissions/:serverId/:discordId
 * @public
 */
export const McidMemberPermissionsSchema = z.object({
    permissions: z.array(z.string()),
});

/**
 * Inferred type of McidMemberPermissionsSchema.
 * @public
 */
export type McidMemberPermissionsDto = z.infer<
    typeof McidMemberPermissionsSchema
>;

/**
 * Member profile from GET /api/servers/:serverId/members/:discordId
 * @public
 */
export const McidMemberSchema = z.object({
    discordId: z.string(),
    username: z.string(),
    globalName: z.string().nullable().optional(),
    displayName: z.string().nullable().optional(),
    avatar: z.string().nullable().optional(),
    isClubMember: z.boolean(),
    joinedAt: z.string().nullable().optional(),
    roles: z
        .array(
            z.object({
                id: z.string(),
                name: z.string(),
                color: z.number().nullable().optional(),
                position: z.number().optional(),
            }),
        )
        .default([]),
});

/**
 * Inferred type of McidMemberSchema.
 * @public
 */
export type McidMemberDto = z.infer<typeof McidMemberSchema>;

/**
 * Single project webhook from GET /api/project/inbound-webhooks
 * @public
 */
export const McidProjectWebhookSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    schema: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Inferred type of McidProjectWebhookSchema.
 * @public
 */
export type McidProjectWebhookDto = z.infer<typeof McidProjectWebhookSchema>;

/**
 * List of project webhooks from GET /api/project/inbound-webhooks
 * @public
 */
export const McidProjectWebhookListSchema = z.object({
    items: z.array(McidProjectWebhookSchema).default([]),
    total: z.number().default(0),
});

/**
 * Inferred type of McidProjectWebhookListSchema.
 * @public
 */
export type McidProjectWebhookListDto = z.infer<
    typeof McidProjectWebhookListSchema
>;

/**
 * Inbound webhook submission from GET /api/project/inbound-webhooks/:id/submissions/:submissionId
 * @public
 */
export const McidSubmissionSchema = z.object({
    id: z.string(),
    receivedAt: z.string().optional(),
    payload: z.record(z.string(), z.unknown()).default({}),
});

/**
 * Inferred type of McidSubmissionSchema.
 * @public
 */
export type McidSubmissionDto = z.infer<typeof McidSubmissionSchema>;

/**
 * List of submissions from GET /api/project/inbound-webhooks/:id/submissions
 * @public
 */
export const McidSubmissionListSchema = z
    .object({
        items: z.array(McidSubmissionSchema).optional(),
        submissions: z.array(McidSubmissionSchema).optional(),
        nextCursor: z.string().nullable().optional(),
    })
    .transform(val => {
        const list = val.submissions ?? val.items ?? [];
        return {
            items: list,
            submissions: list,
            nextCursor: val.nextCursor ?? null,
        };
    });

/**
 * Inferred type of McidSubmissionListSchema.
 * @public
 */
export type McidSubmissionListDto = z.infer<typeof McidSubmissionListSchema>;

/**
 * Created webhook response from POST /api/project/inbound-webhooks
 * Tolerates both MCID contract ({ id, slug, secret }) and legacy ({ id, name, slug, signingSecret }).
 * @public
 */
export const McidCreatedWebhookSchema = z
    .object({
        id: z.string(),
        name: z.string().optional(),
        slug: z.string(),
        signingSecret: z.string().optional(),
        secret: z.string().optional(),
    })
    .transform(val => {
        const signingSecret = val.signingSecret ?? val.secret ?? '';
        return {
            id: val.id,
            name: val.name ?? val.slug,
            slug: val.slug,
            signingSecret,
            secret: signingSecret,
        };
    });

/**
 * Inferred type of McidCreatedWebhookSchema.
 * @public
 */
export type McidCreatedWebhookDto = z.infer<typeof McidCreatedWebhookSchema>;

/**
 * Rotated secret response from POST /api/project/inbound-webhooks/:id/rotate-secret
 * @public
 */
export const McidRotatedSecretSchema = z
    .object({
        signingSecret: z.string().optional(),
        secret: z.string().optional(),
    })
    .transform(val => ({
        signingSecret: val.signingSecret ?? val.secret ?? '',
        secret: val.secret ?? val.signingSecret ?? '',
    }));

/**
 * Inferred type of McidRotatedSecretSchema.
 * @public
 */
export type McidRotatedSecretDto = z.infer<typeof McidRotatedSecretSchema>;

/**
 * Created Discord entity from POST /api/servers/:serverId/{categories,channels,roles,scheduled-events}
 * @public
 */
export const McidDiscordCreatedEntitySchema = z.object({
    id: z.string(),
    name: z.string().optional(),
});

/**
 * Inferred type of McidDiscordCreatedEntitySchema.
 * @public
 */
export type McidDiscordCreatedEntityDto = z.infer<
    typeof McidDiscordCreatedEntitySchema
>;

/**
 * Invite from POST /api/servers/:serverId/channels/:channelId/invites
 * @public
 */
export const McidDiscordInviteSchema = z.object({
    code: z.string(),
    url: z.string(),
    expiresAt: z.string().nullish(),
});

/**
 * Inferred type of McidDiscordInviteSchema.
 * @public
 */
export type McidDiscordInviteDto = z.infer<typeof McidDiscordInviteSchema>;
