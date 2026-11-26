import { z } from 'zod';

/** An unset variable and an empty one (as compose passes it) mean the same. */
const optionalText = z.preprocess(
    value => (value === '' ? undefined : value),
    z.string().min(1).optional(),
);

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

        // Email: EMAIL_PROVIDER picks one sender, and each type validates its own variables below.
        EMAIL_PROVIDER: z.enum(['log', 'http', 'smtp']).default('log'),
        // Sender shown to recipients, e.g. "microclub <noreply@bortocall.com>" (http and smtp)
        EMAIL_FROM: z.preprocess(
            value => (value === '' ? undefined : value),
            z.string().min(3).optional(),
        ),
        // http: transactional email API (POST {base}/messages with a bearer key; server only)
        EMAIL_HTTP_API_KEY: optionalText,
        EMAIL_HTTP_BASE_URL: z
            .string()
            .url()
            .default('https://app.bortocall.org/v1'),
        // smtp: a mail server. tls = implicit TLS (465), starttls = upgrade (587), none = plain (never in production)
        EMAIL_SMTP_HOST: optionalText,
        EMAIL_SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
        EMAIL_SMTP_TLS: z.enum(['tls', 'starttls', 'none']).default('starttls'),
        EMAIL_SMTP_USER: optionalText,
        EMAIL_SMTP_PASSWORD: optionalText,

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
        const requireVars = (
            names: (keyof typeof data)[],
            type: string,
        ): void => {
            for (const name of names) {
                if (!data[name]) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: [name],
                        message: `${String(name)} is required when EMAIL_PROVIDER=${type}`,
                    });
                }
            }
        };
        if (data.EMAIL_PROVIDER === 'http') {
            requireVars(['EMAIL_HTTP_API_KEY', 'EMAIL_FROM'], 'http');
        }
        if (data.EMAIL_PROVIDER === 'smtp') {
            requireVars(['EMAIL_SMTP_HOST', 'EMAIL_FROM'], 'smtp');
            // A login needs both halves; a relay without login needs neither.
            if (data.EMAIL_SMTP_USER && !data.EMAIL_SMTP_PASSWORD) {
                requireVars(
                    ['EMAIL_SMTP_PASSWORD'],
                    'smtp with EMAIL_SMTP_USER',
                );
            }
            if (data.EMAIL_SMTP_PASSWORD && !data.EMAIL_SMTP_USER) {
                requireVars(
                    ['EMAIL_SMTP_USER'],
                    'smtp with EMAIL_SMTP_PASSWORD',
                );
            }
            if (
                data.NODE_ENV === 'production' &&
                data.EMAIL_SMTP_TLS === 'none'
            ) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['EMAIL_SMTP_TLS'],
                    message:
                        'EMAIL_SMTP_TLS=none is not allowed in production: use tls or starttls',
                });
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
