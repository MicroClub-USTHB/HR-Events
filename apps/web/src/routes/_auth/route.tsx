import { Outlet, createFileRoute } from '@tanstack/react-router'
import { ScanlineBackdrop } from '@/shared/components/common/ScanlineBackdrop'

export const Route = createFileRoute('/_auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background p-4">
      <ScanlineBackdrop />
      <div className="w-full max-w-3xl">
        <Outlet />
      </div>
    </main>
  )
}
