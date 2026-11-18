import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import { Fragment } from 'react'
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
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  getGroup,
}: DataTableProps<TData>) {
  const table = useTable({ features, columns, data, getRowId })
  const rows = table.getRowModel().rows

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="paragraph-sm w-full text-left">
        <thead className="bg-muted text-muted-foreground">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  className="paragraph-xs px-4 py-2 font-semibold tracking-wider uppercase"
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const group = getGroup?.(row.original)
            const previous =
              index > 0 ? getGroup?.(rows[index - 1].original) : undefined
            const startsGroup =
              group !== undefined && group.key !== previous?.key

            return (
              <Fragment key={row.id}>
                {startsGroup && (
                  <tr className="border-t border-border bg-muted/50">
                    <th
                      scope="colgroup"
                      colSpan={columns.length}
                      className="paragraph-xs px-4 py-2 text-left font-semibold tracking-wider text-muted-foreground uppercase"
                    >
                      {group.label}
                    </th>
                  </tr>
                )}
                <tr className="border-t border-border transition-colors duration-75 hover:bg-primary/5">
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2">
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
