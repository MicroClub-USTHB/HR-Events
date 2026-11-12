import { z } from 'zod'

// Same limits as the API (apps/api workflow.constant.ts), so most mistakes are caught before a request.
// Uniqueness is the API's check (51309).
export const WORKFLOW_NAME_MAX = 100
export const STAGE_NAME_MAX = 100

export const workflowNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name.')
  .max(
    WORKFLOW_NAME_MAX,
    `Keep the name under ${WORKFLOW_NAME_MAX} characters.`,
  )

export const stageNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name.')
  .max(STAGE_NAME_MAX, `Keep the name under ${STAGE_NAME_MAX} characters.`)
