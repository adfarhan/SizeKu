import { Routes, Route, Link, Navigate } from 'react-router-dom'
import LandingPage from './page/LandingPage'
import FittingPage from './page/FittingPage'
import NotFoundPage from './page/NotFoundPage'
import ErrorBoundary from './components/ErrorBoundary'

function FittingLayout() {
  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-neutral-950">
      <Link
        to="/"
        aria-label="Kembali ke Beranda"
        title="Kembali ke Beranda"
        className="fixed bottom-6 left-6 z-50 cursor-pointer rounded-full border border-neutral-200/80 bg-white/90 p-3 text-[#1E4E5F] shadow-lg backdrop-blur transition hover:bg-neutral-100 hover:text-[#173B49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:border-white/10 dark:bg-neutral-900/80 dark:text-amber-200 dark:hover:bg-neutral-800 dark:hover:text-amber-100 dark:focus-visible:outline-amber-200"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
      </Link>
      <ErrorBoundary>
        <FittingPage />
      </ErrorBoundary>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/fitting" element={<FittingLayout />} />
      {/* Alias rute /mannequin dialihkan ke /fitting */}
      <Route path="/mannequin" element={<Navigate to="/fitting" replace />} />
      {/* Halaman 404 jika pengguna membuka rute yang salah */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
