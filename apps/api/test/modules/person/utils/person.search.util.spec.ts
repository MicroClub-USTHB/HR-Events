import { PersonSearchUtil } from '@modules/person/utils/person.search.util';

describe('PersonSearchUtil', () => {
    const util = new PersonSearchUtil();

    it('wraps the search term with contains wildcards', () => {
        expect(util.containsPattern('aya')).toBe('%aya%');
    });

    it('escapes the wildcards and the escape character so they match literally', () => {
        expect(util.containsPattern('50%_off')).toBe('%50\\%\\_off%');
        expect(util.containsPattern('a\\b')).toBe('%a\\\\b%');
    });
});
