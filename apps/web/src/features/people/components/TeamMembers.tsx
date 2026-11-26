import { useState } from 'react'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toPersonError } from '../api/mappers'
import { usePeople } from '../api/queries'

const PAGE_SIZE = 20

interface TeamMembersProps {
  eventId: string
  teamId: string
}

// The members of one team, for the Teams tab (the route passes it in, so teams never imports people).
// Read from the people list filtered by team: the same data, permissions and paging as the People tab.
export function TeamMembers({ eventId, teamId }: TeamMembersProps) {
  const [page, setPage] = useState(1)
  const members = usePeople(eventId, { page, pageSize: PAGE_SIZE, teamId })

  if (members.data === undefined) {
    return members.isError ? (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="The members could not be loaded"
          description={toPersonError(members.error).message}
        />
        <McButton
          variant="secondary"
          isLoading={members.isFetching}
          onClick={() => void members.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    ) : (
      <McSkeleton
        rectangle
        height={88}
        className="w-full"
        aria-busy="true"
        aria-label="Loading the members"
      />
    )
  }

  if (members.data.total === 0) {
    return <p className="paragraph-sm text-muted-foreground">No members yet</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2" aria-label="Members">
        {members.data.data.map((member) => (
          <li key={member.id} className="flex min-w-0 flex-col">
            <span className="paragraph-sm font-medium break-words text-foreground">
              {member.name}
            </span>
            <span className="paragraph-sm break-all text-muted-foreground">
              {member.email}
            </span>
          </li>
        ))}
      </ul>
      {members.data.total > PAGE_SIZE && (
        <Pager
          page={members.data.page}
          pageSize={members.data.pageSize}
          total={members.data.total}
          unit={{ one: 'member', other: 'members' }}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
