import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { qrTokenTable } from '@modules/checkin/tables/checkin.table';

export type IQRToken = InferSelectModel<typeof qrTokenTable>;

export type IQRTokenInsertData = InferInsertModel<typeof qrTokenTable>;

/** Who the scanned event person is, as the volunteer sees it. */
export interface ICheckinPersonProfile {
    name: string;
    type: string;
    team: string | null;
}

export type ICheckinScanResult = 'checked_in' | 'already_checked_in';

/** The answer of a scan: flagged result, arrival time and the person. */
export interface ICheckinScanOutcome {
    result: ICheckinScanResult;
    checkedInAt: Date;
    person: ICheckinPersonProfile;
}

/** One attendance entry of an event: the active token and who it belongs to. */
export interface ICheckinAttendance {
    id: string;
    eventPersonId: string;
    eventId: string;
    issuedAt: Date;
    checkedInAt: Date | null;
    checkedInBy: string | null;
    person: ICheckinPersonProfile;
}

/** The fresh token of a reissue, with its QR image. */
export interface ICheckinReissue {
    token: string;
    issuedAt: Date;
    qr: string;
}

/** The active code of an event person as HR sees it: the token and its image. */
export interface ICheckinCode {
    token: string;
    issuedAt: Date;
    qr: string;
}
