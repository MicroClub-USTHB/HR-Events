import { EventSearchUtil } from '@modules/event/utils/event.search.util';

describe('EventSearchUtil', () => {
    const util = new EventSearchUtil();

    it('keeps an ordinary term a substring pattern', () => {
        expect(util.containsPattern('stand')).toBe('%stand%');
    });

    it('escapes a literal percent', () => {
        expect(util.containsPattern('100%')).toBe('%100\\%%');
    });

    it('escapes an underscore', () => {
        expect(util.containsPattern('a_b')).toBe('%a\\_b%');
    });

    it('escapes a backslash by doubling it', () => {
        expect(util.containsPattern('back\\slash')).toBe('%back\\\\slash%');
    });

    it('escapes every wildcard character together', () => {
        expect(util.containsPattern('%_\\')).toBe('%\\%\\_\\\\%');
    });
});
