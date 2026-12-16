import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Header } from './components/Header'
import { CatalogPage } from './pages/CatalogPage'
import { FavoritesPage } from './pages/FavoritesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RecipePage } from './pages/RecipePage'

/** BrowserRouter keeps the scroll position between pages; start each new page at the top. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/recipe/:id" element={<RecipePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="border-t border-ink/5 py-8 dark:border-line text-center text-sm text-ink-soft">
        Recipe data from{' '}
        <a
          href="https://www.themealdb.com/"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-ink underline decoration-paprika-500/40 underline-offset-4 hover:decoration-paprika-500"
        >
          TheMealDB
        </a>
      </footer>
    </div>
  )
}
