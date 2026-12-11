import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Home, ChevronDown, ChevronUp } from 'lucide-react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onReset?: () => void
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  showDetails: boolean
}

const serif = "font-['Cormorant_Garamond',Georgia,serif]"

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })
    // Disini Anda dapat menghubungkan ke layanan error reporting seperti Sentry:
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    })
    if (this.props.onReset) {
      this.props.onReset()
    }
  }

  handleReload = () => {
    window.location.reload()
  }

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }))
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 transition-colors dark:bg-neutral-950 sm:p-6">
          <div className="w-full max-w-lg rounded-3xl border border-neutral-200/80 bg-white/90 p-6 text-center shadow-[0_24px_48px_-20px_rgba(30,78,95,0.25)] backdrop-blur dark:border-white/10 dark:bg-neutral-900/90 dark:shadow-black/50 sm:p-8">
            {/* Icon status */}
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
              <AlertTriangle className="h-8 w-8" />
            </div>

            {/* Judul & Deskripsi */}
            <h1 className={`text-2xl font-bold tracking-tight text-neutral-900 dark:text-stone-100 sm:text-3xl ${serif}`}>
              Terjadi Kendala Teknis
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-stone-400">
              Aplikasi mengalami kesalahan yang tidak terduga saat memproses tampilan atau perhitungan.
            </p>

            {/* Tombol Aksi */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1E4E5F] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1E4E5F]/20 transition hover:bg-[#173B49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:bg-amber-200 dark:text-neutral-900 dark:shadow-amber-200/10 dark:hover:bg-amber-100"
              >
                <Home className="h-4 w-4" />
                Coba Lagi
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400 dark:border-white/10 dark:bg-white/5 dark:text-stone-200 dark:hover:bg-white/10"
              >
                <RefreshCw className="h-4 w-4" />
                Muat Ulang Halaman
              </button>
            </div>

            {/* Detail Error Teknis (Bisa di-toggle untuk developer/debugging) */}
            {this.state.error && (
              <div className="mt-6 border-t border-neutral-100 pt-4 text-left dark:border-white/5">
                <button
                  type="button"
                  onClick={this.toggleDetails}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-700 dark:text-stone-400 dark:hover:text-stone-200"
                >
                  {this.state.showDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  <span>{this.state.showDetails ? 'Sembunyikan Detail Teknis' : 'Lihat Detail Teknis'}</span>
                </button>

                {this.state.showDetails && (
                  <div className="mt-2 max-h-48 overflow-auto rounded-xl bg-neutral-900 p-3 font-mono text-xs text-red-300">
                    <p className="font-semibold text-red-200">{this.state.error.toString()}</p>
                    {this.state.errorInfo?.componentStack && (
                      <pre className="mt-2 text-[11px] text-neutral-400 whitespace-pre-wrap">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
