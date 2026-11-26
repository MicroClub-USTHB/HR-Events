import { useState } from 'react'
import { FileX, QrCode } from 'lucide-react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toCheckinErrorMessage } from '../api/mappers'
import { useAttendance } from '../api/queries'
import type { Attendance, AttendanceFilters } from '../types'
import { AttendanceTable } from './AttendanceTable'
import { ReissueCodeDialog } from './ReissueCodeDialog'

interface AttendancePanelProps {
  eventId: string
  filters: AttendanceFilters
  onPageChange: (page: number) => void
}

// Every active code of the event and its arrival. HR (events.create) can replace a person's code.
export function AttendancePanel({
  eventId,
  filters,
  onPageChange,
}: AttendancePanelProps) {
  const attendance = useAttendance(eventId, filters)
  const canReissue = useCan('events.create')
  const [reissuing, setReissuing] = useState<Attendance>()

  return (
    <section
      aria-labelledby="attendance-heading"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="attendance-heading"
          className="font-display text-base font-semibold text-foreground"
        >
          Attendance
        </h2>
      </div>
      {/* A failed background refresh keeps the last data: the alert is for having no data at all. */}
      {attendance.data === undefined && !attendance.isError ? (
        <AttendanceSkeleton />
      ) : attendance.data === undefined ? (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The attendance could not be loaded"
            description={toCheckinErrorMessage(attendance.error)}
          />
          <McButton
            variant="secondary"
            isLoading={attendance.isFetching}
            onClick={() => void attendance.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      ) : attendance.data.total === 0 ? (
        <EmptyState
          icon={<QrCode />}
          title="No codes yet"
          description="Every person accepted for this event gets a QR code. They appear here once someone is accepted."
        />
      ) : attendance.data.data.length === 0 ? (
        // A page past the end, from an old link.
        <EmptyState
          icon={<FileX />}
          title={`There is no page ${filters.page}`}
          description="The attendance fits on fewer pages."
          action={
            <McButton
              variant="secondary"
              onClick={() => onPageChange(1)}
              className="min-h-11"
            >
              Go to the first page
            </McButton>
          }
        />
      ) : (
        <div
          className={cn(
            'flex flex-col gap-4 transition-opacity',
            attendance.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={attendance.isPlaceholderData}
        >
          <AttendanceTable
            rows={attendance.data.data}
            onReissue={canReissue ? setReissuing : undefined}
          />
          <Pager
            page={attendance.data.page}
            pageSize={attendance.data.pageSize}
            total={attendance.data.total}
            unit={{ one: 'code', other: 'codes' }}
            onPageChange={onPageChange}
            label="Attendance pages"
          />
        </div>
      )}

      <ReissueCodeDialog
        eventId={eventId}
        row={reissuing}
        onClose={() => setReissuing(undefined)}
      />
    </section>
  )
}

function AttendanceSkeleton() {
  return (
    <output aria-label="Loading the attendance" className="flex flex-col gap-2">
      {['a', 'b', 'c', 'd', 'e'].map((row) => (
        <McSkeleton key={row} rectangle height={44} className="w-full" />
      ))}
    </output>
  )
}
