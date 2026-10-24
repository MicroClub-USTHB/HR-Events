import { Injectable } from '@nestjs/common';

const UniqueViolationCode = '23505';
const ForeignKeyViolationCode = '23503';

@Injectable()
export class DatabaseUtil {
    private byPgCode(error: unknown, code: string): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === code
        );
    }

    isUniqueViolation(error: unknown): boolean {
        return this.byPgCode(error, UniqueViolationCode);
    }

    isForeignKeyViolation(error: unknown): boolean {
        return this.byPgCode(error, ForeignKeyViolationCode);
    }
}
