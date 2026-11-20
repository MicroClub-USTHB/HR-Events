// Public API of the checkin feature. api/service.ts and api/mappers.ts stay internal.
export * from './components'
export { checkinKeys } from './api/keys'
export { attendanceListOptions, useAttendance } from './api/queries'
export { useScanToken, useReissueCode } from './api/mutations'
export { CHECKIN_VIEWS } from './types'
export type {
  Attendance,
  AttendanceFilters,
  CheckinEventOption,
  CheckinPerson,
  CheckinCode,
  CheckinView,
  ReissuedCode,
  ScanFailure,
  ScanOutcome,
} from './types'
