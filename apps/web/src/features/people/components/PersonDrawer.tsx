import { X } from 'lucide-react'
import { useState } from 'react'
import type { RefObject } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogClose,
  McDialogContent,
} from '@/shared/components/ui/mc-dialog'
import { PersonDetail } from './PersonDetail'
import type { PersonDetailProps } from './PersonDetail'
import { personLinkSelector } from '../lib/person-link'

type PersonDrawerProps = Omit<PersonDetailProps, 'id'> & {
  /** The open event person; undefined closes the drawer. */
  eventPersonId: string | undefined
  onClose: () => void
  /** Where focus goes on close when the person's row is not on screen (a shared link, a filtered-out row). */
  fallbackFocus: RefObject<HTMLElement | null>
}

// The detail of one event person, in a panel on the right. It is a Base UI dialog placed as a drawer
// (mc-drawer is vaul on Radix), so the team select and the edit dialog inside it, Base UI too, stay part of it.
export function PersonDrawer({
  eventPersonId,
  onClose,
  fallbackFocus,
  ...detail
}: PersonDrawerProps) {
  // The last opened person outlives the close, so the panel keeps its text during the exit animation.
  const [shownId, setShownId] = useState(eventPersonId)
  if (eventPersonId !== undefined && eventPersonId !== shownId) {
    setShownId(eventPersonId)
  }

  return (
    <McDialog
      open={eventPersonId !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <McDialogContent
        showCloseButton={false}
        // Back to the link of the person's row; it may be gone (opened from a link, or filtered out).
        finalFocus={() =>
          (shownId &&
            document.querySelector<HTMLElement>(personLinkSelector(shownId))) ||
          fallbackFocus.current ||
          true
        }
        className="top-0 right-0 left-auto h-dvh w-[min(28rem,100%)] translate-x-0 translate-y-0 content-start overflow-y-auto rounded-none rounded-l-lg pt-0 sm:min-h-0"
      >
        {/* Stays on screen while the content scrolls; at phone width it is the only way to close. */}
        <div className="sticky top-0 z-10 -mx-6 flex justify-end bg-popover px-2 pt-2">
          <McDialogClose
            render={
              <McButton
                variant="tertiary"
                size="sm"
                icon="only"
                iconDefinition={<X aria-hidden="true" />}
                aria-label="Close"
                className="min-h-11 min-w-11"
              />
            }
          />
        </div>
        {shownId !== undefined && <PersonDetail id={shownId} {...detail} />}
      </McDialogContent>
    </McDialog>
  )
}
