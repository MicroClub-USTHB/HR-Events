/**
 * Allowed field types of an event form.
 * 'file' is present in the list but disabled in phase 1 until MCID supports files.
 * @public
 */
export enum EnumFormFieldType {
    short_text = 'short_text',
    long_text = 'long_text',
    single_choice = 'single_choice',
    multiple_choice = 'multiple_choice',
    dropdown = 'dropdown',
    email = 'email',
    phone = 'phone',
    file = 'file',
    team = 'team',
    number = 'number',
    date = 'date',
    url = 'url',
    yes_no = 'yes_no',
}
