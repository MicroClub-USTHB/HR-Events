import { Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toSubmissionActionError } from '../api/mappers'
import type { useImportSubmissionsCsv } from '../api/mutations'
import { csvFileError, formatFileSize } from '../lib/csv'
import { formatPullResult } from '../lib/pull'

interface ImportCsvActionProps {
  /** Owned by the status card, so a pull and an import never run at the same time. */
  importCsv: ReturnType<typeof useImportSubmissionsCsv>
  /** A pull is running: the picker waits for it. */
  disabled: boolean
}

// The interim bridge until MCID's project-key read exists (change M1): HR exports the form's submissions from
// MCID's admin panel and imports the CSV through the same ingestion as a pull.
export function ImportCsvAction({ importCsv, disabled }: ImportCsvActionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  // Import and Cancel unmount once used; focus returns to the button that opens the picker.
  const pickerRef = useRef<HTMLButtonElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const isImporting = importCsv.isPending
  const importError = importCsv.isError
    ? toSubmissionActionError(
        importCsv.error,
        'The CSV file could not be imported. Try again.',
      )
    : undefined

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null
    // Reset the input so choosing the same file again still fires a change.
    event.target.value = ''
    importCsv.reset()
    if (chosen === null) {
      return
    }
    const error = csvFileError(chosen)
    setFileError(error)
    setFile(error === null ? chosen : null)
  }

  const cancel = () => {
    importCsv.reset()
    setFile(null)
    setFileError(null)
    pickerRef.current?.focus()
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV export file"
        tabIndex={-1}
        className="sr-only"
        onChange={chooseFile}
      />
      <div className="flex flex-wrap items-center gap-2">
        <McButton
          ref={pickerRef}
          variant="secondary"
          size="sm"
          icon="leading"
          iconDefinition={<Upload aria-hidden="true" />}
          disabled={disabled || isImporting}
          // Focusable while disabled, so focus can land here as the import settles.
          focusableWhenDisabled
          onClick={() => inputRef.current?.click()}
          className="min-h-11"
        >
          Import CSV
        </McButton>
        {file !== null && (
          <>
            <span className="paragraph-xs min-w-0 break-words text-muted-foreground">
              {file.name} ({formatFileSize(file.size)})
            </span>
            <McButton
              variant="primary"
              size="sm"
              isLoading={isImporting}
              // A pull is running: importing now would be refused with 409.
              disabled={disabled}
              focusableWhenDisabled
              onClick={() => {
                importCsv.mutate(file, {
                  onSuccess: (result) => {
                    setFile(null)
                    setFileError(null)
                    pickerRef.current?.focus()
                    toast.success(formatPullResult('Imported', result))
                  },
                })
              }}
              className="min-h-11"
            >
              Import
            </McButton>
            <McButton
              variant="link"
              size="sm"
              disabled={isImporting}
              onClick={cancel}
              className="min-h-11"
            >
              Cancel
            </McButton>
          </>
        )}
      </div>

      {fileError !== null && (
        <McAlert
          variant="destructive"
          title="This file cannot be imported"
          description={fileError}
        />
      )}
      {importError !== undefined && (
        <McAlert
          variant="destructive"
          title="The CSV file was not imported"
          description={importError.message}
        />
      )}
    </div>
  )
}
