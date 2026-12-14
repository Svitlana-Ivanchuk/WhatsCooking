import { Link } from 'react-router'
import { NotFoundMessage } from '../components/StatusStates'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <div className="px-4 py-12">
      <NotFoundMessage
        title="Page not found"
        action={
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-paprika-500 px-5 py-2.5 text-sm font-semibold text-on-accent shadow-sm transition hover:bg-paprika-600"
          >
            Back to recipes
          </Link>
        }
      >
        The page you&apos;re looking for isn&apos;t on the menu.
      </NotFoundMessage>
    </div>
  )
}
