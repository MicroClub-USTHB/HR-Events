import { describe, expect, it } from 'vitest';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { IFormFieldSettings } from '@modules/form/interfaces/form.field.settings.interface';
import { SubmissionValidatorUtil } from '@modules/submission/utils/submission.validator.util';

describe('SubmissionValidatorUtil', () => {
    const validator = new SubmissionValidatorUtil();

    const sampleFields: IFormField[] = [
        {
            id: 'field-1',
            formId: 'form-1',
            key: 'first_name',
            type: EnumFormFieldType.short_text,
            label: 'First Name',
            helpText: null,
            required: true,
            options: null,
            settings: null,
            position: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-2',
            formId: 'form-1',
            key: 'bio',
            type: EnumFormFieldType.long_text,
            label: 'Bio',
            helpText: null,
            required: false,
            options: null,
            settings: null,
            position: 2,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-3',
            formId: 'form-1',
            key: 'email',
            type: EnumFormFieldType.email,
            label: 'Email Address',
            helpText: null,
            required: true,
            options: null,
            settings: null,
            position: 3,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-4',
            formId: 'form-1',
            key: 'phone',
            type: EnumFormFieldType.phone,
            label: 'Phone Number',
            helpText: null,
            required: false,
            options: null,
            settings: null,
            position: 4,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-5',
            formId: 'form-1',
            key: 'discord_id',
            type: EnumFormFieldType.short_text,
            label: 'Discord ID',
            helpText: null,
            required: true,
            options: null,
            settings: null,
            position: 5,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-6',
            formId: 'form-1',
            key: 'track',
            type: EnumFormFieldType.single_choice,
            label: 'Track',
            helpText: null,
            required: true,
            options: ['web', 'ai', 'cyber'],
            settings: null,
            position: 6,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-7',
            formId: 'form-1',
            key: 'interests',
            type: EnumFormFieldType.multiple_choice,
            label: 'Interests',
            helpText: null,
            required: false,
            options: ['coding', 'design', 'gaming'],
            settings: null,
            position: 7,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'field-8',
            formId: 'form-1',
            key: 'level',
            type: EnumFormFieldType.dropdown,
            label: 'Level',
            helpText: null,
            required: true,
            options: ['L1', 'L2', 'L3', 'M1', 'M2'],
            settings: null,
            position: 8,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];

    it('returns no errors for valid complete answers', () => {
        const answers = {
            first_name: 'John',
            bio: 'Software engineer from Algiers',
            email: 'john@example.com',
            phone: '+213555123456',
            discord_id: '123456789012345678',
            track: 'web',
            interests: ['coding', 'gaming'],
            level: 'L3',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors).toHaveLength(0);
    });

    it('allows omitting optional fields', () => {
        const answers = {
            first_name: 'John',
            email: 'john@example.com',
            discord_id: '123456789012345678',
            track: 'web',
            level: 'M1',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors).toHaveLength(0);
    });

    it('rejects an email longer than 254 characters', () => {
        const errors = validator.validate(sampleFields, {
            first_name: 'John',
            email: `${'a'.repeat(250)}@example.com`,
            discord_id: '123456789012345678',
            track: 'web',
            level: 'M1',
        });
        expect(errors.map(e => e.field)).toEqual(['email']);
    });

    it('collects all missing required fields at once', () => {
        const answers = {};

        const errors = validator.validate(sampleFields, answers);
        const fieldsInError = errors.map(e => e.field);

        expect(fieldsInError).toContain('first_name');
        expect(fieldsInError).toContain('email');
        expect(fieldsInError).toContain('discord_id');
        expect(fieldsInError).toContain('track');
        expect(fieldsInError).toContain('level');
        expect(fieldsInError).not.toContain('bio');
        expect(fieldsInError).not.toContain('phone');
        expect(fieldsInError).not.toContain('interests');
    });

    it('rejects invalid email and invalid phone format', () => {
        const answers = {
            first_name: 'John',
            email: 'invalid-email',
            phone: 'abc',
            discord_id: '123456789012345678',
            track: 'web',
            level: 'L1',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors.some(e => e.field === 'email')).toBe(true);
        expect(errors.some(e => e.field === 'phone')).toBe(true);
    });

    it('rejects invalid discord snowflake id', () => {
        const answers = {
            first_name: 'John',
            email: 'john@example.com',
            discord_id: 'not-a-snowflake',
            track: 'web',
            level: 'L1',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors).toEqual([
            {
                field: 'discord_id',
                message: expect.stringContaining('Discord snowflake'),
            },
        ]);
    });

    it('rejects values not matching choices or dropdown options', () => {
        const answers = {
            first_name: 'John',
            email: 'john@example.com',
            discord_id: '123456789012345678',
            track: 'hardware',
            interests: ['crypto'],
            level: 'PhD',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors.some(e => e.field === 'track')).toBe(true);
        expect(errors.some(e => e.field === 'interests')).toBe(true);
        expect(errors.some(e => e.field === 'level')).toBe(true);
    });

    it('rejects unexpected fields not configured on the form', () => {
        const answers = {
            first_name: 'John',
            email: 'john@example.com',
            discord_id: '123456789012345678',
            track: 'web',
            level: 'L1',
            hack_field: 'malicious',
        };

        const errors = validator.validate(sampleFields, answers);
        expect(errors).toEqual([
            {
                field: 'hack_field',
                message: expect.stringContaining('Unexpected field'),
            },
        ]);
    });

    it('rejects file field type as disabled', () => {
        const fileFields: IFormField[] = [
            {
                id: 'field-file',
                formId: 'form-1',
                key: 'cv',
                type: EnumFormFieldType.file,
                label: 'CV',
                helpText: null,
                required: false,
                options: null,
                settings: null,
                position: 1,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
        ];

        const errors = validator.validate(fileFields, { cv: 'some-file.pdf' });
        expect(errors).toEqual([
            {
                field: 'cv',
                message: expect.stringContaining(
                    'File uploads are currently disabled',
                ),
            },
        ]);
    });

    describe('team field', () => {
        const teamField: IFormField = {
            id: 'team-field',
            formId: 'f1',
            key: 'team',
            type: EnumFormFieldType.team,
            label: 'Team',
            helpText: null,
            required: true,
            options: null,
            settings: null,
            position: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        it('accepts a team name', () => {
            expect(validator.validate([teamField], { team: 'Alpha' })).toEqual(
                [],
            );
        });

        it('requires a team when the field is required', () => {
            expect(validator.validate([teamField], { team: '' })).toEqual([
                { field: 'team', message: 'Team is required' },
            ]);
        });

        it('rejects a name longer than a team name can be', () => {
            const errors = validator.validate([teamField], {
                team: 'a'.repeat(121),
            });

            expect(errors).toEqual([
                { field: 'team', message: 'Must be at most 120 characters' },
            ]);
        });
    });
});

function richField(
    type: EnumFormFieldType,
    settings: IFormFieldSettings | null = null,
    required = false,
): IFormField {
    return {
        id: 'field',
        formId: 'form',
        key: 'answer',
        type,
        label: 'Answer',
        helpText: null,
        required,
        options: null,
        settings,
        position: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

describe('SubmissionValidatorUtil: richer fields', () => {
    const validator = new SubmissionValidatorUtil();
    const check = (f: IFormField, value: unknown) =>
        validator.validate([f], { answer: value }).map(e => e.message);

    describe('number', () => {
        const number = richField(EnumFormFieldType.number, {
            min: 1,
            max: 5,
            integer: true,
        });

        it('accepts a whole number inside the bounds', () => {
            expect(check(number, 3)).toEqual([]);
            expect(check(number, 1)).toEqual([]);
            expect(check(number, 5)).toEqual([]);
        });

        it('refuses what is not a number, including a numeric string', () => {
            expect(check(number, '3')).toEqual(['Must be a number']);
            expect(check(number, Number.NaN)).toEqual(['Must be a number']);
        });

        it('refuses a fraction when whole numbers are required', () => {
            expect(check(number, 2.5)).toEqual(['Must be a whole number']);
        });

        it('refuses a value outside the bounds', () => {
            expect(check(number, 0)).toEqual(['Must be at least 1']);
            expect(check(number, 6)).toEqual(['Must be at most 5']);
        });

        it('accepts a fraction when nothing says whole', () => {
            expect(check(richField(EnumFormFieldType.number), 2.5)).toEqual([]);
        });

        it('treats zero as an answer, not as empty', () => {
            expect(
                validator.validate(
                    [richField(EnumFormFieldType.number, null, true)],
                    {
                        answer: 0,
                    },
                ),
            ).toEqual([]);
        });
    });

    describe('date', () => {
        const date = richField(EnumFormFieldType.date, {
            min: '2026-01-01',
            max: '2026-12-31',
        });

        it('accepts a real day inside the bounds', () => {
            expect(check(date, '2026-06-15')).toEqual([]);
            expect(check(date, '2026-01-01')).toEqual([]);
            expect(check(date, '2026-12-31')).toEqual([]);
        });

        it('refuses text that is not a calendar day', () => {
            for (const value of [
                '2026-02-30',
                '15/06/2026',
                'tomorrow',
                20260615,
            ]) {
                expect(check(date, value)).toEqual([
                    'Must be a date written YYYY-MM-DD',
                ]);
            }
        });

        it('refuses a day outside the bounds', () => {
            expect(check(date, '2025-12-31')).toEqual([
                'Must be on or after 2026-01-01',
            ]);
            expect(check(date, '2027-01-01')).toEqual([
                'Must be on or before 2026-12-31',
            ]);
        });
    });

    describe('url', () => {
        const url = richField(EnumFormFieldType.url);

        it('accepts http and https addresses', () => {
            expect(check(url, 'https://example.com/a?b=1')).toEqual([]);
            expect(check(url, 'http://example.com')).toEqual([]);
        });

        it('refuses other schemes and non-addresses', () => {
            for (const value of [
                'javascript:alert(1)',
                'ftp://example.com',
                'example.com',
                'not a url',
                42,
            ]) {
                expect(check(url, value)).toEqual([
                    'Must be a web address (http or https)',
                ]);
            }
        });

        it('refuses an address longer than the limit', () => {
            expect(
                check(url, `https://example.com/${'a'.repeat(2100)}`),
            ).toEqual(['Must be a web address (http or https)']);
        });
    });

    describe('yes_no', () => {
        const yesNo = richField(EnumFormFieldType.yes_no);

        it('accepts true and false', () => {
            expect(check(yesNo, true)).toEqual([]);
            expect(check(yesNo, false)).toEqual([]);
        });

        it('refuses anything else', () => {
            expect(check(yesNo, 'yes')).toEqual(['Must be yes or no']);
            expect(check(yesNo, 1)).toEqual(['Must be yes or no']);
        });

        it('needs a yes when the field is required, like a box to tick', () => {
            const required = richField(EnumFormFieldType.yes_no, null, true);

            expect(check(required, true)).toEqual([]);
            expect(check(required, false)).toEqual(['Answer must be accepted']);
        });

        it('lets an optional yes/no be no', () => {
            expect(check(yesNo, false)).toEqual([]);
        });
    });

    describe('text lengths', () => {
        const short = richField(EnumFormFieldType.short_text, {
            minLength: 3,
            maxLength: 6,
        });

        it('keeps the answer between the minimum and maximum length', () => {
            expect(check(short, 'abcd')).toEqual([]);
            expect(check(short, 'ab')).toEqual([
                'Must be at least 3 characters',
            ]);
            expect(check(short, 'abcdefg')).toEqual([
                'Must be at most 6 characters',
            ]);
        });

        it('never lets a setting raise the platform limit', () => {
            const loose = richField(EnumFormFieldType.short_text, {
                maxLength: 5000,
            });
            expect(check(loose, 'a'.repeat(256))).toEqual([
                'Must be at most 255 characters',
            ]);
        });

        it('applies to long text too', () => {
            const long = richField(EnumFormFieldType.long_text, {
                minLength: 10,
            });
            expect(check(long, 'short')).toEqual([
                'Must be at least 10 characters',
            ]);
        });
    });
});
