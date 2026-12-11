import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'

/* ---------- Data contoh (ganti dengan ulasan asli pengguna sebelum rilis) ---------- */

type Category = 'kaos' | 'hoodie' | 'kemeja' | 'celana'
type Filter = 'semua' | Category

type Testimonial = {
  id: number
  name: string
  role: string
  city: string
  initials: string
  category: Category
  size: string
  height: number
  weight: number
  rating: number
  quote: string
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
    name: 'Rani Aulia',
    role: 'Mahasiswi',
    city: 'Bandung',
    initials: 'RA',
    category: 'hoodie',
    size: 'M',
    height: 160,
    weight: 52,
    rating: 5,
    quote:
      'Biasanya beli hoodie online selalu kebesaran. Di SizeKu saya lihat dulu jatuhnya di manekin, ternyata ukuran M yang paling pas. Tidak ada lagi retur.',
  },
  {
    id: 2,
    name: 'Dimas Pratama',
    role: 'Desainer grafis',
    city: 'Jakarta',
    initials: 'DP',
    category: 'kemeja',
    size: 'L',
    height: 175,
    weight: 72,
    rating: 5,
    quote:
      'Bahu kemeja akhirnya pas. Membandingkan L dan XL langsung di manekin jauh lebih jelas daripada membaca tabel ukuran.',
  },
  {
    id: 3,
    name: 'Salsabila Nur',
    role: 'Pemilik toko online',
    city: 'Yogyakarta',
    initials: 'SN',
    category: 'kaos',
    size: 'S',
    height: 158,
    weight: 48,
    rating: 5,
    quote:
      'Saya pakai untuk membantu pembeli memilih ukuran kaos. Pertanyaan "ini muat tidak, Kak?" jadi jauh berkurang.',
  },
  {
    id: 4,
    name: 'Fajar Ramadhan',
    role: 'Karyawan swasta',
    city: 'Cirebon',
    initials: 'FR',
    category: 'celana',
    size: 'XL',
    height: 172,
    weight: 84,
    rating: 4,
    quote:
      'Simpel dan cepat. Celana ukuran XL terlihat pas di pinggang. Semoga nanti ada pilihan model celana lain.',
  },
  {
    id: 5,
    name: 'Putri Maharani',
    role: 'Content creator',
    city: 'Surabaya',
    initials: 'PM',
    category: 'kaos',
    size: 'M',
    height: 165,
    weight: 56,
    rating: 5,
    quote:
      'Tampilannya enak dilihat dan mudah dipakai di HP. Saya ganti tinggi dan berat, manekinnya langsung ikut berubah.',
  },
  {
    id: 6,
    name: 'Andika Saputra',
    role: 'Mahasiswa',
    city: 'Tasikmalaya',
    initials: 'AS',
    category: 'hoodie',
    size: 'L',
    height: 178,
    weight: 78,
    rating: 5,
    quote: 'Cocok untuk yang suka hoodie oversize. Saya jadi tahu kapan cukup naik satu ukuran, dan kapan tidak perlu.',
  },
  {
    id: 7,
    name: 'Maya Kusuma',
    role: 'Guru',
    city: 'Semarang',
    initials: 'MK',
    category: 'kemeja',
    size: 'M',
    height: 162,
    weight: 58,
    rating: 5,
    quote: 'Membeli kemeja kerja tanpa mencoba selalu bikin ragu. Sekarang saya cek dulu di sini sebelum checkout.',
  },
  {
    id: 8,
    name: 'Reza Hidayat',
    role: 'Fotografer',
    city: 'Bogor',
    initials: 'RH',
    category: 'celana',
    size: 'L',
    height: 170,
    weight: 70,
    rating: 5,
    quote: 'Hasilnya masuk akal dan tidak berlebihan. Rekomendasi ukurannya sama dengan yang akhirnya saya beli.',
  },
]

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'kaos', label: 'Kaos' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'kemeja', label: 'Kemeja' },
  { id: 'celana', label: 'Celana' },
]

const CATEGORY_LABEL: Record<Category, string> = {
  kaos: 'Kaos',
  hoodie: 'Hoodie',
  kemeja: 'Kemeja',
  celana: 'Celana',
}

const SIZES = ['S', 'M', 'L', 'XL', 'XXL']

/* Ringkasan rating dihitung dari data, jadi selalu konsisten dengan ulasan yang tampil */
const TOTAL = TESTIMONIALS.length
const AVERAGE = TESTIMONIALS.reduce((sum, t) => sum + t.rating, 0) / TOTAL
const AVERAGE_LABEL = AVERAGE.toFixed(1).replace('.', ',')
const DISTRIBUTION = [5, 4, 3, 2, 1].map((star) => ({
  star,
  count: TESTIMONIALS.filter((t) => t.rating === star).length,
}))

/* ---------- Class bersama (sama dengan palet LandingPage) ---------- */

const serif = "font-['Cormorant_Garamond',Georgia,serif]"
const accentText = 'text-[#1E4E5F] dark:text-amber-200'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:focus-visible:outline-amber-200'

const glass =
  'rounded-2xl border border-neutral-200 bg-white/70 shadow-lg shadow-neutral-300/30 backdrop-blur-md transition-all duration-300 dark:border-white/10 dark:bg-white/[0.05] dark:shadow-xl dark:shadow-black/30'

/* ---------- Komponen kecil ---------- */

function Stars({ value, className = 'h-4 w-4' }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`Rating ${value} dari 5`} className="inline-flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`${className} ${
            i < value
              ? 'fill-[#1E4E5F] text-[#1E4E5F] dark:fill-amber-200 dark:text-amber-200'
              : 'fill-transparent text-neutral-300 dark:text-stone-600'
          }`}
        />
      ))}
    </span>
  )
}

function Avatar({ initials, className = 'h-11 w-11 text-base' }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#1E4E5F] font-semibold text-white ring-4 ring-[#1E4E5F]/10 dark:bg-amber-200 dark:text-neutral-900 dark:ring-amber-200/10 ${serif} ${className}`}
    >
      {initials}
    </span>
  )
}

/** Kartu kecil: klik untuk menjadikannya ulasan utama */
function MiniCard({
  item,
  variant,
  onSelect,
}: {
  item: Testimonial
  variant: 'person' | 'tag'
  onSelect: () => void
}) {
  const tilt = variant === 'person' ? 'lg:-rotate-1' : 'lg:rotate-1'

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Lihat ulasan dari ${item.name}`}
      className={`${glass} group flex h-full w-full flex-col p-5 text-left hover:border-[#1E4E5F]/30 motion-safe:hover:-translate-y-1 lg:hover:rotate-0 dark:hover:border-amber-200/30 ${tilt} ${focusRing}`}
    >
      {variant === 'person' ? (
        <>
          <div className="flex items-center gap-3">
            <Avatar initials={item.initials} className="h-10 w-10 text-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-neutral-900 dark:text-stone-50">{item.name}</p>
              <p className="truncate text-xs text-neutral-500 dark:text-stone-400">{item.role}</p>
            </div>
          </div>
          <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-neutral-600 dark:text-stone-400">{item.quote}</p>
          <div className="mt-auto pt-4">
            <Stars value={item.rating} className="h-3.5 w-3.5" />
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:border-white/10 dark:text-stone-300">
              {CATEGORY_LABEL[item.category]}
            </span>
            <span className="rounded-full bg-[#1E4E5F] px-2.5 py-1 text-xs font-semibold text-white dark:bg-amber-200 dark:text-neutral-900">
              Ukuran {item.size}
            </span>
          </div>
          <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-neutral-600 dark:text-stone-400">{item.quote}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <p className="truncate text-xs font-medium text-neutral-500 dark:text-stone-400">{item.name}</p>
            <Stars value={item.rating} className="h-3.5 w-3.5" />
          </div>
        </>
      )}
    </button>
  )
}

/* ---------- Section utama ---------- */

export default function Testimonials() {
  const [filter, setFilter] = useState<Filter>('semua')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const list = useMemo(
    () => (filter === 'semua' ? TESTIMONIALS : TESTIMONIALS.filter((t) => t.category === filter)),
    [filter],
  )

  const current = list[index] ?? list[0]

  // Dua ulasan berikutnya tampil sebagai kartu kecil
  const others = useMemo(
    () => Array.from({ length: Math.min(2, list.length - 1) }, (_, k) => list[(index + 1 + k) % list.length]),
    [list, index],
  )

  const go = (step: number) => setIndex((i) => (i + step + list.length) % list.length)

  const changeFilter = (next: Filter) => {
    setFilter(next)
    setIndex(0)
  }

  // Ganti otomatis setiap 7 detik; berhenti saat disorot/difokus dan bila "reduce motion" aktif
  useEffect(() => {
    if (paused || list.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % list.length), 7000)
    return () => window.clearInterval(timer)
  }, [paused, list.length])

  return (
    <section id="testimoni" className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-8 px-6 py-16 sm:py-20">
      {/* Cahaya latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-[28rem] -translate-y-1/2 bg-[radial-gradient(45%_50%_at_20%_50%,rgba(30,78,95,0.10),transparent),radial-gradient(40%_45%_at_85%_40%,rgba(30,78,95,0.07),transparent)] dark:bg-[radial-gradient(45%_50%_at_20%_50%,rgba(253,230,138,0.10),transparent),radial-gradient(40%_45%_at_85%_40%,rgba(253,230,138,0.06),transparent)]"
      />

      {/* Judul + filter kategori */}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl text-center lg:text-left">
          <h2 className={`text-4xl font-medium leading-[1.05] tracking-tight text-neutral-900 sm:text-5xl dark:text-stone-50 ${serif}`}>
            Ukuran yang tadinya tebakan, kini sudah pasti.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-stone-400">
            Cerita dari orang-orang yang mencoba pakaian di manekin sebelum membeli.
          </p>
        </div>

        <div role="group" aria-label="Filter ulasan berdasarkan jenis pakaian" className="flex flex-wrap justify-center gap-2 lg:justify-end">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => changeFilter(f.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-200 active:scale-95 ${
                filter === f.id
                  ? 'border-transparent bg-[#1E4E5F] text-white dark:bg-amber-200 dark:text-neutral-900'
                  : 'border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:bg-white dark:border-white/15 dark:text-stone-300 dark:hover:border-white/40 dark:hover:bg-white/5'
              } ${focusRing}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Kolase kartu */}
      <div className="mt-12 grid gap-4 lg:grid-cols-12">
        {/* Kiri: ringkasan rating + data tubuh dari ulasan yang tampil */}
        <div className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-4">
          <div className={`${glass} p-6`}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-neutral-500 dark:text-stone-400">Kepuasan pengguna</p>
                <p className={`mt-1 text-6xl font-medium leading-none text-neutral-900 dark:text-stone-50 ${serif}`}>
                  {AVERAGE_LABEL}
                  <span className="ml-1 text-2xl text-neutral-400 dark:text-stone-500">/5</span>
                </p>
              </div>
              <div className="pb-1 text-right">
                <Stars value={Math.round(AVERAGE)} />
                <p className="mt-1.5 text-xs text-neutral-500 dark:text-stone-400">dari {TOTAL} ulasan</p>
              </div>
            </div>

            <ul className="mt-6 space-y-2" aria-label="Sebaran rating">
              {DISTRIBUTION.map(({ star, count }) => (
                <li key={star} className="flex items-center gap-3 text-xs text-neutral-500 dark:text-stone-400">
                  <span className="w-3 text-right font-medium">{star}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                    <span
                      className="block h-full rounded-full bg-[#1E4E5F] dark:bg-amber-200"
                      style={{ width: `${(count / TOTAL) * 100}%` }}
                    />
                  </span>
                  <span className="w-4 text-right tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          {current && (
            <div className={`${glass} p-6`}>
              <p className="text-sm font-medium text-neutral-500 dark:text-stone-400">
                Ukuran yang dipilih {current.name.split(' ')[0]}
              </p>
              <div className="mt-4 flex gap-1.5" aria-label={`Ukuran ${current.size}`}>
                {SIZES.map((s) => (
                  <span
                    key={s}
                    className={`flex h-10 flex-1 items-center justify-center rounded-lg text-xs font-semibold transition-colors duration-300 ${
                      s === current.size
                        ? 'bg-[#1E4E5F] text-white shadow-lg shadow-[#1E4E5F]/30 dark:bg-amber-200 dark:text-neutral-900 dark:shadow-amber-200/10'
                        : 'border border-neutral-300 text-neutral-400 dark:border-white/10 dark:text-stone-500'
                    }`}
                  >
                    {s}
                  </span>
                ))}
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-neutral-200 pt-4 text-sm dark:border-white/10">
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-stone-400">Pakaian</dt>
                  <dd className="mt-0.5 font-semibold text-neutral-900 dark:text-stone-50">{CATEGORY_LABEL[current.category]}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-stone-400">Tinggi</dt>
                  <dd className="mt-0.5 font-semibold text-neutral-900 dark:text-stone-50">{current.height} cm</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-stone-400">Berat</dt>
                  <dd className="mt-0.5 font-semibold text-neutral-900 dark:text-stone-50">{current.weight} kg</dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        {/* Kanan: ulasan utama + dua kartu kecil */}
        <div
          className="order-1 flex flex-col gap-4 lg:order-2 lg:col-span-8"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {current && (
            <article
              key={current.id}
              aria-live={paused ? 'polite' : 'off'}
              className={`${glass} relative flex flex-col p-6 duration-500 sm:p-8 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0`}
            >
              <Quote aria-hidden="true" className={`absolute right-6 top-6 h-10 w-10 opacity-15 sm:right-8 sm:top-8 sm:h-14 sm:w-14 ${accentText}`} />

              <div className="flex items-center gap-4">
                <Avatar initials={current.initials} className="h-14 w-14 text-xl" />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-neutral-900 dark:text-stone-50">{current.name}</p>
                  <p className="truncate text-sm text-neutral-500 dark:text-stone-400">
                    {current.role}, {current.city}
                  </p>
                </div>
                <span className="ml-auto mr-12 hidden items-center gap-1.5 rounded-full bg-[#1E4E5F] px-3 py-1 text-xs font-semibold text-white sm:inline-flex dark:bg-amber-200 dark:text-neutral-900">
                  <Star aria-hidden="true" className="h-3 w-3 fill-current" />
                  {current.rating.toFixed(1).replace('.', ',')}
                </span>
              </div>

              <blockquote className={`mt-8 text-2xl font-medium leading-snug text-neutral-900 sm:text-[1.75rem] sm:leading-snug dark:text-stone-50 ${serif}`}>
                {current.quote}
              </blockquote>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 pt-5 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-600 dark:border-white/10 dark:text-stone-300">
                    {CATEGORY_LABEL[current.category]}
                  </span>
                  <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-600 dark:border-white/10 dark:text-stone-300">
                    Ukuran {current.size}
                  </span>
                </div>

                {/* Kontrol carousel */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    disabled={list.length < 2}
                    aria-label="Ulasan sebelumnya"
                    className={`flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition-all hover:border-neutral-900 hover:bg-white active:scale-95 disabled:pointer-events-none disabled:opacity-40 dark:border-white/15 dark:text-stone-200 dark:hover:border-white/40 dark:hover:bg-white/5 ${focusRing}`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1.5" role="group" aria-label="Pilih ulasan">
                    {list.map((t, i) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Ulasan ${i + 1} dari ${list.length}`}
                        aria-current={i === index ? 'true' : undefined}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          i === index
                            ? 'w-6 bg-[#1E4E5F] dark:bg-amber-200'
                            : 'w-2 bg-neutral-300 hover:bg-neutral-400 dark:bg-white/20 dark:hover:bg-white/40'
                        } ${focusRing}`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => go(1)}
                    disabled={list.length < 2}
                    aria-label="Ulasan berikutnya"
                    className={`flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition-all hover:border-neutral-900 hover:bg-white active:scale-95 disabled:pointer-events-none disabled:opacity-40 dark:border-white/15 dark:text-stone-200 dark:hover:border-white/40 dark:hover:bg-white/5 ${focusRing}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          )}

          {others.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {others.map((item, k) => (
                <MiniCard
                  key={item.id}
                  item={item}
                  variant={k === 0 ? 'person' : 'tag'}
                  onSelect={() => setIndex(list.indexOf(item))}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}