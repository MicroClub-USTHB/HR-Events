import { z } from 'zod';

/**
 * Validates the param for importing submissions from CSV by form ID.
 * @public
 */
export const SubmissionImportCsvParamSchema = z.object({
    formId: z.string().uuid(),
});

/**
 * Param for importing submissions from CSV by form ID.
 * @public
 */
export type SubmissionImportCsvParamDto = z.infer<
    typeof SubmissionImportCsvParamSchema
>;

/**
 * Optional JSON body for importing submissions when not using multipart upload.
 * @public
 */
export const SubmissionImportCsvBodySchema = z
    .object({
        csv: z.string().optional(),
    })
    .default({});

/**
 * Optional JSON body shape for CSV import.
 * @public
 */
export type SubmissionImportCsvBodyDto = z.infer<
    typeof SubmissionImportCsvBodySchema
>;
