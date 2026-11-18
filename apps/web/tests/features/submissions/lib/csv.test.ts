import { describe, expect, it } from 'vitest'
import {
  CSV_MAX_BYTES,
  csvFileError,
  formatFileSize,
} from '@/features/submissions/lib/csv'

const file = (name: string, bytes: number, type = 'text/csv') =>
  new File([new Uint8Array(bytes)], name, { type })

describe('csvFileError', () => {
  it('accepts a CSV export', () => {
    expect(csvFileError(file('export.csv', 1024))).toBeNull()
  })

  it('accepts a CSV the browser typed without an extension', () => {
    expect(csvFileError(file('export', 1024, 'text/csv'))).toBeNull()
  })

  it('refuses another file type', () => {
    expect(csvFileError(file('export.txt', 1024, 'text/plain'))).toMatch(
      /\.csv file exported from Micro Club ID/,
    )
  })

  it('refuses an empty file', () => {
    expect(csvFileError(file('export.csv', 0))).toMatch(/empty/)
  })

  it('refuses a file above the API limit', () => {
    expect(csvFileError(file('export.csv', CSV_MAX_BYTES + 1))).toMatch(
      /larger than the 5\.0 MB limit/,
    )
  })
})

describe('formatFileSize', () => {
  it('prints kilobytes below a megabyte', () => {
    expect(formatFileSize(0)).toBe('0 KB')
    expect(formatFileSize(2 * 1024)).toBe('2 KB')
  })

  it('prints megabytes with one decimal from a megabyte up', () => {
    expect(formatFileSize(CSV_MAX_BYTES)).toBe('5.0 MB')
  })
})
