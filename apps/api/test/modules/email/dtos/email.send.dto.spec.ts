import type {
    EmailDeliveryDto,
    EmailPreviewResultDto,
    EmailResendResultDto,
    EmailSendResultDto,
} from '@modules/email/dtos/email.send.dto';
import type {
    EmailDeliveryDto as ContractEmailDeliveryDto,
    EmailPreviewResult as ContractEmailPreviewResultDto,
    EmailResendResult as ContractEmailResendResultDto,
    EmailSendResult as ContractEmailSendResultDto,
} from '@hr-event/contracts';

describe('EmailSendDto (parity)', () => {
    it('matches the contract shape', () => {
        expectTypeOf<EmailDeliveryDto>().toExtend<ContractEmailDeliveryDto>();
        expectTypeOf<EmailSendResultDto>().toExtend<ContractEmailSendResultDto>();
        expectTypeOf<EmailPreviewResultDto>().toExtend<ContractEmailPreviewResultDto>();
        expectTypeOf<EmailResendResultDto>().toExtend<ContractEmailResendResultDto>();
    });
});
