import { z } from 'zod';

/**
 * Validates the process environment.
 * @public
 */
export const AppEnvSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']),
        PORT: z.coerce.number().int().positive().default(4000),
        DATABASE_URL: z.string().min(1),
        WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
        // Reverse-proxy hops to trust for the client IP (0 = none, 1 = Caddy in front)
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),

        // MCID
        MCID_BASE_URL: z.string().url().default('http://localhost:3001'),
        MCID_API_KEY: z.string().min(1).optional(),
        MCID_PROJECT_ID: z.string().default('dev_mcid_project_id'),
        MCID_SERVER_ID: z.string().default('dev_mcid_server_id'),
        MCID_REDIRECT_URI: z
            .string()
            .url()
            .default('http://localhost:4000/v1/public/auth/callback'),

        // MultiAi event sync (disabled unless both are set)
        MULTIAI_BASE_URL: z.string().url().optional(),
        MULTIAI_SERVICE_KEY: z.string().min(1).optional(),

        // Secrets encryption (AES-256-GCM 32-byte key represented as 64 hex characters)
        SECRETS_ENCRYPTION_KEY: z
            .string()
            .regex(
                /^[0-9a-fA-F]{64}$/,
                'SECRETS_ENCRYPTION_KEY must be a 64-character hex string',
            )
            .optional(),

        // Background workers
        WORKERS_ENABLED: z
            .union([z.boolean(), z.string()])
            .transform(v =>
                typeof v === 'boolean' ? v : v !== 'false' && v !== '0',
            )
            .default(true),
        QUEUE_INTERVAL_SECONDS: z.coerce.number().int().positive().default(10),
        PULL_INTERVAL_SECONDS: z.coerce.number().int().positive().default(60),

        // Email
        EMAIL_PROVIDER: z.enum(['log', 'gmail', 'http']).default('log'),
        // HTTP transactional email API (POST {base}/messages): the key stays on the server, never in the web app
        EMAIL_HTTP_API_KEY: z.string().min(1).optional(),
        EMAIL_HTTP_BASE_URL: z
            .string()
            .url()
            .default('https://app.bortocall.org/v1'),
        // Sender on a verified sending domain, e.g. "HR Events <hr@club.example>"
        EMAIL_FROM: z.string().min(3).optional(),

        // Auth & Sessions
        SESSION_SECRET: z.string().min(32).optional(),
        SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
        PERMISSION_CACHE_TTL_SECONDS: z.coerce
            .number()
            .int()
            .positive()
            .default(60),
        WEB_LOGIN_REDIRECT: z
            .string()
            .url()
            .default('http://localhost:3000/dashboard'),
    })
    .superRefine((data, ctx) => {
        if (data.EMAIL_PROVIDER === 'http') {
            for (const name of ['EMAIL_HTTP_API_KEY', 'EMAIL_FROM'] as const) {
                if (!data[name]) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: [name],
                        message: `${name} is required when EMAIL_PROVIDER=http`,
                    });
                }
            }
        }

        if (data.NODE_ENV === 'production') {
            if (
                !data.MCID_API_KEY ||
                data.MCID_API_KEY === 'dev_mcid_api_key'
            ) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['MCID_API_KEY'],
                    message:
                        'MCID_API_KEY is required and cannot use dev default in production',
                });
            }
            if (
                !data.SECRETS_ENCRYPTION_KEY ||
                data.SECRETS_ENCRYPTION_KEY ===
                    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
            ) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['SECRETS_ENCRYPTION_KEY'],
                    message:
                        'SECRETS_ENCRYPTION_KEY is required and cannot use dev default in production',
                });
            }
        }

        if (data.NODE_ENV !== 'development') {
            if (
                !data.SESSION_SECRET ||
                data.SESSION_SECRET ===
                    'dev_session_secret_0123456789abcdef0123456789abcdef'
            ) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['SESSION_SECRET'],
                    message:
                        'SESSION_SECRET is required and cannot use dev default in non-development environments',
                });
            }
        }
    });

/**
 * Validated environment variables, inferred from `AppEnvSchema`.
 * @public
 */
export type AppEnvDto = z.infer<typeof AppEnvSchema>;
