import { Link } from 'react-router-dom'
import { Home, ArrowLeft } from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import { useTheme } from '../ts/useTheme'

const serif = "font-['Cormorant_Garamond',Georgia,serif]"

export default function NotFoundPage() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 p-6 font-['Manrope',system-ui,sans-serif] text-neutral-800 transition-colors duration-300 dark:bg-neutral-950 dark:text-stone-200">
      {/* Background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_30%,rgba(30,78,95,0.12),transparent)] dark:bg-[radial-gradient(50%_40%_at_50%_30%,rgba(253,230,138,0.08),transparent)]"
      />

      {/* Theme toggle di pojok kanan atas */}
      <div className="absolute top-6 right-6 z-10">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </div>

      <div className="relative z-10 mx-auto max-w-md text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-[#1E4E5F] uppercase dark:text-amber-200">
          Error 404
        </p>

        <h1 className={`mt-3 text-5xl font-semibold tracking-tight text-neutral-900 dark:text-stone-50 sm:text-6xl ${serif}`}>
          Halaman Tidak Ditemukan
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-stone-400">
          Alamat URL yang Anda tuju mungkin salah ketik, sudah dipindahkan, atau tidak tersedia.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1E4E5F] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1E4E5F]/20 transition hover:bg-[#173B49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:bg-amber-200 dark:text-neutral-900 dark:shadow-amber-200/10 dark:hover:bg-amber-100"
          >
            <Home className="h-4 w-4" />
            Kembali ke Beranda
          </Link>

          <Link
            to="/fitting"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-300 bg-white/80 px-6 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-stone-200 dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            Ke Ruang Coba Pakaian
          </Link>
        </div>
      </div>
    </div>
  )
}
