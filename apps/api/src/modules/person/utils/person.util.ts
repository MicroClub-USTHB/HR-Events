import { Injectable } from '@nestjs/common';
import type { PersonDto } from '@modules/person/dtos/person.dto';
import type { IPerson } from '@modules/person/interfaces/person.interface';

@Injectable()
export class PersonUtil {
    mapDto(person: IPerson): PersonDto {
        return { id: person.id, name: person.name };
    }
}
