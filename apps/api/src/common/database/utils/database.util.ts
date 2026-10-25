import { Injectable } from '@nestjs/common';

const UniqueViolationCode = '23505';

@Injectable()
export class DatabaseUtil {
    private static readCode(error: unknown): unknown {
        if (typeof error !== 'object' || error === null) {
            return undefined;
        }
        if ('code' in error) {
            return error.code;
        }
        if ('cause' in error) {
            return DatabaseUtil.readCode(error.cause);
        }

        return undefined;
    }

    isUniqueViolation(error: unknown): boolean {
        return DatabaseUtil.readCode(error) === UniqueViolationCode;
    }
}
