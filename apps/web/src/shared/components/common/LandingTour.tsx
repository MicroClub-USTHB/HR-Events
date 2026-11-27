import { LandingDemo } from './LandingDemo'
import { Reveal } from './Reveal'
import type { DemoScreen } from './LandingDemo'
import {
  McTabs,
  McTabsList,
  McTabsPanel,
  McTabsTrigger,
} from '@/shared/components/ui/mc-tabs'

// The tour's screens, each with the words a reader (and a screen reader) gets for the picture beside it.
const screens: { screen: DemoScreen; label: string; text: string }[] = [
  {
    screen: 'overview',
    label: 'Overview',
    text: 'Each event opens on its headcount and on what needs attention: submissions to review, emails that failed, forms about to close.',
  },
  {
    screen: 'people',
    label: 'People',
    text: 'Everyone in the event in one table: their type, their team, and the stage they are at, with the person in focus marked.',
  },
  {
    screen: 'workflows',
    label: 'Workflows',
    text: 'The stages each type of person goes through, in order. Fold the ones you are not working on.',
  },
  {
    screen: 'checkin',
    label: 'Check-in',
    text: 'At the door, scan the QR code from the acceptance email on a phone. A repeat scan is flagged.',
  },
]

// "Inside MC-HR": a tabbed tour of the dashboard, built from still pictures of its screens.
export function LandingTour() {
  return (
    <section
      aria-labelledby="tour-title"
      className="border-b border-border px-4 py-20"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <Reveal className="flex max-w-2xl flex-col gap-2">
          <p className="paragraph-sm font-semibold text-primary">
            Inside MC-HR
          </p>
          <h2
            id="tour-title"
            className="header-sm text-balance text-foreground"
          >
            A look at the dashboard
          </h2>
          <p className="paragraph-md text-muted-foreground">
            Pictures of the screens HR works in, with an example event.
          </p>
        </Reveal>
        <Reveal delay={100}>
          <McTabs defaultValue="overview" className="flex flex-col gap-6">
            <McTabsList variant="line" aria-label="Dashboard screens">
              {screens.map((item) => (
                <McTabsTrigger key={item.screen} value={item.screen}>
                  {item.label}
                </McTabsTrigger>
              ))}
            </McTabsList>
            {screens.map((item) => (
              <McTabsPanel
                key={item.screen}
                value={item.screen}
                className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]"
              >
                <LandingDemo screen={item.screen} />
                <p className="paragraph-md text-foreground lg:pt-4">
                  {item.text}
                </p>
              </McTabsPanel>
            ))}
          </McTabs>
        </Reveal>
      </div>
    </section>
  )
}
