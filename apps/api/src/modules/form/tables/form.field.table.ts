import {
    boolean,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';
import type { IFormFieldSettings } from '@modules/form/interfaces/form.field.settings.interface';

export const formFieldTable = pgTable(
    'form_fields',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        formId: uuid('form_id').notNull(),
        key: text('key').notNull(),
        type: text('type').notNull().$type<EnumFormFieldType>(),
        label: text('label').notNull(),
        helpText: text('help_text'),
        required: boolean('required').notNull().default(false),
        options: jsonb('options').$type<string[]>(),
        settings: jsonb('settings').$type<IFormFieldSettings>(),
        position: integer('position').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        uniqueIndex('form_fields_form_id_key_unique').on(
            table.formId,
            table.key,
        ),
        uniqueIndex('form_fields_form_id_position_unique').on(
            table.formId,
            table.position,
        ),
    ],
);
