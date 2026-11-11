// Wire shape of an event staff record: camelCase, ISO-8601 strings.
// The member is referenced by Discord ID only (no profile data is stored).
export interface StaffDto {
  id: string;
  eventId: string;
  discordId: string;
  department: string;
  archivedAt: string | null;
}

export type CreateStaffDto = Pick<
  StaffDto,
  "eventId" | "discordId" | "department"
>;
