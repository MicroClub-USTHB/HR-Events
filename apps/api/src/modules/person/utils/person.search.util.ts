import { Injectable } from '@nestjs/common';

/**
 * Builds the ILIKE contains-pattern of a search term so that `%`, `_` and the
 * backslash escape character match themselves literally.
 * @public
 */
@Injectable()
export class PersonSearchUtil {
    containsPattern(search: string): string {
        return `%${search.replace(/[\\%_]/g, character => `\\${character}`)}%`;
    }
}
