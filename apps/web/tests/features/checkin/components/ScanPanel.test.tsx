import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, delay } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EnumCheckinStatusCodeError } from '@hr-event/contracts'
import {
  ScanPanel,
  SLOW_SCAN_MS,
} from '@/features/checkin/components/ScanPanel'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import {
  alreadyCheckedInDto,
  checkedInDto,
  checkinError,
  scanHandler,
  scanTokenValue,
} from '../../../mocks/checkin'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

// jsdom has no camera: the library is replaced by a fake that either fails to start or decodes one code.
const camera = vi.hoisted(() => ({
  startError: undefined as unknown,
  decoded: undefined as string | undefined,
  // How many times the fake reads the same code (a QR held in front of the camera is read again and again).
  reads: 1,
}))

vi.mock('qr-scanner', () => ({
  default: class {
    constructor(
      _video: HTMLVideoElement,
      private onDecode: (result: { data: string }) => void,
    ) {}
    start() {
      if (camera.startError !== undefined) {
        return Promise.reject(camera.startError)
      }
      if (camera.decoded !== undefined) {
        const text = camera.decoded
        queueMicrotask(() => this.onDecode({ data: text }))
        // Later reads land while the scan is sent and while its answer is shown.
        for (let read = 1; read < camera.reads; read++) {
          setTimeout(() => this.onDecode({ data: text }), read * 40)
        }
      }
      return Promise.resolve()
    }
    destroy() {}
  },
}))

const renderPanel = () =>
  renderWithRouter(<ScanPanel eventId={eventDto.id} />, {
    permissions: ['events.checkin'],
  })

async function typeCode(code = scanTokenValue) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Type the code instead'), code)
  await user.click(screen.getByRole('button', { name: 'Check in' }))
  return user
}

beforeEach(() => {
  camera.startError = undefined
  camera.decoded = undefined
  camera.reads = 1
})

describe('ScanPanel', () => {
  it('checks a typed code in and shows who arrived', async () => {
    server.use(scanHandler())
    await renderPanel()

    await typeCode()

    expect(
      await screen.findByRole('heading', { name: 'Checked in' }),
    ).toBeVisible()
    expect(screen.getByText('Sara B.')).toBeVisible()
    expect(screen.getByText('Participant')).toBeVisible()
    expect(screen.getByText('Les Codeurs')).toBeVisible()
    // 08:41 UTC is 09:41 in Algiers.
    expect(screen.getByText('09:41')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Scan next' })).toHaveFocus()
  })

  it('clears the code and returns focus to it for the next person', async () => {
    server.use(scanHandler())
    await renderPanel()
    const user = await typeCode()

    await user.click(await screen.findByRole('button', { name: 'Scan next' }))

    const field = screen.getByLabelText('Type the code instead')
    expect(field).toHaveValue('')
    expect(field).toHaveFocus()
  })

  it('shows a repeat scan apart, with the first arrival time', async () => {
    server.use(scanHandler(alreadyCheckedInDto))
    await renderPanel()

    await typeCode()

    expect(
      await screen.findByRole('heading', { name: 'Already checked in' }),
    ).toBeVisible()
    expect(screen.getByText('First arrival')).toBeVisible()
  })

  it('shows a rejection with its reason and no retry', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, () =>
        checkinError(409, EnumCheckinStatusCodeError.wrongEvent),
      ),
    )
    await renderPanel()

    await typeCode()

    expect(
      await screen.findByRole('heading', { name: 'Not checked in' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'This code belongs to another event. Check the selected event.',
      ),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Retry this scan' }),
    ).not.toBeInTheDocument()
  })

  it('retries the same scan after a lost connection', async () => {
    const sent: unknown[] = []
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, () => HttpResponse.error(), {
        once: true,
      }),
      http.post(`${apiUrl}/v1/staff/checkin/scan`, async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(
          { data: checkedInDto },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPanel()

    const user = await typeCode()
    expect(
      await screen.findByRole('heading', { name: 'Scan not sent' }),
    ).toBeVisible()
    const retry = screen.getByRole('button', { name: 'Retry this scan' })
    expect(retry).toHaveFocus()

    await user.click(retry)

    expect(
      await screen.findByRole('heading', { name: 'Checked in' }),
    ).toBeVisible()
    expect(sent).toEqual([{ token: scanTokenValue, eventId: eventDto.id }])
  })

  it('asks for a code before sending an empty one', async () => {
    await renderPanel()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Check in' }))

    expect(
      screen.getByText('Enter the code printed under the QR code.'),
    ).toBeVisible()
  })

  it('sends a code read by the camera', async () => {
    camera.decoded = scanTokenValue
    server.use(scanHandler())
    await renderPanel()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Start camera' }))

    expect(
      await screen.findByRole('heading', { name: 'Checked in' }),
    ).toBeVisible()
  })

  it('sends a code held in front of the camera only once', async () => {
    camera.decoded = scanTokenValue
    camera.reads = 4
    let requests = 0
    server.use(
      http.post(`${apiUrl}/v1/staff/checkin/scan`, async () => {
        requests += 1
        await delay(50)
        return HttpResponse.json(
          { data: checkedInDto },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPanel()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Start camera' }))

    expect(
      await screen.findByRole('heading', { name: 'Checked in' }),
    ).toBeVisible()
    // The last read lands after the answer is on screen: it must not start a second scan.
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(screen.getByRole('heading', { name: 'Checked in' })).toBeVisible()
    expect(requests).toBe(1)
  })

  it('explains a blocked camera and keeps the typed code working', async () => {
    camera.startError = new DOMException('Denied', 'NotAllowedError')
    server.use(scanHandler())
    await renderPanel()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Start camera' }))

    expect(await screen.findByText('Camera access is blocked')).toBeVisible()
    await typeCode()
    expect(
      await screen.findByRole('heading', { name: 'Checked in' }),
    ).toBeVisible()
  })

  it('explains a missing camera', async () => {
    camera.startError = 'Camera not found.'
    await renderPanel()
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Start camera' }))

    expect(await screen.findByText('No camera available')).toBeVisible()
  })

  it('shows the offline notice while the browser is offline', async () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await renderPanel()

    expect(
      screen.getByText(
        'You are offline. Scans cannot be recorded until the connection is back.',
      ),
    ).toBeVisible()

    onLine.mockReturnValue(true)
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    expect(screen.queryByText(/You are offline/)).not.toBeInTheDocument()
    onLine.mockRestore()
  })

  describe('a slow scan', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('offers to send the same scan again, and the new answer wins', async () => {
      server.use(
        http.post(
          `${apiUrl}/v1/staff/checkin/scan`,
          async () => {
            await delay('infinite')
            return HttpResponse.json({ data: checkedInDto })
          },
          { once: true },
        ),
        scanHandler(),
      )
      await renderPanel()
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      await user.type(
        screen.getByLabelText('Type the code instead'),
        scanTokenValue,
      )
      await user.click(screen.getByRole('button', { name: 'Check in' }))

      expect(await screen.findByText('Checking the code…')).toBeVisible()
      expect(
        screen.queryByRole('button', { name: 'Send again' }),
      ).not.toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(SLOW_SCAN_MS)
      })
      await user.click(
        await screen.findByRole('button', { name: 'Send again' }),
      )

      await waitFor(() =>
        expect(
          screen.getByRole('heading', { name: 'Checked in' }),
        ).toBeVisible(),
      )
    })
  })
})
