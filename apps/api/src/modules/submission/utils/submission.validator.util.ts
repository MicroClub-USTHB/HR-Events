import { Injectable } from '@nestjs/common';
import {
    FormDescriptionMaxLength,
    FormReservedDiscordFieldKey,
    FormShortTextMaxLength,
} from '@modules/form/constants/form.constant';
import type { IFormField } from '@modules/form/interfaces/form.field.interface';
import type { ISubmissionValidationError } from '@modules/submission/exceptions/submission.validation.exception';
import { TeamNameMaxLength } from '@modules/team/constants/team.constant';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** RFC 5321 limit on a full address. */
const EMAIL_MAX_LENGTH = 254;
const PHONE_REGEX = /^\+?[0-9\s\-().]{6,25}$/;
const DISCORD_ID_REGEX = /^[0-9]{17,20}$/;

@Injectable()
export class SubmissionValidatorUtil {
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
                if (val.length > FormShortTextMaxLength) {
                    errors.push({
                        field: key,
                        message: `Must be at most ${FormShortTextMaxLength} characters`,
                    });
                }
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
                if (val.length > FormDescriptionMaxLength) {
                    errors.push({
                        field: key,
                        message: `Must be at most ${FormDescriptionMaxLength} characters`,
                    });
                }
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
