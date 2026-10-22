import { Injectable } from '@nestjs/common';

const UniqueViolationCode = '23505';

@Injectable()
export class DatabaseUtil {
    isUniqueViolation(error: unknown): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === UniqueViolationCode
        );
    }
}
