import { z } from 'zod';

/**
 * Shapes a submission on the wire.
 * @public
 */
export const SubmissionSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Submission as it appears on the wire.
 * @public
 */
export type SubmissionDto = z.infer<typeof SubmissionSchema>;
