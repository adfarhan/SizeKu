import { useEffect, useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, Moon, RefreshCcw, Ruler, Sun, Users } from 'lucide-react'
import Testimonials from './Testimonials'

import { useTheme } from '../ts/useTheme'

const serif = "font-['Cormorant_Garamond',Georgia,serif]"

const ICONS = {
  cap: ['M5 15a7 7 0 0 1 14 0H5z', 'M19 15h3a1 1 0 0 1 1 1v1h-8'],
  hoodie: ['M8 3h8l3 5-2 3-3-1v11H10V10L7 11 5 8l3-5z', 'M10 3v4a2 2 0 0 0 4 0V3'],
  tee: ['M6 3l4 2h4l4-2 3 5-3 2v11H6V10L3 8l3-5z', 'M10 3a2 2 0 0 0 4 0'],
  kemeja: ['M4 4l4 2h8l4-2 2 5-3 2v11H5V11L2 9l2-5z', 'M12 6v15', 'M12 6l-3 3', 'M12 6l3 3'],
  trousers: ['M6 3h12v3l-1 15h-3.5L12 11l-1.5 10H7L6 6V3z', 'M6 7h12'],
}

type IconName = keyof typeof ICONS

const SIZES = ['S', 'M', 'L', 'XL', 'XXL']

/* ---------- Tema ---------- */



/* ---------- Class bersama (terang | gelap) ---------- */

const accentText = 'text-[#1E4E5F] dark:text-amber-200'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:focus-visible:outline-amber-200'

const btnPrimary =
  'bg-[#1E4E5F] text-white hover:bg-[#2a6378] dark:bg-amber-200 dark:text-neutral-900 dark:hover:bg-amber-100'

function Icon({ name, className = 'h-7 w-7' }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name].map((d) => <path key={d} d={d} />)}
    </svg>
  )
}

/** Kartu pakaian di sisi kiri dan kanan, dimiringkan seperti melengkung ke arah pengguna */
function GarmentCard({ name, label, tilt, delay, className = '' }: { name: IconName; label: string; tilt: string; delay: number; className?: string }) {
  return (
    <div className={`${tilt} ${className}`} aria-hidden="true">
      <div
        style={{ animationDelay: `${delay}s` }}
        className="flex w-full flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white/80 p-3 text-center text-neutral-800 shadow-lg shadow-neutral-300/40 backdrop-blur-md transition-colors duration-300 motion-safe:animate-[float_8s_ease-in-out_infinite] sm:p-4 dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200 dark:shadow-xl dark:shadow-black/30"
      >
        <Icon name={name} className={`h-6 w-6 ${accentText}`} />
        <p className="mt-4 pl-[0.16em] text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500 sm:mt-5 dark:text-stone-400">{label}</p>
      </div>
    </div>
  )
}

/** Kartu tengah: contoh hasil rekomendasi ukuran */
function FitCard() {
  return (
    <div
      className="relative z-10 w-full max-w-[18rem] rounded-3xl bg-white p-5 text-left shadow-2xl shadow-neutral-300/60 ring-1 ring-neutral-200 transition-colors duration-300 sm:w-72 sm:p-6 dark:bg-stone-100 dark:shadow-black/50 dark:ring-white/20"
      aria-hidden="true"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Rekomendasi</p>
          <p className={`mt-1 text-2xl font-semibold leading-tight text-neutral-900 ${serif}`}>Hoodie oversize</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1E4E5F] text-white dark:bg-neutral-900 dark:text-amber-200">
          <Icon name="hoodie" className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-4 text-xs text-neutral-500">Contoh: tinggi 170 cm, berat 65 kg</p>

      <div className="mt-4 flex gap-1.5">
        {SIZES.map((s) => (
          <span
            key={s}
            className={`flex h-10 flex-1 items-center justify-center rounded-lg text-xs font-semibold ${
              s === 'M'
                ? 'bg-[#1E4E5F] text-white shadow-lg shadow-[#1E4E5F]/30 dark:bg-neutral-900 dark:text-amber-200 dark:shadow-neutral-900/30'
                : 'border border-neutral-300 text-neutral-400'
            }`}
          >
            {s}
          </span>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-2.5 border-t border-neutral-200 pt-4 text-xs text-neutral-600">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1E4E5F] text-white">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
        Ukuran M terlihat pas di manekin
      </div>
    </div>
  )
}

const FACTS = [
  { title: 'Ukuran S sampai XXL', desc: 'Bandingkan lima ukuran pada pakaian yang sama.' },
  { title: 'Berubah langsung', desc: 'Manekin menyesuaikan setiap kali tinggi atau berat diubah.' },
  { title: 'Dua model tubuh', desc: 'Pilih manekin perempuan atau laki-laki.' },
]

const FACT_ICONS = [Ruler, RefreshCcw, Users]

const NAV_LINKS = [
  { id: 'pratinjau', label: 'Pratinjau' },
  { id: 'testimoni', label: 'Testimoni' },
  { id: 'keunggulan', label: 'Keunggulan' },
]

export default function LandingPage({ onStart }: { onStart?: () => void }) {
  const navigate = useNavigate()
  const [active, setActive] = useState('')
  const { theme, toggleTheme } = useTheme()

  const handleStart = () => {
    if (onStart) {
      onStart()
    } else {
      navigate('/fitting')
    }
  }

  // Menandai link navbar sesuai bagian yang sedang terlihat
  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-40% 0px -50% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  // Scroll halus ke bagian yang dituju (menghormati pengaturan "reduce motion")
  const scrollToSection = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    setActive(id)
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-stone-50 font-['Manrope',system-ui,sans-serif] text-neutral-800 antialiased transition-colors duration-300 selection:bg-neutral-900 selection:text-white dark:bg-neutral-950 dark:text-stone-300 dark:selection:bg-amber-200 dark:selection:text-neutral-900">
      {/* Cahaya latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_75%_20%,rgba(30,78,95,0.10),transparent),radial-gradient(40%_30%_at_10%_90%,rgba(30,78,95,0.06),transparent)] dark:bg-[radial-gradient(50%_40%_at_75%_20%,rgba(253,230,138,0.10),transparent),radial-gradient(40%_30%_at_10%_90%,rgba(30,78,95,0.25),transparent)]"
      />

      {/* Header */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <a
          href="#"
          aria-label="SizeKu, kembali ke atas"
          className={`rounded text-2xl font-semibold tracking-tight text-neutral-900 dark:text-stone-50 ${serif} ${focusRing}`}
        >
          SizeKu<span className={accentText}>.</span>
        </a>

        <nav className="flex items-center gap-1 rounded-full border border-neutral-200 bg-white/70 p-1 pl-2 backdrop-blur transition-colors duration-300 sm:pl-3 dark:border-white/10 dark:bg-white/[0.04]">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => scrollToSection(e, link.id)}
              aria-current={active === link.id ? 'true' : undefined}
              className={`hidden rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-300 active:scale-95 sm:inline ${
                active === link.id
                  ? 'bg-neutral-900/5 text-neutral-900 dark:bg-white/10 dark:text-stone-50'
                  : 'text-neutral-500 hover:bg-neutral-900/5 hover:text-neutral-900 dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-stone-50'
              } ${focusRing}`}
            >
              {link.label}
            </a>
          ))}

          {/* Toggle tema: matahari tampil di mode gelap, bulan tampil di mode terang */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
            className={`relative h-9 w-9 shrink-0 rounded-full text-neutral-600 transition-colors hover:bg-neutral-900/5 hover:text-neutral-900 active:scale-95 dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-stone-50 ${focusRing}`}
          >
            <Sun className="absolute left-1/2 top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rotate-90 scale-0 opacity-0 transition-all duration-300 dark:rotate-0 dark:scale-100 dark:opacity-100" />
            <Moon className="absolute left-1/2 top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rotate-0 scale-100 opacity-100 transition-all duration-300 dark:-rotate-90 dark:scale-0 dark:opacity-0" />
          </button>

          <button
            onClick={handleStart}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200 active:scale-95 ${btnPrimary} ${focusRing}`}
          >
            Coba sekarang
          </button>
        </nav>
      </header>

      {/* Hero: teks di kiri, panggung pratinjau di kanan */}
      <section
        id="pratinjau"
        className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 scroll-mt-4 items-center gap-14 px-6 pb-16 pt-8 lg:grid-cols-2 lg:gap-8 lg:pt-14"
      >
        <div className="text-center lg:text-left">
          <p className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] ${accentText}`}>
            <span className="h-px w-8 bg-[#1E4E5F]/50 dark:bg-amber-200/60" />
            Fashion technology
          </p>

          <h1 className={`mt-6 text-[3rem] leading-[1] font-medium tracking-tight text-neutral-900 sm:text-6xl lg:text-[4.6rem] dark:text-stone-50 ${serif}`}>
            Pakaian yang pas,
            <br />
            <span className={`italic ${accentText}`}>dimulai dari dirimu.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-md text-base leading-relaxed text-neutral-600 sm:text-lg lg:mx-0 dark:text-stone-400">
            Atur tinggi dan berat badan, lalu lihat langsung bagaimana ukuran pakaian jatuh di manekin yang mengikuti bentuk tubuhmu.
          </p>

          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <button
              onClick={handleStart}
              className={`group inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold shadow-lg shadow-neutral-900/15 transition-colors sm:w-auto dark:shadow-amber-200/10 ${btnPrimary} ${focusRing}`}
            >
              Mulai coba ukuran
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
            <a
              href="#keunggulan"
              onClick={(e) => scrollToSection(e, 'keunggulan')}
              className={`inline-flex w-full items-center justify-center rounded-full border border-neutral-300 px-8 py-3.5 text-sm font-semibold text-neutral-800 transition-colors hover:border-neutral-900 hover:bg-white sm:w-auto dark:border-white/15 dark:text-stone-200 dark:hover:border-white/40 dark:hover:bg-white/5 ${focusRing}`}
            >
              Pelajari lebih lanjut
            </a>

          </div>
        </div>

        {/* Panggung pratinjau */}
        <div className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-8 [perspective:1100px] md:min-h-[32rem] md:justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-300/70 md:block dark:border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[17rem] w-[17rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-300/70 md:block dark:border-white/10"
          />

          <FitCard />

          {/* Tablet dan desktop: kartu melayang mengelilingi kartu hasil */}
          <GarmentCard name="tee" label="Kaos" delay={0} tilt="[transform:rotateY(-28deg)]" className="absolute left-0 top-4 hidden w-28 md:block" />
          <GarmentCard name="hoodie" label="Hoodie" delay={1.2} tilt="[transform:rotateY(-28deg)]" className="absolute bottom-4 left-0 hidden w-28 md:block" />
          <GarmentCard name="kemeja" label="Kemeja" delay={2.4} tilt="[transform:rotateY(28deg)]" className="absolute right-0 top-4 hidden w-28 md:block" />
          <GarmentCard name="trousers" label="Celana" delay={3.6} tilt="[transform:rotateY(28deg)]" className="absolute bottom-4 right-0 hidden w-28 md:block" />

          {/* Mobile: kartu pakaian disusun menjadi satu baris */}
          <div className="grid w-full max-w-sm grid-cols-4 gap-2 md:hidden">
            <GarmentCard name="tee" label="Kaos" delay={0} tilt="" />
            <GarmentCard name="hoodie" label="Hoodie" delay={1.2} tilt="" />
            <GarmentCard name="kemeja" label="Kemeja" delay={2.4} tilt="" />
            <GarmentCard name="trousers" label="Celana" delay={3.6} tilt="" />
          </div>
        </div>
      </section>

      <Testimonials />

      {/* Keterangan singkat */}
      <footer id="keunggulan" className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-8 px-6 pb-12 sm:pb-16">
        {/* Teks pengantar */}
        {/* <div className="mx-auto mb-10 max-w-xl text-center lg:mx-0 lg:text-left">
          <h2 className={`text-4xl font-medium leading-[1.05] tracking-tight text-neutral-900 sm:text-5xl dark:text-stone-50 ${serif}`}>
            Dirancang agar memilih ukuran terasa mudah.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-stone-400">
            Tidak perlu lagi menghitung dari tabel ukuran. Atur tubuhmu, lalu lihat sendiri bagaimana pakaian jatuh di manekin.
          </p>
        </div> */}

        <div className="grid gap-4 sm:grid-cols-3">
          {FACTS.map((f, i) => {
            const FactIcon = FACT_ICONS[i]
            return (
              <div
                key={f.title}
                className="group rounded-2xl border border-neutral-200 bg-white/60 p-6 transition-colors hover:border-[#1E4E5F]/30 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-amber-200/30 dark:hover:bg-white/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 dark:border-white/10 ${accentText}`}>
                    <FactIcon className="h-4 w-4" />
                  </span>
                  <span className={`text-xl italic text-neutral-300 dark:text-stone-600 ${serif}`}>{String(i + 1).padStart(2, '0')}</span>
                </div>
                <p className="mt-8 text-base font-semibold text-neutral-900 dark:text-stone-50">{f.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-500 dark:text-stone-400">{f.desc}</p>
              </div>
            )
          })}
        </div>

        <p className="mt-12 flex flex-col gap-1 border-t border-neutral-200 pt-6 text-xs text-neutral-400 sm:flex-row sm:justify-between dark:border-white/10 dark:text-stone-500">
          <span>© {new Date().getFullYear()} SizeKu.</span>
          <span>Temukan ukuran yang pas, tanpa menebak.</span>
        </p>
      </footer>
    </main>
  )
}