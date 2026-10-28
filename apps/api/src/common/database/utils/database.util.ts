import { Injectable } from '@nestjs/common';

const UniqueViolationCode = '23505';
// `23503` is a plain FK violation; `23001` is RESTRICT refusing a delete.
const ForeignKeyViolationCodes = ['23503', '23001'];

@Injectable()
export class DatabaseUtil {
    private byPgCode(error: unknown, code: string, depth = 2): boolean {
        if (typeof error !== 'object' || error === null || depth === 0) {
            return false;
        }
        if ('code' in error && error.code === code) {
            return true;
        }

        return this.byPgCode(
            (error as { cause?: unknown }).cause,
            code,
            depth - 1,
        );
    }

    isUniqueViolation(error: unknown): boolean {
        return this.byPgCode(error, UniqueViolationCode);
    }

    isForeignKeyViolation(error: unknown): boolean {
        return ForeignKeyViolationCodes.some(code =>
            this.byPgCode(error, code),
        );
    }
}
