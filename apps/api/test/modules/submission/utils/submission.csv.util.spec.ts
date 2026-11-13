import { beforeEach, describe, expect, it } from 'vitest';
import { SubmissionCsvUtil } from '@modules/submission/utils/submission.csv.util';

describe('SubmissionCsvUtil', () => {
    let util: SubmissionCsvUtil;

    beforeEach(() => {
        util = new SubmissionCsvUtil();
    });

    it('parses basic CSV with header and rows', () => {
        const csv = `id,name,email\n1,Alice,alice@example.com\n2,Bob,bob@example.com`;
        const result = util.parse(csv);

        expect(result.error).toBeNull();
        expect(result.rows).toEqual([
            { id: '1', name: 'Alice', email: 'alice@example.com' },
            { id: '2', name: 'Bob', email: 'bob@example.com' },
        ]);
    });

    it('handles quoted fields with commas and line breaks', () => {
        const csv = `id,bio,discord_id\n101,"Line 1\nLine 2, with comma",user#1234\n102,"He said ""Hello""",other#5678`;
        const result = util.parse(csv);

        expect(result.error).toBeNull();
        expect(result.rows).toHaveLength(2);
        expect(result.rows[0].bio).toBe('Line 1\nLine 2, with comma');
        expect(result.rows[1].bio).toBe('He said "Hello"');
    });

    it('handles CRLF line endings and strips UTF-8 BOM', () => {
        const csv = `\uFEFFid,email\r\n1,test@example.com\r\n`;
        const result = util.parse(csv);

        expect(result.error).toBeNull();
        expect(result.rows).toEqual([{ id: '1', email: 'test@example.com' }]);
    });

    it('returns error when CSV is empty or only whitespace', () => {
        expect(util.parse('').error).toBe('CSV file is empty');
        expect(util.parse('   \n  ').error).toBe('CSV file is empty');
    });

    it('returns error when CSV has only header and no data rows', () => {
        expect(util.parse('id,name,email\n').error).toBe(
            'CSV file must contain a header and at least one data row',
        );
    });

    it('returns error when header contains empty column name', () => {
        expect(util.parse('id,,email\n1,val,test@example.com').error).toBe(
            'CSV contains empty header names',
        );
    });

    it('returns error when a quoted field is never closed', () => {
        const result = util.parse('id,name\n1,"Ada');
        expect(result.rows).toEqual([]);
        expect(result.error).toBe(
            'CSV has a quoted field that is never closed',
        );
    });
});
