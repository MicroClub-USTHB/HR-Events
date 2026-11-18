// Mirrors SubmissionCsvMaxBytes on the API: a larger export is refused here before the upload starts.
export const CSV_MAX_BYTES = 5 * 1024 * 1024

export function formatFileSize(bytes: number): string {
  const kilobytes = bytes / 1024
  return kilobytes < 1000
    ? `${Math.max(0, Math.round(kilobytes))} KB`
    : `${(kilobytes / 1024).toFixed(1)} MB`
}

/** Why this file cannot be imported, or null when it can. The API still parses and decides. */
export function csvFileError(file: File): string | null {
  if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
    return 'Choose the .csv file exported from Micro Club ID.'
  }
  if (file.size === 0) {
    return 'This file is empty. Export the form’s submissions from Micro Club ID and try again.'
  }
  if (file.size > CSV_MAX_BYTES) {
    return `This file is ${formatFileSize(file.size)}, larger than the ${formatFileSize(CSV_MAX_BYTES)} limit. Export a smaller date range and try again.`
  }
  return null
}
