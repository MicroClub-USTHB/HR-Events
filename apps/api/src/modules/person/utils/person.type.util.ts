import { Injectable } from '@nestjs/common';
import type { PersonTypeDto } from '@modules/person/dtos/person.type.dto';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';

@Injectable()
export class PersonTypeUtil {
    mapDto(personType: IPersonType): PersonTypeDto {
        return {
            id: personType.id,
            name: personType.name,
            isBuiltin: personType.isBuiltin,
            archivedAt: personType.archivedAt?.toISOString() ?? null,
        };
    }
}
