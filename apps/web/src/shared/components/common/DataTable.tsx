import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, RowData } from '@tanstack/react-table'

// Table v9: features, columns and data must be referentially stable.
const features = tableFeatures({})

export type DataTableColumns<TData extends RowData> = Array<
  ColumnDef<typeof features, TData, any>
>

export const createDataTableColumns = <TData extends RowData>() =>
  createColumnHelper<typeof features, TData>()

interface DataTableProps<TData extends RowData> {
  columns: DataTableColumns<TData>
  data: Array<TData>
  getRowId?: (row: TData) => string
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
}: DataTableProps<TData>) {
  const table = useTable({ features, columns, data, getRowId })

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
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="border-t border-border transition-colors duration-75 hover:bg-primary/5"
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
