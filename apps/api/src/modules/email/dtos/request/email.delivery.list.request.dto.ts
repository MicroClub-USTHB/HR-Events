import { z } from 'zod';
import { EMAIL_SEND_STATUSES, EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the delivery list: one event, optional status and kind, paged.
 * @public
 */
export const EmailDeliveryListRequestSchema =
    PaginationOffsetQuerySchema.extend({
        eventId: z.uuid(),
        status: z.enum(EMAIL_SEND_STATUSES).optional(),
        kind: z.enum(EMAIL_TEMPLATE_KINDS).optional(),
    });

/**
 * Query of the delivery list.
 * @public
 */
export type EmailDeliveryListRequestDto = z.infer<
    typeof EmailDeliveryListRequestSchema
>;
