/**
 * The constraints a field can carry, by type: `minLength`/`maxLength` on texts, `min`/`max`/`integer` on numbers and
 * `min`/`max` (a `YYYY-MM-DD` day) on dates. A field with none has `null` settings.
 * @public
 */
export interface IFormFieldSettings {
    min?: number | string;
    max?: number | string;
    integer?: boolean;
    minLength?: number;
    maxLength?: number;
}
