/** An error as it may be logged: its class, Postgres code and constraint, and stack frames, never its message (driver messages carry query parameters). */
export function describeErrorForLog(error: unknown): string {
    if (!(error instanceof Error)) {
        return typeof error;
    }
    const driverError = 'code' in error ? error : error.cause;
    const pgFields =
        typeof driverError === 'object' && driverError !== null
            ? [
                  'code' in driverError ? driverError.code : undefined,
                  'constraint' in driverError
                      ? driverError.constraint
                      : undefined,
              ].filter(value => typeof value === 'string')
            : [];
    const frames = (error.stack ?? '')
        .split('\n')
        .filter(line => line.trimStart().startsWith('at '));
    const name = error.constructor.name;

    return [
        pgFields.length > 0 ? `${name} (${pgFields.join(' ')})` : name,
        ...frames,
    ].join('\n');
}
