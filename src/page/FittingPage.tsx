import { useState } from 'react'
import ThemeToggle from '../components/ThemeToggle'
import { useTheme } from '../ts/useTheme'
import Mannequin from '../components/Mannequin'
import { BOTTOMS, TOPS, type Body, type Bottom, type Gender, type Kind, type Top } from '../ts/data'
import { NO_ADJ, SIZES, VERDICT, autoMeasure, evalBottom, evalTop, recommend, type Adj } from '../ts/fit'

type Cat = 'top' | 'bot'
const base = { g: 'f' as Gender, h: 165, w: 58 }
const ORDER: Kind[] = ['small', 'snug', 'fit', 'loose', 'big']
const SHORT = ['Kecil', 'Ketat', 'Pas', 'Longgar', 'Besar']

const PATHS = {
  tee: ['M6 3L10 5H14L18 3L21 8L18 10V21H6V10L3 8L6 3Z', 'M10 3a2 2 0 0 0 4 0'],
  shirt: ['M4 4L8 6H16L20 4L22 9L19 11V22H5V11L2 9L4 4Z', 'M12 6V21', 'M12 6L9 9', 'M12 6L15 9'],
  hood: ['M8 3H16L19 8L17 11L14 10V21H10V10L7 11L5 8L8 3Z', 'M10 3v4a2 2 0 0 0 4 0V3'],
  pants: ['M6 3H18V6L17 21H13.5L12 11L10.5 21H7L6 6V3Z', 'M6 7h12'],
  skirt: ['M8 4H16L19 18H5L8 4Z', 'M6 9h12', 'M5.5 14h13'],
}
const ICON: Record<string, keyof typeof PATHS> = { tee: 'tee', shirt: 'shirt', hood: 'hood', chino: 'pants', jeans: 'pants', kulot: 'skirt' }
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150
}

/* ---------- Class bersama (terang | gelap) ---------- */
const serif = "font-['Cormorant_Garamond',Georgia,serif]"
const focus = 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4E5F] dark:focus-visible:outline-amber-200'
const accentText = 'text-[#1E4E5F] dark:text-amber-200'
const muted = 'text-neutral-500 dark:text-stone-400'
const card = 'rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-[0_24px_48px_-28px_rgba(30,78,95,0.35)] ring-1 ring-neutral-200/70 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:shadow-black/40 dark:ring-white/5'
const segWrap = 'mb-5 grid grid-cols-2 rounded-full bg-neutral-100 p-1 dark:bg-white/[0.06]'
const segBtn = `rounded-full px-4 py-2 text-sm font-medium text-neutral-500 transition aria-pressed:bg-white aria-pressed:text-neutral-900 aria-pressed:shadow-sm aria-selected:bg-white aria-selected:text-neutral-900 aria-selected:shadow-sm dark:text-stone-400 dark:aria-pressed:bg-white/10 dark:aria-pressed:text-stone-50 dark:aria-pressed:shadow-none dark:aria-selected:bg-white/10 dark:aria-selected:text-stone-50 dark:aria-selected:shadow-none ${focus}`
const tile = `grid content-start justify-items-start gap-2 rounded-2xl border border-neutral-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md aria-pressed:border-[#1E4E5F] aria-pressed:bg-[#1E4E5F]/[0.04] aria-pressed:ring-1 aria-pressed:ring-[#1E4E5F] dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25 dark:aria-pressed:border-amber-200 dark:aria-pressed:bg-amber-200/[0.06] dark:aria-pressed:ring-amber-200 ${focus}`
const sizeBtn = `flex h-11 min-w-[3.25rem] items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-semibold transition hover:border-neutral-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25 aria-pressed:border-[#1E4E5F] aria-pressed:bg-[#1E4E5F] aria-pressed:text-white aria-pressed:shadow-md aria-pressed:shadow-[#1E4E5F]/25 dark:aria-pressed:border-amber-200 dark:aria-pressed:bg-amber-200 dark:aria-pressed:text-neutral-900 dark:aria-pressed:shadow-amber-200/10 ${focus}`
const btn = `mt-4 inline-flex items-center gap-2 rounded-full bg-[#1E4E5F] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#1E4E5F]/25 transition hover:-translate-y-0.5 hover:bg-[#173B49] dark:bg-amber-200 dark:text-neutral-900 dark:shadow-amber-200/10 dark:hover:bg-amber-100 ${focus}`
const dotCls = 'inline-block h-[9px] w-[9px] shrink-0 rounded-full'
const pill = 'rounded-full border border-neutral-200/70 bg-white/85 shadow-sm backdrop-blur dark:border-white/10 dark:bg-neutral-900/70'
const panel = 'rounded-2xl bg-neutral-50 dark:bg-white/[0.04]'
const thumb =
  '[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#1E4E5F] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#1E4E5F] [&::-moz-range-thumb]:bg-white dark:[&::-webkit-slider-thumb]:border-amber-200 dark:[&::-moz-range-thumb]:border-amber-200'

function Head({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="mb-5 flex items-center gap-3.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#1E4E5F] to-[#2F7C8A] text-sm font-semibold text-white shadow-md shadow-[#1E4E5F]/25 dark:from-amber-200 dark:to-amber-300 dark:text-neutral-900 dark:shadow-amber-200/20">{n}</span>
      <div>
        <h2 className={`text-[24px] leading-none font-semibold tracking-tight ${serif}`}>{title}</h2>
        <p className={`mt-1 text-[13px] ${muted}`}>{desc}</p>
      </div>
    </div>
  )
}

function Slider({ id, label, unit, min, max, value, onChange }: {
  id: string; label: string; unit: string; min: number; max: number; value: number; onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="my-3.5">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-sm text-neutral-600 dark:text-stone-300">{label}</label>
        <output className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[13px] font-semibold tabular-nums dark:bg-white/10">{value > 0 && min < 0 ? '+' : ''}{value} {unit}</output>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)}
        style={{ background: `linear-gradient(to right,var(--fill) ${pct}%,var(--track) ${pct}%)` }}
        className={`h-1.5 w-full appearance-none rounded-full [--fill:#1E4E5F] [--track:#D4D4D4] dark:[--fill:#FDE68A] dark:[--track:#404040] ${thumb} ${focus}`} />
    </div>
  )
}

function Garment({ id, color }: { id: string; color: string }) {
  return (
    <span className="grid h-11 w-11 place-items-center rounded-xl shadow-inner ring-1 ring-black/5" style={{ background: color }}>
      <svg viewBox="0 0 24 24" className={`h-6 w-6 ${isLight(color) ? 'text-neutral-600' : 'text-white'}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {PATHS[ICON[id]].map((d) => <path key={d} d={d} />)}
      </svg>
    </span>
  )
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const [body, setBody] = useState<Body>({ ...base, ...autoMeasure(base) })
  const [tab, setTab] = useState<Cat>('top')
  const [topId, setTopId] = useState('tee')
  const [botId, setBotId] = useState('jeans')
  const [ts, setTs] = useState(1)
  const [bs, setBs] = useState(1)
  const [tAdj, setTAdj] = useState<Adj>(NO_ADJ)
  const [bAdj, setBAdj] = useState<Adj>(NO_ADJ)

  const change = (patch: Partial<Body>, recalc: boolean) =>
    setBody((b) => { const n = { ...b, ...patch }; return recalc ? { ...n, ...autoMeasure(n) } : n })
  const resetAuto = () => setBody((b) => ({ ...b, ...autoMeasure(b) }))
  const auto = autoMeasure(body)
  const isAuto = auto.chest === body.chest && auto.waist === body.waist && auto.hip === body.hip

  const top: Top | null = TOPS.find((p) => p.id === topId) ?? TOPS[0] ?? null
  const bot: Bottom | null = BOTTOMS.find((p) => p.id === botId) ?? BOTTOMS[0] ?? null
  const kindsOf = (c: Cat) => {
    const item = c === 'top' ? top : bot
    if (!item) return []
    return SIZES.map((_, i) =>
      c === 'top' ? evalTop(body, item as Top, i, tAdj).kind : evalBottom(body, item as Bottom, i, bAdj).kind
    )
  }

  const rows = (['top', 'bot'] as Cat[]).flatMap((c) => {
    const item = c === 'top' ? top : bot
    if (!item) return []
    const i = c === 'top' ? ts : bs
    const ev = c === 'top' ? evalTop(body, item as Top, i, tAdj) : evalBottom(body, item as Bottom, i, bAdj)
    return [{ c, item, i, ev, rec: recommend(kindsOf(c)) }]
  })

  const list = tab === 'top' ? TOPS : BOTTOMS
  const selected = tab === 'top' ? topId : botId
  const pick = (id: string) => {
    if (tab === 'top') { setTopId(id); setTAdj(NO_ADJ) } else { setBotId(id); setBAdj(NO_ADJ) }
  }
  const setSize = (c: Cat, i: number) => (c === 'top' ? setTs(i) : setBs(i))
  const activeItem = tab === 'top' ? top : bot

  const adj = tab === 'top' ? tAdj : bAdj
  const setAdj = (patch: Partial<Adj>) => (tab === 'top' ? setTAdj : setBAdj)((a) => ({ ...a, ...patch }))
  const resetAdj = () => (tab === 'top' ? setTAdj : setBAdj)(NO_ADJ)
  const isZero = adj.w === 0 && adj.l === 0

  return (
    <div className="relative min-h-screen overflow-x-clip bg-stone-50 font-['Manrope',system-ui,sans-serif] text-[15px] leading-normal text-neutral-900 transition-colors duration-300 dark:bg-neutral-950 dark:text-stone-100">
      {/* Dekorasi latar */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-[480px] w-[480px] rounded-full bg-gradient-to-br from-[#1E4E5F]/15 to-transparent blur-3xl dark:from-[#1E4E5F]/25" />
        <div className="absolute top-1/3 -right-40 h-[520px] w-[520px] rounded-full bg-gradient-to-bl from-sky-200/50 to-transparent blur-3xl dark:from-amber-200/10" />
        <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)] bg-[radial-gradient(#d4d4d4_1px,transparent_1px)] [background-size:24px_24px] opacity-40 dark:bg-[radial-gradient(#525252_1px,transparent_1px)] dark:opacity-15" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-5 pt-8 pb-3">
        <div>
          <span className={`text-[30px] leading-none font-semibold tracking-tight ${serif}`}>SizeKu<span className={accentText}>.</span></span>
          <p className={`mt-1 text-sm ${muted}`}>Coba pakaian di manekin sesuai ukuran tubuhmu.</p>
        </div>
        <div className="flex items-center gap-4">
          <ol className={`hidden items-center gap-2 text-xs font-medium sm:flex ${muted}`}>
            {['Tubuh', 'Pakaian', 'Hasil'].map((t, i) => (
              <li key={t} className="flex items-center gap-2">
                {i > 0 && <span className="h-px w-6 bg-neutral-300 dark:bg-white/15" />}
                <span className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/80 py-1 pr-3 pl-1 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-[#1E4E5F] text-[10px] text-white dark:bg-amber-200 dark:text-neutral-900">{i + 1}</span>{t}
                </span>
              </li>
            ))}
          </ol>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-[1120px] gap-5 px-5 pt-3 pb-14 min-[880px]:grid-cols-[1fr_1.05fr] min-[880px]:items-start">
        {/*
          Kartu manekin disusun dari atas ke bawah dengan alur normal (tanpa absolute):
          1. toolbar: status kecocokan (kiri) + ukuran badan (kanan)
          2. panggung: tombol putar + manekin
          3. legenda warna
          Jadi tidak ada elemen yang saling menimpa, di lebar layar berapa pun.
        */}
        <div className="relative flex min-h-[560px] flex-col rounded-[28px] border border-white/70 bg-white shadow-[0_30px_60px_-30px_rgba(30,78,95,0.4)] ring-1 ring-neutral-200/70 [--body-hi:#F8E7D8] [--body-line:#C4CDD3] [--body:#EBCFB8] dark:border-white/10 dark:bg-neutral-900 dark:shadow-black/50 dark:ring-white/5 dark:[--body-hi:#EAD0BA] dark:[--body-line:#525252] dark:[--body:#D4B299] min-[880px]:sticky min-[880px]:top-4 min-[880px]:h-[min(820px,calc(100vh-32px))]">
          {/* Dekorasi lingkaran dan penggaris */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
            <div className="absolute top-[48%] left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1E4E5F]/8 dark:border-amber-200/10" />
            <div className="absolute top-[48%] left-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1E4E5F]/[0.04] dark:border-amber-200/5" />
            <div className="absolute top-[18%] right-4 bottom-[12%] w-3 bg-[repeating-linear-gradient(to_bottom,#94a3b8_0_1px,transparent_1px_12px)] opacity-25" />
          </div>

          {/* 1. Toolbar */}
          <div className="relative z-20 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              {rows.length === 0 && (
                <span className={`${pill} px-3 py-1.5 text-[12.5px] font-medium ${muted}`}>
                  Belum ada pakaian dipilih
                </span>
              )}
              {rows.map((r) => (
                <div key={r.c} className={`${pill} flex w-fit max-w-full items-center gap-2 py-1.5 pr-3.5 pl-2.5 text-[12.5px] font-medium`}>
                  <span className={dotCls} style={{ background: VERDICT[r.ev.kind].color }} />
                  <span className="truncate">{r.item.n} {SIZES[r.i]}: {VERDICT[r.ev.kind].label}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-1.5 text-[11px]">
              {([['Dada', body.chest], ['Pinggang', body.waist], ['Pinggul', body.hip]] as const).map(([l, v]) => (
                <span key={l} className={`${pill} px-2.5 py-1 font-medium whitespace-nowrap tabular-nums`}>
                  <span className={muted}>{l}</span> {v} cm
                </span>
              ))}
            </div>
          </div>

          {/* 2. Panggung: tombol putar (di dalam Mannequin) + manekin */}
          <div className="relative z-10 min-h-[440px] flex-1">
            <div className="absolute inset-0 px-2 pt-2 [&>div>div>svg]:block [&>div>div>svg]:h-full [&>div>div>svg]:w-full">
              <Mannequin body={body} top={top} ts={ts} tAdj={tAdj} bot={bot} bs={bs} bAdj={bAdj} />
            </div>
          </div>

          {/* 3. Legenda */}
          <div className={`${pill} relative z-20 mx-4 mt-2 mb-4 flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 py-2 text-xs ${muted}`}>
            {Object.values(VERDICT).map((v) => (
              <span key={v.label} className="flex items-center gap-1.5"><i className={dotCls} style={{ background: v.color }} />{v.label}</span>
            ))}
          </div>
        </div>

        <div className="grid gap-5">
          <section className={card}>
            <Head n={1} title="Ukuran tubuh" desc="Atur tinggi, berat, dan lingkar tubuhmu." />
            <div className={segWrap}>
              {([['f', 'Perempuan'], ['m', 'Laki-laki']] as const).map(([g, t]) => (
                <button key={g} type="button" aria-pressed={body.g === g} onClick={() => change({ g }, true)} className={segBtn}>{t}</button>
              ))}
            </div>
            <Slider id="h" label="Tinggi" unit="cm" min={140} max={200} value={body.h} onChange={(h) => change({ h }, true)} />
            <Slider id="w" label="Berat" unit="kg" min={35} max={130} value={body.w} onChange={(w) => change({ w }, true)} />
            <Slider id="chest" label="Lingkar dada" unit="cm" min={70} max={140} value={body.chest} onChange={(chest) => change({ chest }, false)} />
            <Slider id="waist" label="Pinggang" unit="cm" min={55} max={140} value={body.waist} onChange={(waist) => change({ waist }, false)} />
            <Slider id="hip" label="Pinggul" unit="cm" min={75} max={150} value={body.hip} onChange={(hip) => change({ hip }, false)} />
            <div className={`${panel} mt-5 flex flex-wrap items-center justify-between gap-3 p-3`}>
              <p className={`text-[13px] leading-snug ${muted}`}>
                {isAuto ? 'Lingkar tubuh dihitung otomatis dari tinggi dan berat.' : 'Lingkar tubuh sudah kamu sesuaikan sendiri.'}
              </p>
              <button type="button" onClick={resetAuto} disabled={isAuto}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition enabled:border-[#1E4E5F] enabled:bg-[#1E4E5F] enabled:text-white enabled:shadow-md enabled:hover:bg-[#173B49] disabled:cursor-default disabled:border-neutral-200 disabled:text-neutral-400 dark:enabled:border-amber-200 dark:enabled:bg-amber-200 dark:enabled:text-neutral-900 dark:enabled:hover:bg-amber-100 dark:disabled:border-white/10 dark:disabled:text-neutral-500 ${focus}`}>
                {isAuto ? '✓ Otomatis' : '↺ Hitung ulang otomatis'}
              </button>
            </div>
          </section>

          <section className={card}>
            <Head n={2} title="Pilih pakaian" desc="Coba atasan dan bawahan sekaligus." />
            <div className={segWrap} role="tablist">
              {([['top', 'Atasan'], ['bot', 'Bawahan']] as const).map(([c, t]) => (
                <button key={c} type="button" role="tab" aria-selected={tab === c} onClick={() => setTab(c)} className={segBtn}>{t}</button>
              ))}
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
              <button type="button" className={tile} aria-pressed={selected === 'none'} onClick={() => pick('none')}>
                <span className="h-11 w-11 rounded-xl border border-dashed border-neutral-300 bg-[repeating-linear-gradient(45deg,transparent_0_5px,#d4d4d4_5px_6px)] dark:border-white/20 dark:bg-[repeating-linear-gradient(45deg,transparent_0_5px,#404040_5px_6px)]" />
                <b className="text-sm leading-tight">Tanpa {tab === 'top' ? 'atasan' : 'bawahan'}</b>
              </button>
              {list.map((p) => (
                <button type="button" key={p.id} className={tile} aria-pressed={selected === p.id} onClick={() => pick(p.id)}>
                  <Garment id={p.id} color={p.c} />
                  <b className="text-sm leading-tight">{p.n}</b>
                  <small className={`text-xs leading-snug ${muted}`}>{p.d}</small>
                </button>
              ))}
            </div>
            {activeItem && (
              <>
                <div className="mt-5">
                  <p className={`mb-2 text-[13px] ${muted}`}>Ukuran</p>
                  <div className="flex flex-wrap gap-2">
                    {kindsOf(tab).map((k, i) => (
                      <button type="button" key={i} className={sizeBtn} aria-pressed={(tab === 'top' ? ts : bs) === i}
                        aria-label={`Ukuran ${SIZES[i]}, ${VERDICT[k].label}`} onClick={() => setSize(tab, i)}>
                        {SIZES[i]}<span className={dotCls} style={{ background: VERDICT[k].color }} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`${panel} mt-5 p-4`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">Atur ukuran {tab === 'top' ? 'atasan' : 'bawahan'}</p>
                    <button type="button" onClick={resetAdj} disabled={isZero}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition enabled:border-[#1E4E5F] enabled:text-[#1E4E5F] disabled:cursor-default disabled:border-neutral-200 disabled:text-neutral-400 dark:enabled:border-amber-200 dark:enabled:text-amber-200 dark:disabled:border-white/10 dark:disabled:text-neutral-500 ${focus}`}>
                      ↺ Reset
                    </button>
                  </div>
                  <p className={`mt-1 text-[12.5px] ${muted}`}>
                    Mulai dari ukuran {SIZES[tab === 'top' ? ts : bs]}, lalu tambah atau kurangi sesuai selera.
                  </p>
                  <Slider id={`adj-${tab}-w`} label={tab === 'top' ? 'Lebar badan' : 'Lingkar pinggang & pinggul'}
                    unit="cm" min={-10} max={10} value={adj.w} onChange={(w) => setAdj({ w })} />
                  <Slider id={`adj-${tab}-l`} label="Panjang" unit="cm" min={-10} max={10}
                    value={adj.l} onChange={(l) => setAdj({ l })} />
                </div>
              </>
            )}
          </section>

          <section className={card}>
            <Head n={3} title="Hasil kecocokan" desc="Seberapa pas pakaian ini di tubuhmu." />
            {rows.length === 0 && <p className={`text-[13px] ${muted}`}>Pilih atasan atau bawahan untuk melihat kecocokannya.</p>}
            <div className="grid gap-3">
              {rows.map((r) => {
                const v = VERDICT[r.ev.kind]
                return (
                  <div key={r.c} className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div>
                        <b className="text-[15px] font-semibold text-neutral-900 dark:text-stone-100">{r.item.n}</b>
                        <span className={`ml-2 text-xs font-medium ${muted}`}>Ukuran {SIZES[r.i]}</span>
                      </div>
                      <em className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold not-italic"
                        style={{ color: v.color, background: `color-mix(in srgb, ${v.color} 14%, transparent)` }}>
                        <span className={dotCls} style={{ background: v.color }} />{v.label}
                      </em>
                    </div>

                    <div className="mt-3.5" aria-hidden="true">
                      <div className="flex gap-1.5">
                        {ORDER.map((k) => (
                          <span key={k} className="h-1.5 flex-1 rounded-full bg-neutral-200 dark:bg-white/10"
                            style={k === r.ev.kind ? { background: VERDICT[k].color } : undefined} />
                        ))}
                      </div>
                      <div className="mt-1.5 grid grid-cols-5 text-center text-[10px] text-neutral-400 dark:text-stone-500">
                        {ORDER.map((k, i) => (
                          <span key={k} className={k === r.ev.kind ? 'font-semibold' : ''} style={k === r.ev.kind ? { color: VERDICT[k].color } : undefined}>{SHORT[i]}</span>
                        ))}
                      </div>
                    </div>

                    {/* Dimensi Fisik Pakaian */}
                    <div className="mt-4 rounded-xl border border-neutral-200/70 bg-white/70 p-3 dark:border-white/10 dark:bg-neutral-900/40">
                      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2 dark:border-white/5">
                        <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase dark:text-stone-400">
                          Ukuran Pakaian ({SIZES[r.i]})
                        </span>
                        <span className={`text-[11px] ${muted}`}>
                          {r.c === 'top' ? 'Atasan' : 'Bawahan'}
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {r.c === 'top' ? (
                          <>
                            <div className="rounded-lg bg-neutral-100/60 p-2 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Panjang Baju</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.len} cm</p>
                            </div>
                            <div className="rounded-lg bg-neutral-100/60 p-2 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Lingkar Dada</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.chest} cm</p>
                            </div>
                            <div className="col-span-2 rounded-lg bg-neutral-100/60 p-2 sm:col-span-1 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Lebar Dada (½)</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.halfChest} cm</p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="rounded-lg bg-neutral-100/60 p-2 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Panjang Celana</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.len} cm</p>
                            </div>
                            <div className="rounded-lg bg-neutral-100/60 p-2 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Lingkar Pinggang</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.waist} cm</p>
                            </div>
                            <div className="col-span-2 rounded-lg bg-neutral-100/60 p-2 sm:col-span-1 dark:bg-white/[0.04]">
                              <p className={`text-[11px] ${muted}`}>Lingkar Pinggul</p>
                              <p className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-stone-100">{r.ev.dims.hip} cm</p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Analisis Deskripsi */}
                    <div className="mt-3.5 space-y-2 text-[13px] leading-relaxed">
                      <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/[0.02]">
                        <p className="font-medium text-neutral-700 dark:text-stone-300">
                          <span className="font-semibold text-neutral-900 dark:text-stone-100">Kenyamanan Tubuh: </span>
                          {r.ev.detail}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/[0.02]">
                        <p className="font-medium text-neutral-700 dark:text-stone-300">
                          <span className="font-semibold text-neutral-900 dark:text-stone-100">Panjang Pakaian: </span>
                          {r.ev.note}
                        </p>
                      </div>
                    </div>

                    {r.ev.kind === 'fit' ? (
                      <p className={`mt-3 text-sm font-semibold ${accentText}`}>✓ Ukuran ini sangat cocok untukmu.</p>
                    ) : r.rec < 0 ? (
                      <p className={`mt-3 text-sm ${muted}`}>Tidak ada ukuran yang pas. Coba model lain.</p>
                    ) : (
                      r.rec !== r.i && (
                        <button type="button" className={btn} onClick={() => setSize(r.c, r.rec)}>
                          Coba ukuran {SIZES[r.rec]} <span aria-hidden="true">→</span>
                        </button>
                      )
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}