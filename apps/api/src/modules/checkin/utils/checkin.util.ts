import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { toDataURL } from 'qrcode';
import { CheckinTokenByteLength } from '@modules/checkin/constants/checkin.constant';
import type { CheckinAttendanceDto } from '@modules/checkin/dtos/checkin.attendance.dto';
import type { CheckinCodeDto } from '@modules/checkin/dtos/checkin.code.dto';
import type { CheckinReissueDto } from '@modules/checkin/dtos/checkin.reissue.dto';
import type { CheckinScanDto } from '@modules/checkin/dtos/checkin.scan.dto';
import type {
    ICheckinAttendance,
    ICheckinCode,
    ICheckinReissue,
    ICheckinScanOutcome,
} from '@modules/checkin/interfaces/checkin.interface';

@Injectable()
export class CheckinUtil {
    generateToken(): string {
        return randomBytes(CheckinTokenByteLength).toString('base64url');
    }

    renderQr(token: string): Promise<string> {
        return toDataURL(token);
    }

    mapScan(outcome: ICheckinScanOutcome): CheckinScanDto {
        return {
            result: outcome.result,
            alreadyCheckedIn: outcome.result === 'already_checked_in',
            checkedInAt: outcome.checkedInAt.toISOString(),
            person: outcome.person,
        };
    }

    mapAttendance(attendance: ICheckinAttendance): CheckinAttendanceDto {
        return {
            id: attendance.id,
            eventPersonId: attendance.eventPersonId,
            eventId: attendance.eventId,
            issuedAt: attendance.issuedAt.toISOString(),
            checkedInAt: attendance.checkedInAt?.toISOString() ?? null,
            checkedInBy: attendance.checkedInBy,
            person: attendance.person,
        };
    }

    mapReissue(reissue: ICheckinReissue): CheckinReissueDto {
        return {
            token: reissue.token,
            issuedAt: reissue.issuedAt.toISOString(),
            qr: reissue.qr,
        };
    }

    mapCode(code: ICheckinCode): CheckinCodeDto {
        return {
            token: code.token,
            issuedAt: code.issuedAt.toISOString(),
            qr: code.qr,
        };
    }
}
