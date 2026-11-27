import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import type { ReactNode } from 'react'

// Table v9: features, columns and data must be referentially stable.
const features = tableFeatures({})

export type DataTableColumns<TData extends RowData> = Array<
  ColumnDef<typeof features, TData, any>
>

export const createDataTableColumns = <TData extends RowData>() =>
  createColumnHelper<typeof features, TData>()

/** A heading row above the rows that share a group. */
export interface DataTableGroup {
  key: string
  label: ReactNode
}

interface DataTableProps<TData extends RowData> {
  columns: DataTableColumns<TData>
  data: Array<TData>
  getRowId?: (row: TData) => string
  /** Shows the rows under a heading per group; `data` must already be ordered by group. */
  getGroup?: (row: TData) => DataTableGroup
  /** The row in focus (e.g. the person whose drawer is open): marked with the highlight bar. */
  highlightedRowId?: string
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  getGroup,
  highlightedRowId,
}: DataTableProps<TData>) {
  const table = useTable({ features, columns, data, getRowId })
  const rows = table.getRowModel().rows
  // Consecutive rows of one group share a heading; without getGroup there is a single unlabelled group.
  const groups: Array<{
    key: string
    label: ReactNode | undefined
    rows: typeof rows
  }> = []
  for (const row of rows) {
    const group = getGroup?.(row.original)
    const last = groups.at(-1)
    if (last !== undefined && (group === undefined || last.key === group.key)) {
      last.rows.push(row)
    } else {
      groups.push({
        key: group?.key ?? 'all',
        label: group?.label,
        rows: [row],
      })
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="paragraph-sm w-full text-left tabular-nums">
        <thead className="bg-muted text-muted-foreground">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  className="paragraph-xs px-4 py-2.5 font-medium"
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        {groups.map((group) => (
          // One row group per heading, so the heading labels exactly its own rows.
          <tbody key={group.key}>
            {group.label !== undefined && (
              <tr className="border-t border-border bg-muted/50">
                <th
                  scope="rowgroup"
                  colSpan={columns.length}
                  className="paragraph-xs px-4 py-2 text-left font-semibold text-muted-foreground"
                >
                  {group.label}
                </th>
              </tr>
            )}
            {group.rows.map((row) => (
              <tr
                key={row.id}
                aria-current={row.id === highlightedRowId ? 'true' : undefined}
                className="group/row border-t border-border transition-colors duration-75 hover:bg-primary/5 aria-[current=true]:bg-primary/5"
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    // The first cell draws the highlight bar: the only use of the highlight in tables.
                    className="relative h-12 px-4 py-2 first:group-aria-[current=true]/row:before:absolute first:group-aria-[current=true]/row:before:inset-y-0 first:group-aria-[current=true]/row:before:start-0 first:group-aria-[current=true]/row:before:w-[3px] first:group-aria-[current=true]/row:before:bg-highlight"
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
