import { createFileRoute } from '@tanstack/react-router'
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table'
import { makeData } from '@/features/demo/demo-table-data'
import type { Person } from '@/features/demo/demo-table-data'

export const Route = createFileRoute('/demo/table')({
  component: TableDemo,
})

// Table v9: features, columns and data must be referentially stable.
const features = tableFeatures({})
const helper = createColumnHelper<typeof features, Person>()
const columns = helper.columns([
  helper.accessor('firstName', { header: 'First name' }),
  helper.accessor('lastName', { header: 'Last name' }),
  helper.accessor('age', { header: 'Age' }),
  helper.accessor('visits', { header: 'Visits' }),
  helper.accessor('status', { header: 'Status' }),
  helper.accessor('progress', { header: 'Profile progress' }),
])
const data = makeData(20)

function TableDemo() {
  const table = useTable({ features, columns, data })

  return (
    <div className="p-6 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} className="p-2 border-b">
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="p-2 border-b">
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
