import { createFileRoute } from '@tanstack/react-router'
import { PublicFormPage } from '@/features/public-form'

// A public page: no dashboard guard, no dashboard chrome, no session needed.
// No loader: the form is fetched in the browser on purpose. The API rate-limits the public routes per IP, and the
// web server is one IP for every participant, so an SSR prefetch would spend the budget from a single address.
export const Route = createFileRoute('/f/$slug')({
  head: () => ({
    meta: [{ title: 'Registration · Micro Club' }],
  }),
  component: PublicFormRoute,
})

function PublicFormRoute() {
  const { slug } = Route.useParams()
  return <PublicFormPage slug={slug} />
}
