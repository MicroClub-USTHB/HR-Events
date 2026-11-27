import { Injectable } from '@nestjs/common';
import {
    FormDescriptionMaxLength,
    FormReservedDiscordFieldKey,
    FormShortTextMaxLength,
    FormUrlMaxLength,
} from '@modules/form/constants/form.constant';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { ISubmissionValidationError } from '@modules/submission/exceptions/submission.validation.exception';
import { TeamNameMaxLength } from '@modules/team/constants/team.constant';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** RFC 5321 limit on a full address. */
const EMAIL_MAX_LENGTH = 254;
const PHONE_REGEX = /^\+?[0-9\s\-().]{6,25}$/;
const DISCORD_ID_REGEX = /^[0-9]{17,20}$/;
const DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day written YYYY-MM-DD (2026-02-30 is not one). */
function isCalendarDay(value: string): boolean {
    if (!DAY_REGEX.test(value)) {
        return false;
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
    );
}

@Injectable()
export class SubmissionValidatorUtil {
    private validateLength(
        field: IFormField,
        val: string,
        cap: number,
        errors: ISubmissionValidationError[],
    ): void {
        const max = Math.min(field.settings?.maxLength ?? cap, cap);
        if (val.length > max) {
            errors.push({
                field: field.key,
                message: `Must be at most ${max} characters`,
            });
        }
        const min = field.settings?.minLength;
        if (min !== undefined && val.length < min) {
            errors.push({
                field: field.key,
                message: `Must be at least ${min} characters`,
            });
        }
    }

    private validateFieldValue(
        field: IFormField,
        val: unknown,
        errors: ISubmissionValidationError[],
    ): void {
        const key = field.key;

        switch (field.type) {
            case 'short_text': {
                if (typeof val !== 'string') {
                    errors.push({
                        field: key,
                        message: 'Value must be a string',
                    });
                    break;
                }
                this.validateLength(field, val, FormShortTextMaxLength, errors);
                if (
                    key === FormReservedDiscordFieldKey &&
                    !DISCORD_ID_REGEX.test(val)
                ) {
                    errors.push({
                        field: key,
                        message:
                            'Must be a valid Discord snowflake ID (17-20 digits)',
                    });
                }
                break;
            }
            case 'team': {
                if (typeof val !== 'string' || val.trim() === '') {
                    errors.push({
                        field: key,
                        message: 'Choose a team or name a new one',
                    });
                    break;
                }
                if (val.trim().length > TeamNameMaxLength) {
                    errors.push({
                        field: key,
                        message: `Must be at most ${TeamNameMaxLength} characters`,
                    });
                }
                break;
            }
            case 'long_text': {
                if (typeof val !== 'string') {
                    errors.push({
                        field: key,
                        message: 'Value must be a string',
                    });
                    break;
                }
                this.validateLength(
                    field,
                    val,
                    FormDescriptionMaxLength,
                    errors,
                );
                break;
            }
            case 'email': {
                if (
                    typeof val !== 'string' ||
                    val.length > EMAIL_MAX_LENGTH ||
                    !EMAIL_REGEX.test(val)
                ) {
                    errors.push({
                        field: key,
                        message: 'Must be a valid email address',
                    });
                }
                break;
            }
            case 'phone': {
                if (typeof val !== 'string' || !PHONE_REGEX.test(val)) {
                    errors.push({
                        field: key,
                        message: 'Must be a valid phone number',
                    });
                }
                break;
            }
            case 'single_choice':
            case 'dropdown': {
                if (typeof val !== 'string') {
                    errors.push({
                        field: key,
                        message: 'Value must be a string',
                    });
                    break;
                }
                const allowed = field.options ?? [];
                if (!allowed.includes(val)) {
                    errors.push({
                        field: key,
                        message: `Must be one of the allowed options: ${allowed.join(', ')}`,
                    });
                }
                break;
            }
            case 'multiple_choice': {
                if (!Array.isArray(val)) {
                    errors.push({
                        field: key,
                        message: 'Value must be an array of selected options',
                    });
                    break;
                }
                const allowed = new Set(field.options ?? []);
                for (const item of val) {
                    if (typeof item !== 'string' || !allowed.has(item)) {
                        errors.push({
                            field: key,
                            message: `Invalid option selected: "${String(item)}"`,
                        });
                        break;
                    }
                }
                break;
            }
            case 'number': {
                if (typeof val !== 'number' || !Number.isFinite(val)) {
                    errors.push({
                        field: key,
                        message: 'Must be a number',
                    });
                    break;
                }
                const { min, max, integer } = field.settings ?? {};
                if (integer && !Number.isInteger(val)) {
                    errors.push({
                        field: key,
                        message: 'Must be a whole number',
                    });
                }
                if (typeof min === 'number' && val < min) {
                    errors.push({
                        field: key,
                        message: `Must be at least ${min}`,
                    });
                }
                if (typeof max === 'number' && val > max) {
                    errors.push({
                        field: key,
                        message: `Must be at most ${max}`,
                    });
                }
                break;
            }
            case 'date': {
                if (typeof val !== 'string' || !isCalendarDay(val)) {
                    errors.push({
                        field: key,
                        message: 'Must be a date written YYYY-MM-DD',
                    });
                    break;
                }
                const { min, max } = field.settings ?? {};
                // Days written YYYY-MM-DD compare correctly as text.
                if (typeof min === 'string' && val < min) {
                    errors.push({
                        field: key,
                        message: `Must be on or after ${min}`,
                    });
                }
                if (typeof max === 'string' && val > max) {
                    errors.push({
                        field: key,
                        message: `Must be on or before ${max}`,
                    });
                }
                break;
            }
            case 'url': {
                let isWebAddress = false;
                if (typeof val === 'string' && val.length <= FormUrlMaxLength) {
                    try {
                        const { protocol } = new URL(val);
                        isWebAddress =
                            protocol === 'http:' || protocol === 'https:';
                    } catch {
                        isWebAddress = false;
                    }
                }
                if (!isWebAddress) {
                    errors.push({
                        field: key,
                        message: 'Must be a web address (http or https)',
                    });
                }
                break;
            }
            case 'yes_no': {
                if (typeof val !== 'boolean') {
                    errors.push({
                        field: key,
                        message: 'Must be yes or no',
                    });
                    break;
                }
                // A required yes/no is a box that must be ticked (accepting the rules, say).
                if (field.required && !val) {
                    errors.push({
                        field: key,
                        message: `${field.label} must be accepted`,
                    });
                }
                break;
            }
            case 'file': {
                errors.push({
                    field: key,
                    message: 'File uploads are currently disabled',
                });
                break;
            }
            default: {
                const unknownType = String((field as { type: unknown }).type);
                errors.push({
                    field: key,
                    message: `Unsupported field type: ${unknownType}`,
                });
            }
        }
    }

    /**
     * Validates answers submitted to a form against its configured fields.
     * Returns an array of field errors, or an empty array if all answers are valid.
     */
    validate(
        fields: IFormField[],
        answers: Record<string, unknown>,
    ): ISubmissionValidationError[] {
        const errors: ISubmissionValidationError[] = [];
        const fieldMap = new Map<string, IFormField>();

        for (const field of fields) {
            fieldMap.set(field.key, field);
        }

        // 1. Check for unexpected fields in answers
        for (const key of Object.keys(answers)) {
            if (!fieldMap.has(key)) {
                errors.push({
                    field: key,
                    message: 'Unexpected field not defined on this form',
                });
            }
        }

        // 2. Validate each configured field
        for (const field of fields) {
            const key = field.key;
            const val = answers[key];
            const isEmpty =
                val === undefined ||
                val === null ||
                val === '' ||
                (Array.isArray(val) && val.length === 0);

            if (field.required && isEmpty) {
                errors.push({
                    field: key,
                    message: `${field.label} is required`,
                });
                continue;
            }

            // Optional field that was left empty: valid
            if (isEmpty) {
                continue;
            }

            // Value is present: validate according to field type
            this.validateFieldValue(field, val, errors);
        }

        return errors;
    }
}
