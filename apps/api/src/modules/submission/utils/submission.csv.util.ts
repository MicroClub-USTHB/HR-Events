import { Injectable } from '@nestjs/common';

export interface ISubmissionCsvParseResult {
    rows: Array<Record<string, string>>;
    error: string | null;
}

/**
 * Utility for parsing CSV exports from MCID or external form tools.
 * Implements RFC 4180 parsing without third-party dependencies.
 * @public
 */
@Injectable()
export class SubmissionCsvUtil {
    /**
     * Splits CSV into array of rows, where each row is an array of field values.
     * Respects quoted fields containing commas, line breaks, and escaped quotes.
     * Returns null when a quoted field is never closed.
     */
    private splitCsvLines(text: string): string[][] | null {
        const lines: string[][] = [];
        let currentRow: string[] = [];
        let currentField = '';
        let insideQuote = false;

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const nextChar = text[i + 1];

            if (insideQuote) {
                if (char === '"') {
                    if (nextChar === '"') {
                        currentField += '"';
                        i++; // Skip escaped quote
                    } else {
                        insideQuote = false;
                    }
                } else {
                    currentField += char;
                }
            } else {
                if (char === '"') {
                    insideQuote = true;
                } else if (char === ',') {
                    currentRow.push(currentField);
                    currentField = '';
                } else if (char === '\r') {
                    if (nextChar === '\n') {
                        i++; // Skip \n in CRLF
                    }
                    currentRow.push(currentField);
                    currentField = '';
                    lines.push(currentRow);
                    currentRow = [];
                } else if (char === '\n') {
                    currentRow.push(currentField);
                    currentField = '';
                    lines.push(currentRow);
                    currentRow = [];
                } else {
                    currentField += char;
                }
            }
        }

        if (insideQuote) {
            return null;
        }

        // Push trailing field/row if not empty
        currentRow.push(currentField);
        if (currentRow.length > 1 || currentRow[0] !== '') {
            lines.push(currentRow);
        }

        return lines;
    }

    /**
     * Parses a CSV string into an array of row objects keyed by header names.
     * Returns parsed rows and error message if invalid (caller throws).
     */
    parse(csvText: string): ISubmissionCsvParseResult {
        const text = csvText.replace(/^\uFEFF/, '').trim();
        if (!text) {
            return { rows: [], error: 'CSV file is empty' };
        }

        const lines = this.splitCsvLines(text);
        if (!lines) {
            return {
                rows: [],
                error: 'CSV has a quoted field that is never closed',
            };
        }
        if (lines.length < 2) {
            return {
                rows: [],
                error: 'CSV file must contain a header and at least one data row',
            };
        }

        const headers = lines[0].map(h => h.trim());
        if (headers.some(h => !h)) {
            return { rows: [], error: 'CSV contains empty header names' };
        }

        const rows: Array<Record<string, string>> = [];
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            // Skip empty trailing rows
            if (line.length === 1 && line[0].trim() === '') {
                continue;
            }

            const row: Record<string, string> = {};
            for (let j = 0; j < headers.length; j++) {
                row[headers[j]] = line[j] !== undefined ? line[j] : '';
            }
            rows.push(row);
        }

        if (!rows.length) {
            return { rows: [], error: 'CSV file contains no data rows' };
        }

        return { rows, error: null };
    }
}
