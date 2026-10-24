import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './mocks/server'

// HTMLDialogElement.prototype.showModal and close polyfill for jsdom
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.removeAttribute('open')
  }
}

beforeAll(() => server.listen())
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())
