import { Injectable } from '@nestjs/common';
import type { FormDto } from '@modules/form/dtos/form.dto';
import type { IForm } from '@modules/form/interfaces/form.interface';

@Injectable()
export class FormUtil {
    mapDto(form: IForm): FormDto {
        return { id: form.id, name: form.name };
    }
}
