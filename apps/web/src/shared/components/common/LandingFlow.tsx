import { ClipboardCheck, FileText, Inbox, QrCode } from 'lucide-react'
import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

interface Step {
  icon: ReactNode
  title: string
  text: string
}

// The phase-1 path of one event, in order (scope S7, S8, S10-S11, S13-S14).
const steps: Step[] = [
  {
    icon: <FileText />,
    title: 'Publish the forms',
    text: 'Build registration and feedback forms with the fields you need, open them, and share their public link.',
  },
  {
    icon: <Inbox />,
    title: 'Collect the registrations',
    text: 'Submissions arrive through MCID and are pulled in on a schedule or when you ask. A returning person is recognised.',
  },
  {
    icon: <ClipboardCheck />,
    title: 'Review every person',
    text: 'Accept, waitlist or reject with a reason, one by one or in bulk. Each type of person follows its own workflow.',
  },
  {
    icon: <QrCode />,
    title: 'Email and check in',
    text: 'Send the acceptance email with a personal QR code, then scan it at the door from a phone.',
  },
]

export function LandingFlow() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-20 border-y border-border px-4 py-20"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Reveal className="flex max-w-2xl flex-col gap-2">
          <p className="paragraph-sm font-semibold text-primary">
            How it works
          </p>
          <h2
            id="how-it-works-title"
            className="header-sm text-balance text-foreground"
          >
            From the first form to the front door
          </h2>
        </Reveal>
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex">
              <Reveal
                delay={index * 100}
                className="flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-landing-ink text-white shadow-md [&_svg]:size-5">
                    {step.icon}
                  </span>
                  <span
                    className="font-display text-sm font-semibold text-muted-foreground tabular-nums"
                    aria-hidden="true"
                  >
                    0{index + 1}
                  </span>
                </div>
                <h3 className="paragraph-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="paragraph-sm text-muted-foreground">
                  {step.text}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
