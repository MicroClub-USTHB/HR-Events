import { Injectable } from '@nestjs/common';

const UniqueViolationCode = '23505';
const ForeignKeyViolationCode = '23503';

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
        return this.byPgCode(error, ForeignKeyViolationCode);
    }
}
