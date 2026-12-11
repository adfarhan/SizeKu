import {
  useEffect, useId, useRef, useState,
  type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode,
} from 'react'
import type { Body, Bottom, Top } from '../ts/data'
import { NO_ADJ, VERDICT, botHip, botLen, botWaist, topChest, topLen, evalBottom, evalTop, type Adj } from '../ts/fit'

/* ------------------------------------------------------------------ *
 *  Manekin 360°
 *  Tubuh dimodelkan sebagai potongan elips (lebar x tebal) di tiap tinggi.
 *  Saat diputar sebesar θ, lebar tampak = √((a·cosθ)² + (b·sinθ)²) dan
 *  pusatnya bergeser sebesar z·sinθ. Dari rumus ini depan, samping, dan
 *  belakang memakai satu model yang sama, jadi putarannya mulus.
 * ------------------------------------------------------------------ */

type P = [number, number]
// Sudah diproyeksikan ke layar: [x tengah, y, lebar penuh]
type K = [number, number, number]
// Penampang di 3D: [x tengah, y, setengah lebar, setengah tebal, z tengah (+ = depan)]
type R = [number, number, number, number, number?]
type Q4 = [number, number, number, number]

const pt = (p: P) => `${+p[0].toFixed(2)},${+p[1].toFixed(2)}`
const poly = (p: P[]) => 'M' + p.map(pt).join('L') + 'Z'
const line = (p: P[]) => 'M' + p.map(pt).join('L')

// Kurva halus tertutup yang melewati semua titik (Catmull-Rom -> Bezier)
const curve = (p: P[]) => {
  const n = p.length
  let d = `M${pt(p[0])}`
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n]
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d + 'Z'
}

// Kurva halus terbuka (untuk garis jahitan dan tepi kain)
const openCurve = (p: P[]) => {
  const n = p.length
  let d = `M${pt(p[0])}`
  for (let i = 0; i < n - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(n - 1, i + 2)]
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d
}

// Tepi kiri atas->bawah lalu tepi kanan bawah->atas, dengan ujung atas dan bawah membulat
const edges = (k: K[], cap = 0.45): P[] => {
  const a = k[0], z = k[k.length - 1]
  return [
    [a[0], a[1] - a[2] * cap],
    ...k.map(([x, y, w]): P => [x - w / 2, y]),
    [z[0], z[1] + z[2] * cap],
    ...k.map(([x, y, w]): P => [x + w / 2, y]).reverse(),
  ]
}
const outline = (k: K[], cap?: number) => curve(edges(k, cap))

// Bentuk "tabung": isi tertutup + garis tepi terbuka (tanpa garis di sambungan atas)
interface Tube { d: string; sides: string[] }
interface TubeOpt { cap?: number; smooth?: boolean; hem?: boolean; top?: boolean }
const tube = (k: K[], { cap = 0.1, smooth = true, hem = true, top = false }: TubeOpt = {}): Tube => {
  const l = k.map(([x, y, w]): P => [x - w / 2, y])
  const r = k.map(([x, y, w]): P => [x + w / 2, y])
  const n = k.length - 1
  const arc = (a: P, b: P) => `M${pt(a)}Q${pt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.7])} ${pt(b)}`
  const sides = smooth ? [openCurve(l), openCurve(r)] : [line(l), line(r)]
  if (hem) sides.push(arc(l[n], r[n]))
  if (top) sides.push(arc(l[0], r[0]))
  if (!smooth) return { d: poly([...l, ...r.slice().reverse()]), sides }
  // Isi dibangun dari kurva tepi yang SAMA dengan garis tepinya (kiri turun, kanan naik).
  // Dulu isi memakai kurva tertutup terpisah yang melenceng di sudut: menonjol keluar
  // (benjolan gelap di pinggul) atau masuk ke dalam (lubang saat tampak samping).
  const bot = k[n], tp = k[0]
  const rr = r.slice().reverse()
  const d =
    openCurve(l) +
    `Q${pt([bot[0], bot[1] + bot[2] * cap * 2])} ${pt(r[n])}` +
    openCurve(rr).replace(/^M[^C]+/, '') +
    `Q${pt([tp[0], tp[1] - tp[2] * cap * 2])} ${pt(l[0])}Z`
  return { d, sides }
}

// Interpolasi linear pada tabel [kunci, nilai] yang terurut
const tab = (t: P[], v: number) => {
  if (v <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++)
    if (v <= t[i][0]) {
      const u = (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0])
      return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * u
    }
  return t[t.length - 1][1]
}
const sy = (a: number, b: number, t: number) => a + (b - a) * t

// Ambil [x, setengah lebar, setengah tebal, z] pada ketinggian y dari deretan penampang
const sampleR = (k: R[], y: number): Q4 => {
  const g = (r: R): Q4 => [r[0], r[2], r[3], r[4] ?? 0]
  if (y <= k[0][1]) return g(k[0])
  for (let i = 1; i < k.length; i++)
    if (y <= k[i][1]) {
      const t = (y - k[i - 1][1]) / (k[i][1] - k[i - 1][1])
      const p = g(k[i - 1]), q = g(k[i])
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, p[3] + (q[3] - p[3]) * t]
    }
  return g(k[k.length - 1])
}

export interface Props { body: Body; top: Top | null; ts: number; tAdj?: Adj; bot: Bottom | null; bs: number; bAdj?: Adj }

const HAIR = '#3E3A3F'
const SHADE = 'var(--body-shade, rgba(120,85,65,.38))'
const INNER = 'var(--inner, #E4E8EB)'
const INNER_LINE = 'var(--inner-line, #C3CBD1)'
const detail = { fill: 'none', stroke: SHADE, strokeWidth: 0.55, strokeLinecap: 'round' as const }
const crease = 'rgba(0,0,0,.22)'
const RAD = Math.PI / 180

// Profil kaki tampak depan: [tinggi (x H), jarak dari garis tengah tubuh (x lebar pinggul)]
const LEG_OUT: P[] = [[0.545, 0.505], [0.58, 0.505], [0.62, 0.475], [0.66, 0.43], [0.7, 0.385], [0.72, 0.37],
  [0.745, 0.385], [0.78, 0.405], [0.83, 0.365], [0.88, 0.31], [0.92, 0.275], [0.955, 0.265]]
const LEG_IN: P[] = [[0.545, 0], [0.56, 0.012], [0.6, 0.035], [0.65, 0.06], [0.69, 0.075], [0.72, 0.085],
  [0.78, 0.095], [0.85, 0.105], [0.92, 0.12], [0.955, 0.125]]
// Ketebalan kaki dibanding lebarnya (lutut dan betis lebih tebal dilihat dari samping)
const LEG_BM: P[] = [[0.545, 1], [0.66, 1], [0.72, 1.15], [0.78, 1.15], [0.88, 1.1], [0.955, 1.2]]
// Pergeseran depan-belakang: paha sedikit maju, betis menonjol ke belakang
const LEG_Z: P[] = [[0.545, 0.2], [0.66, 0.8], [0.72, 1.2], [0.78, -1.4], [0.88, -0.8], [0.955, 0.3]]
// Seberapa kuat pose "satu lutut menekuk" terasa di tiap tinggi
const LEG_K: P[] = [[0.545, 0], [0.72, 1], [0.955, 0.25]]

export function MannequinFigure({
  body, top, ts, tAdj = NO_ADJ, bot, bs, bAdj = NO_ADJ, angle = 0,
}: Props & { angle?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const ref = (n: string) => `url(#${uid}-${n})`
  const id = (n: string) => `${uid}-${n}`

  // ---------- Proyeksi putar ----------
  const th = angle * RAD
  const C = Math.cos(th), S = Math.sin(th)
  const ap = (a: number, b: number) => Math.hypot(a * C, b * S)
  const proj = (r: R[]): K[] => r.map(([x, y, a, b, z = 0]): K => [x * C + z * S, y, 2 * ap(a, b)])
  const front = Math.max(0, Math.min(1, C * 1.8))
  const back = Math.max(0, Math.min(1, -C * 1.8))
  // Menempelkan detail (lipatan, kancing, tulang belakang) ke permukaan di kedalaman z
  const gf = (z: number) => `translate(${(z * S).toFixed(2)} 0) scale(${C.toFixed(4)} 1)`
  // Sisi mana yang lebih dekat ke penonton (s = -1 kiri layar, +1 kanan layar saat menghadap depan)
  const nearSide = (s: number) => -s * S > 0.3

  // ---------- Ukuran tubuh ----------
  const { h: H, g, chest, waist, hip } = body
  const f = g === 'f'
  // lingkar -> lebar tubuh tampak depan (cm)
  const cw = chest / 2.8, ww = waist / 2.8, hw = hip / 2.8
  const sh = cw * (f ? 1.2 : 1.3)
  const nh = (f ? 0.028 : 0.034) * H
  const ys = 0.185 * H, yc = 0.27 * H, yw = 0.385 * H, yh = 0.5 * H, yr = 0.53 * H
  const ua = Math.min(13, Math.max(7.5, 9 + (chest - 90) * 0.1)) * (f ? 0.9 : 1.05) // diameter lengan atas
  const lc = hw * 0.25
  const hr = 0.065 * H, hx = (f ? 0.045 : 0.05) * H
  const hh = hr * 2
  const hdp = hx * 1.22 // kepala lebih dalam daripada lebar
  const kk = f ? 1 : 0.97
  // setengah tebal tubuh (dada, pinggang, pinggul) dan pergeseran depan-belakang
  const bc = cw * (f ? 0.37 : 0.38), bw = ww * 0.36, bh = hw * 0.37
  const bust = f ? cw * 0.07 : cw * 0.015
  const glute = -hw * 0.05

  const bodyW = (y: number) => tab([[ys, sh], [yc, cw], [yw, ww], [yh, hw], [yr, hw * 0.9]], y)
  const bodyB = (y: number) => tab([[ys, bc * 0.8], [yc, bc], [yw, bw], [yh, bh], [yr, bh * 0.95]], y)
  const bodyZ = (y: number) => tab([[ys, 0], [yc, bust], [yw, 0], [yh, glute], [yr, glute * 0.8]], y)
  // Tebal kain: mengikuti tubuh, makin longgar makin tebal
  const gdep = (y: number, a: number) => bodyB(y) + 0.8 + Math.max(0, a - bodyW(y) / 2) * 0.5

  // ---------- Gaya kulit & volume ----------
  const skin = { fill: ref('sk'), stroke: SHADE, strokeWidth: 0.45, strokeLinejoin: 'round' as const }
  const part = (d: string, key?: string | number) => (
    <g key={key}>
      <path {...skin} d={d} />
      <path d={d} fill={ref('rim')} />
    </g>
  )
  const cloth = (t: Tube, fill: string, stroke: string, sw: number, overlay?: string, key?: string | number, filterId?: string, overlay2?: string) => (
    <g key={key} filter={filterId ? `url(#${filterId})` : undefined}>
      <path d={t.d} fill={fill} />
      {overlay && <path d={t.d} fill={overlay} />}
      {overlay2 && <path d={t.d} fill={overlay2} />}
      <g fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
        {t.sides.map((d, i) => <path key={i} d={d} />)}
      </g>
    </g>
  )

  // ---------- Lengan: bahu -> siku (0.37H) -> pergelangan (0.515H) ----------
  const OPEN = 0.065 // seberapa lebar tangan dibuka (x tinggi badan). 0 = menempel badan
  const yE = 0.37 * H, yWr = 0.515 * H
  // Dua lengan sengaja tidak simetris: pose santai terasa lebih hidup daripada patung
  const armG = (s: number) => {
    const open = OPEN + s * 0.007
    const x0 = sh / 2 - ua * 0.5
    const xe = Math.max(x0 + 1.2, ww / 2 + ua * 0.42 + 1.8) + open * H * 0.4
    const xw = Math.max(xe + 0.4, hw / 2 + ua * 0.27 + 2) + open * H
    return { x0, xe, xw, ze: 1.2 + s * 0.8, zw: 3.4 + s * 1.6 } // siku dan pergelangan sedikit menekuk ke depan
  }
  const armRows = (s: number): R[] => {
    const { x0, xe, xw, ze, zw } = armG(s)
    const y0 = ys + 5.5, d = 0.92
    const up: P[] = [[0, 0.9], [0.12, 1], [0.4, 1], [0.7, 0.9], [1, 0.78]]
    const lo: P[] = [[0.14, 0.86], [0.45, 0.76], [0.8, 0.58], [1, 0.5]]
    return [
      ...up.map(([t, k]): R => [s * sy(x0, xe, t), sy(y0, yE, t), (ua * k) / 2, (ua * k * d) / 2, ze * t]),
      ...lo.map(([t, k]): R => [s * sy(xe, xw, t), sy(yE, yWr, t), (ua * k) / 2, (ua * k * d) / 2, sy(ze, zw, t)]),
    ]
  }

  // ---------- Tangan: telapak, empat jari, ibu jari ----------
  const hand = (s: number) => {
    const { xe, xw, ze, zw } = armG(s)
    const wx = s * xw * C + zw * S
    const dxp = s * (xw - xe) * C + (zw - ze) * S
    const gdeg = (Math.atan2(dxp, yWr - yE) * 180) / Math.PI
    const L = 0.1 * H, pw = ua * 0.88, fw = pw * 0.235, fl = L * 0.52, fy = yWr + L * 0.44
    const lens = [0.9, 1, 0.93, 0.74]
    const us = [-0.375, -0.125, 0.125, 0.375]
    // telapak tipis: dilihat dari samping hanya tersisa ketebalannya
    const pk = (w: number) => 2 * Math.hypot((w / 2) * C, w * 0.2 * S)
    const palm: K[] = [[0, yWr - 1, pk(ua * 0.54)], [0, yWr + L * 0.15, pk(ua * 0.74)], [0, yWr + L * 0.35, pk(pw)], [0, yWr + L * 0.5, pk(pw * 0.98)]]
    const tx = (m: number) => -s * pw * m * C + pw * 0.3 * S // ibu jari di sisi dalam, sedikit ke depan
    const thumb: K[] = [[tx(0.42), yWr + L * 0.06, pk(pw * 0.3)], [tx(0.52), yWr + L * 0.22, pk(pw * 0.27)], [tx(0.56), yWr + L * 0.38, pk(pw * 0.21)]]
    return (
      <g key={'h' + s} transform={`translate(${wx.toFixed(2)} 0) rotate(${(-gdeg).toFixed(2)} 0 ${yWr})`}>
        {us.map((u, i) => (
          <rect key={i} {...skin} x={s * u * pw * C - fw / 2} y={fy} width={fw} height={fl * lens[i]} rx={fw / 2} />
        ))}
        <path {...skin} d={outline(thumb, 0.6)} />
        <path {...skin} d={outline(palm, 0.2)} />
      </g>
    )
  }

  // ---------- Kaki ----------
  // Pose santai: satu lutut sedikit menekuk (s * 0.7 cm), terlihat jelas dari samping
  const legAt = (s: number, y: number) => {
    const yf = y / H
    const out = tab(LEG_OUT, yf) * hw * kk, inn = tab(LEG_IN, yf) * hw * kk
    const a = (out - inn) / 2
    return { cx: (out + inn) / 2, a, b: a * tab(LEG_BM, yf), z: tab(LEG_Z, yf) + s * 0.7 * tab(LEG_K, yf) }
  }
  const legSkinRows = (s: number, y0: number): R[] =>
    [y0, ...LEG_OUT.map(([yf]) => yf * H).filter((y) => y > y0 + 0.5)].map((y): R => {
      const l = legAt(s, y)
      return [s * l.cx, y, l.a, l.b, l.z]
    })

  const footLen = 0.148 * H
  const footZ = footLen / 2 - 5
  const foot = (s: number) => {
    const ax = s * 0.195 * hw * kk
    const rows: R[] = [
      [ax, H - 8.5, 2.5, 3, 0.3],
      [ax, H - 4.6, 3.4, footLen * 0.3, footZ * 0.5],
      [ax, H - 1.6, 4.2, footLen * 0.46, footZ],
      [ax, H, 4, footLen * 0.5, footZ],
    ]
    return (
      <g key={'f' + s}>
        {part(outline(proj(rows), 0))}
        <g {...detail} strokeWidth=".4" opacity={0.8 * front} transform={gf(footZ + footLen / 2 - 1)}>
          {[-1.8, -0.6, 0.6, 1.8].map((u) => (
            <line key={u} x1={ax + s * u} x2={ax + s * u} y1={H - 1.2} y2={H + 0.1} />
          ))}
        </g>
      </g>
    )
  }

  // ---------- Batang tubuh ----------
  const torsoRows: R[] = [
    [0, ys - 3.5, nh * 0.95, nh * 0.95, 0],
    [0, ys + 0.6, sh * 0.27, bc * 0.55, 0],
    [0, ys + 4.8, sh * 0.5, bc * 0.82, 0],
    [0, yc - 2, cw / 2 + 0.2, bc, bust],
    [0, yc + 2, cw / 2, bc, bust],
    [0, yw - 6, ww / 2 + (cw / 2 - ww / 2) * 0.3, bw + (bc - bw) * 0.3, bust * 0.4],
    [0, yw, ww / 2, bw, 0],
    [0, yw + (yh - yw) * 0.5, ww / 2 + (hw / 2 - ww / 2) * 0.55, bw + (bh - bw) * 0.55, glute * 0.4],
    [0, yh, hw / 2, bh, glute],
    [0, yr, hw * 0.47, bh * 0.95, glute * 0.8],
  ]
  const torso = outline(proj(torsoRows), 0.1)
  const neckRows: R[] = [
    [0, 0.095 * H, nh * 0.9, nh * 0.95, 1],
    [0, ys - 5, nh * 1.05, nh, 1.2],
    [0, ys + 2.5, nh * 1.6, nh * 1.3, 0.6],
  ]
  const neck = outline(proj(neckRows), 0)

  // ---------- Kepala, wajah, rambut ----------
  const kHead = ap(hx, hdp) / hx
  const headPath =
    `M0,0C${0.58 * hx},0 ${hx},${0.18 * hh} ${hx},${0.42 * hh}C${hx},${0.68 * hh} ${0.55 * hx},${hh} 0,${hh}` +
    `C${-0.55 * hx},${hh} ${-hx},${0.68 * hh} ${-hx},${0.42 * hh}C${-hx},${0.18 * hh} ${-0.58 * hx},0 0,0Z`
  const sb = (f ? 0.5 : 0.38) * hh
  const hl = (f ? 0.15 : 0.1) * hh
  const hairCap =
    `M${-hx - 0.8},${sb}C${-hx - 1.2},${0.1 * hh} ${-0.6 * hx},-2 0,-2C${0.6 * hx},-2 ${hx + 1.2},${0.1 * hh} ${hx + 0.8},${sb}` +
    `C${0.85 * hx},${0.22 * hh} ${0.4 * hx},${hl} 0,${hl}C${-0.4 * hx},${hl} ${-0.85 * hx},${0.22 * hh} ${-hx - 0.8},${sb}Z`
  const faceOp = C > 0 ? Math.min(1, C * 1.6) : 0
  const face = (
    <g opacity={faceOp} transform={`translate(${(0.9 * hdp * S).toFixed(2)} 0) scale(${Math.max(C, 0).toFixed(4)} 1)`}>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * 0.17 * hx},${0.37 * hh}Q${s * 0.4 * hx},${0.335 * hh} ${s * 0.62 * hx},${0.365 * hh}`} fill="none" stroke={HAIR} strokeWidth=".7" strokeLinecap="round" />
          <ellipse cx={s * 0.4 * hx} cy={0.45 * hh} rx={0.17 * hx} ry={0.03 * hh} fill="#4A4044" opacity=".85" />
        </g>
      ))}
      <path d={`M${-0.08 * hx},${0.62 * hh}Q0,${0.665 * hh} ${0.08 * hx},${0.62 * hh}`} {...detail} />
      <path d={`M${-0.22 * hx},${0.78 * hh}Q0,${0.8 * hh} ${0.22 * hx},${0.78 * hh}Q0,${0.855 * hh} ${-0.22 * hx},${0.78 * hh}Z`} fill="#C98B86" opacity=".85" />
    </g>
  )
  // hidung muncul sebagai tonjolan di siluet saat kepala menoleh ke samping
  const faceDir = S >= 0 ? 1 : -1
  const nose = (
    <ellipse {...skin} cx={faceDir * (kHead * hx - 0.3)} cy={0.56 * hh} rx={1.6 * Math.abs(S)} ry={2.3} opacity={C > -0.25 ? 1 : 0} />
  )
  const hairSide = Math.min(1, Math.abs(S) * 2.2) // rambut belakang terlihat saat menoleh
  // batas rambut mengikuti telinga yang menghadap penonton, jadi garis rambut tidak terbelah lurus
  const hairBx = -(S >= 0 ? 1 : -1) * hx * Math.max(C, 0) * 0.6 + hdp * 0.12 * S
  const hairClip = S >= 0
    ? { x: -60, w: 60 + hairBx }
    : { x: hairBx, w: 60 - hairBx }

  // rambut panjang perempuan: di belakang badan dari depan, menutupi punggung dari belakang
  const kLong = ap(hx + 3.5, hdp + 3) / (hx + 3.5)
  const longHair = f && (
    <path
      d={curve([[-hx - 2.5, hr - 3], [0, -2.5], [hx + 2.5, hr - 3], [hx + 3.5, hr + 8], [hx + 3, ys + 8], [0, ys + 10], [-hx - 3, ys + 8], [-hx - 3.5, hr + 8]])}
      fill={HAIR}
      transform={`translate(${(-3 * S).toFixed(2)} 0) scale(${kLong.toFixed(4)} 1)`}
    />
  )
  const longBehind = Math.max(0, Math.min(1, (C + 0.35) * 4))
  const longOver = Math.max(0, Math.min(1, (-C - 0.1) * 3))

  // ---------- Detail anatomi tipis ----------
  const zChest = bc + bust + 0.3
  const anatomyFront = (
    <g {...detail} opacity={0.75 * front} transform={gf(zChest)}>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * nh * 0.5},${ys + 1.8}Q${s * sh * 0.22},${ys + 0.4} ${s * sh * 0.4},${ys + 3.6}`} />
          {f
            ? <path d={`M${s * cw * 0.05},${yc + 3.5}Q${s * cw * 0.22},${yc + 6.8} ${s * cw * 0.4},${yc + 3}`} />
            : <path d={`M${s * cw * 0.03},${yc - 1.5}Q${s * cw * 0.2},${yc + 4.8} ${s * cw * 0.42},${yc - 0.8}`} />}
          {!f && [0.52, 0.64, 0.76].map((u) => (
            <path key={u} d={`M${s * 1},${sy(yc, yw, u)}Q${s * ww * 0.2},${sy(yc, yw, u) + 1.2} ${s * ww * 0.34},${sy(yc, yw, u)}`} opacity=".45" />
          ))}
        </g>
      ))}
      <ellipse cx="0" cy={yw + 5} rx=".7" ry="1.1" fill={SHADE} stroke="none" />
    </g>
  )
  const neckLinesF = (
    <g {...detail} opacity={0.45 * front} transform={gf(nh + 1)}>
      {[-1, 1].map((s) => <path key={s} d={`M${s * nh * 0.85},${0.105 * H}L${s * nh * 0.35},${ys + 1}`} />)}
    </g>
  )
  const anatomyBackUp = (
    <g {...detail} opacity={0.7 * back} transform={gf(-(bc + 0.3))}>
      <path d={`M0,${ys + 1}Q0.6,${yc} 0,${yw - 2}`} opacity=".8" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * cw * 0.08},${ys + 10}Q${s * cw * 0.3},${ys + 13} ${s * cw * 0.33},${ys + 22}`} />
        </g>
      ))}
    </g>
  )
  const anatomyBackLow = (
    <g {...detail} opacity={0.7 * back} transform={gf(glute - bh - 0.3)}>
      <path d={`M0,${yh - 2}L0,${yr + 1}`} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * 2},${yr - 0.5}Q${s * hw * 0.25},${yr + 4} ${s * hw * 0.42},${yr - 1.5}`} />
          <ellipse cx={s * 3.2} cy={yh - 6} rx=".6" ry=".9" fill={SHADE} stroke="none" />
        </g>
      ))}
    </g>
  )

  // ---------- Pakaian dalam netral (saat tanpa atasan/bawahan) ----------
  const yt = yh - 7
  const bwI = bodyW(yt) / 2 + 0.4
  const trunksHip = !bot && tube(proj([
    [0, yt, bwI, bodyB(yt) + 0.5, bodyZ(yt)],
    [0, yh, hw * 0.52, bh + 0.5, glute],
    [0, yr + 2, hw * 0.52, bh + 0.5, glute],
  ]), { smooth: false, hem: false, top: true })
  const trunksLeg = (s: number) => {
    const y0 = yh - 2, y1 = 0.58 * H
    const rows = [y0, sy(y0, y1, 0.5), y1].map((y): R => {
      const l = legAt(s, y)
      return [s * l.cx, y, l.a + 0.7, l.b + 0.7, l.z]
    })
    return tube(proj(rows), { smooth: false })
  }
  const bc2 = bodyW(yc) / 2 + 0.4
  const bandeau = !top && f && tube(proj([
    [0, yc - 2.5, bc2, bodyB(yc) + 0.5, bust],
    [0, yc + 6.5, bc2, bodyB(yc) + 0.5, bust],
  ]), { smooth: false, top: true })

  // ---------- Pola kain ----------
  const sm = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
  // lipatan lembut (kabur tipis) dan jahitan putus-putus
  const fabricLines = (ds: string[], o = 0.2, w = 0.7, c = '#000') => (
    <g fill="none" stroke={c} strokeOpacity={o} strokeWidth={w} strokeLinecap="round" filter={ref('soft')}>
      {ds.map((d, i) => <path key={i} d={d} />)}
    </g>
  )
  const stitchLines = (ds: string[], c: string, o = 0.6, w = 0.35, dash = '1 .7') => (
    <g fill="none" stroke={c} strokeOpacity={o} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash}>
      {ds.map((d, i) => <path key={i} d={d} />)}
    </g>
  )
  const loop = (x: number, y: number, h: number) => (
    <rect key={x} x={x - 0.55} y={y} width={1.1} height={h} rx=".3" fill="rgba(0,0,0,.2)" stroke={crease} strokeWidth=".25" />
  )

  // ---------- Celana ----------
  let pantsHip: ReactNode = null
  let pantLeg: ((s: number) => ReactNode) | null = null
  // Gradasi & mask khusus celana: satu gradasi vertikal untuk seluruh celana
  // (pinggang sampai ujung kaki) supaya pinggul dan kaki menyatu tanpa sambungan.
  let pantDefs: ReactNode = null
  if (bot) {
    const col = VERDICT[evalBottom(body, bot, bs, bAdj).kind].color
    const jeans = bot.id === 'jeans', kulot = bot.id === 'kulot', chino = bot.id === 'chino'
    const thread = jeans ? '#D9A441' : 'rgba(0,0,0,.4)' // jahitan kontras khas jeans
    const rivet = jeans ? '#C58B4A' : 'rgba(255,255,255,.55)'
    const gW = Math.max(botWaist(bs, bAdj) / 2.8, ww + 0.8)
    const gH = Math.max(botHip(bot, bs, bAdj) / 2.8, hw + 0.8)
    const hm = bot.hem
    const cr = yr + 2 + Math.max(0, gH - hw) * 0.3
    const hy = Math.max(cr + 6, Math.min(H - 0.5, yw + botLen(bot, bs, bAdj)))
    const bandH = kulot ? 6 : 4 // kulot berpinggang tinggi
    const yTop = yw - (kulot ? 4 : 2)
    const bandY = yTop + bandH
    // Celana LURUS: tidak mengikuti lekuk paha, lutut, atau betis. Dari selangkangan ke ujung
    // kaki, tepi luar menyempit lurus ke lebar ujung kaki, dan tepi dalam melebar lurus.
    const tt = (y: number) => Math.min(1, Math.max(0, (y - cr) / (hy - cr)))
    const outer = (y: number) => sy(gH / 2, lc + hm / 2, tt(y))
    // celah kecil (maks 1.4 cm) di antara dua kaki, supaya terbaca sebagai dua kaki celana
    const inner = (y: number) => Math.max(1.4 * tt(y), (lc - hm / 2) * tt(y))
    // Tebal (depan-belakang) dan posisi kaki juga lurus: dari ukuran pinggul di selangkangan
    // menyusut halus ke ukuran ujung kaki.
    const zTop = bodyZ(cr), bTop = gdep(cr, gH / 2)
    const aHem = (outer(hy) - inner(hy)) / 2
    const bHem = aHem * 0.75 + 1
    const legEase = (y: number) => sm(tt(y) * 1.8)
    const legB = (y: number) => sy(bTop, bHem, legEase(y))
    const legZ = (y: number) => sy(zTop, 0.6, legEase(y))
    const waistOut = (y: number) => sy(gW / 2, gH / 2, (y - yTop) / (yh - yTop))
    const H3 = (y: number, a: number): R => [0, y, a, gdep(y, a), bodyZ(y)]

    // ujung bawah pinggul dibuat rata (cap: 0) supaya tidak muncul bentuk "U" di selangkangan
    const hipT = tube(proj([
      H3(yTop, gW / 2),
      H3(sy(yTop, yh, 0.5), sy(gW / 2, gH / 2, 0.55)),
      H3(yh, gH / 2),
      H3(cr, gH / 2),
    ]), { hem: false, top: true, cap: 0 })
    const bandT = tube(proj([H3(yTop, gW / 2), H3(bandY, waistOut(bandY))]), { cap: 0 })
    const zF = bh + 1.4, zB = glute - bh - 1.4
    const loopsF = kulot ? [] : [-1, 1].flatMap((s) => [s * gW * 0.34, s * gW * 0.1])
    const loopsB = kulot ? [] : [-gW * 0.36, 0, gW * 0.36]
    const pkEnd = waistOut(yw + 12) - 1 // ujung saku di sisi pinggul

    pantDefs = (
      <>
        {/* satu gradasi vertikal untuk pinggang sampai ujung kaki */}
        <linearGradient id={id('pw')} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={yTop} y2={hy}>
          <stop offset="0" stopColor="#fff" stopOpacity=".09" />
          <stop offset=".5" stopColor="#000" stopOpacity=".05" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </linearGradient>
        {/* garis lipatan kaki memudar di pangkal, agar menyatu dengan pinggul */}
        <linearGradient id={id('pfade')} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={cr} y2={cr + 14}>
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={id('pmask')} maskUnits="userSpaceOnUse" x="-80" y="0" width="160" height={H + 20}>
          <rect x="-80" y="0" width="160" height={H + 20} fill={ref('pfade')} />
        </mask>
      </>
    )

    const seamPts = (s: number): P[] => [[s * gW / 2, yTop], [s * waistOut(yw), yw], [s * (gH / 2 - 0.2), yh]]
    pantsHip = (
      <g>
        {cloth(hipT, bot.c, col, 1.4, ref('pw'))}
        <path d={bandT.d} fill="rgba(0,0,0,.14)" />
        {/* jahitan sisi: terlihat jelas dari samping */}
        <g opacity=".6" transform={gf(0)}>
          {[-1, 1].map((s) => (
            <g key={s}>{stitchLines([openCurve(seamPts(s))], thread, jeans ? 0.9 : 0.5)}</g>
          ))}
        </g>
        <g transform={gf(zF)} opacity={front}>
          {loopsF.map((x) => loop(x, yTop - 0.2, bandH + 1.6))}
          <circle cx={kulot ? 0 : -gW * 0.06} cy={yTop + bandH / 2} r=".95" fill={rivet} stroke={crease} strokeWidth=".3" />
          {stitchLines([`M${-waistOut(bandY) + 0.6},${bandY}Q0,${bandY + 0.5} ${waistOut(bandY) - 0.6},${bandY}`], thread, 0.55)}
          {/* kancing tarik dan lipatan tengah */}
          {!kulot && stitchLines([`M-2.1,${bandY}L-2.1,${yh + 1}Q-2.1,${yh + 6.5} 0.4,${yh + 7}`], thread, 0.8)}
          <path d={`M0.5,${bandY}L0.5,${yh + 7}`} fill="none" stroke={crease} strokeWidth=".4" />
          {!kulot && [-1, 1].map((s) => (
            <g key={s}>
              <path d={`M${s * gW * 0.3},${bandY}Q${s * gW * 0.42},${bandY + 8} ${s * pkEnd},${yw + 12}`} fill="none" stroke={crease} strokeWidth=".55" strokeLinecap="round" />
              {jeans && (
                <>
                  {stitchLines([`M${s * (gW * 0.3 - 0.9)},${bandY + 0.4}Q${s * (gW * 0.41 - 0.9)},${bandY + 8} ${s * (pkEnd - 0.9)},${yw + 11}`], thread, 0.9)}
                  <circle cx={s * gW * 0.3} cy={bandY + 0.8} r=".5" fill={rivet} />
                  <circle cx={s * pkEnd} cy={yw + 12} r=".5" fill={rivet} />
                </>
              )}
            </g>
          ))}
          {jeans && stitchLines([`M${-gW * 0.24},${bandY + 2.6}L${-gW * 0.24},${bandY + 6.6}L${-gW * 0.35},${bandY + 6.6}L${-gW * 0.35},${bandY + 3.8}`], thread, 0.8)}
          {kulot && fabricLines([-1, 1].flatMap((s) => [
            `M${s * gW * 0.16},${bandY}Q${s * gW * 0.2},${bandY + 15} ${s * gW * 0.13},${bandY + 30}`,
            `M${s * gW * 0.3},${bandY}Q${s * gW * 0.35},${bandY + 13} ${s * gW * 0.31},${bandY + 28}`,
          ]), 0.26, 0.9)}
        </g>
        <g transform={gf(zB)} opacity={back}>
          {loopsB.map((x) => loop(x, yTop - 0.2, bandH + 1.6))}
          <path d={`M0,${bandY}L0,${cr}`} fill="none" stroke={crease} strokeWidth=".45" />
          {jeans && stitchLines([`M${-gW * 0.47},${bandY + 1}L0,${bandY + 8.5}L${gW * 0.47},${bandY + 1}`], thread, 0.9)}
          {chino && fabricLines([-1, 1].map((s) => `M${s * gW * 0.18},${bandY}L${s * gW * 0.17},${bandY + 8}`), 0.3, 0.6)}
          {!kulot && [-1, 1].map((s) => (
            <g key={s}>
              {jeans ? (
                <>
                  <path d={`M${s * 3.2},${yh - 9}L${s * gH * 0.31},${yh - 9}L${s * gH * 0.3},${yh + 1}L${s * gH * 0.17},${yh + 4.5}L${s * 3.4},${yh + 1}Z`} fill="rgba(0,0,0,.05)" stroke={crease} strokeWidth=".5" strokeLinejoin="round" />
                  {stitchLines([`M${s * 5},${yh - 6.5}Q${s * gH * 0.17},${yh - 1} ${s * gH * 0.28},${yh - 6.5}`], thread, 0.95)}
                </>
              ) : (
                <>
                  <path d={`M${s * 4},${yh - 5}L${s * gH * 0.28},${yh - 5.6}`} fill="none" stroke={crease} strokeWidth=".6" strokeLinecap="round" />
                  <circle cx={s * gH * 0.16} cy={yh - 5.3} r=".6" fill="rgba(255,255,255,.5)" stroke={crease} strokeWidth=".3" />
                </>
              )}
            </g>
          ))}
        </g>
      </g>
    )

    pantLeg = (s: number) => {
      // kaki mulai sedikit di atas selangkangan, tersembunyi di bawah ujung pinggul
      const ys_ = Array.from({ length: 16 }, (_, i) => sy(cr - 2, hy, i / 15))
      const rows = ys_.map((y): R => {
        const o = outer(y), n = inner(y), a = (o - n) / 2
        const b = legB(y), z = legZ(y)
        // Dua kaki berdampingan punya siluet lebih lebar daripada satu elips pinggul saat
        // manekin diputar miring. Di dekat selangkangan, pusat kaki digeser sehingga
        // siluet gabungan kedua kaki SAMA dengan siluet pinggul di sudut putar mana pun.
        // Ini yang menghilangkan undakan di sambungan pinggul-kaki.
        const xt = (o + n) / 2
        const xs = Math.abs(C) < 1e-3 ? 0 : (Math.hypot(o * C, b * S) - Math.hypot(a * C, b * S)) / Math.abs(C)
        const wv = 1 - sm((y - cr) / 16) // 1 di selangkangan, 0 di bawahnya
        return [s * (xt + (xs - xt) * wv), y, a, b, z]
      })
      const legT = tube(proj(rows), { cap: 0.02 })
      // tepi dalam kaki (sisi yang saling bertemu dari depan) dibuat lebih tipis
      const innerI = s > 0 ? 0 : 1
      const innerW = 1.4 - 0.7 * Math.abs(C)
      const ctr = (y: number) => (outer(y) + inner(y)) / 2
      const half = (y: number) => (outer(y) - inner(y)) / 2
      const X = (y: number, k: number) => +(s * (ctr(y) + k * half(y))).toFixed(2)
      const arc = (y: number, k0: number, k1: number, sag: number) => `M${X(y, k0)},${y}Q${X((y + y) / 2, (k0 + k1) / 2)},${y + sag} ${X(y, k1)},${y}`
      const yk = 0.715 * H
      const yT = 0.62 * H
      const zT = legZ(yT) + legB(yT) + 1, zK = legZ(yk) + legB(yk) + 1, zH = legZ(hy) + legB(hy) + 1
      const bT = legZ(yT) - legB(yT) - 1, bK = legZ(yk) - legB(yk) - 1, bH = legZ(hy) - legB(hy) - 1
      const okY = (y: number) => y < hy - 5

      const thigh = [[2, 2, 9, 8, 17, 18], [7, 7, 14, 14, 23, 25]]
        .filter((t) => okY(cr + t[5]))
        .map((t) => `M${X(cr + t[0], -0.7)},${cr + t[1]}Q${X(cr + t[2], -0.1)},${cr + t[3]} ${X(cr + t[4], 0.6)},${cr + t[5]}`)
      const knee = yk < hy - 3 ? [arc(yk, -0.75, 0.75, 1.8), arc(yk + 3.6, -0.7, 0.7, 1.4), arc(yk - 3.8, -0.6, 0.6, 1.2)] : []
      const kneeBack = yk < hy - 3 ? [arc(yk - 2, -0.6, 0.6, -1.3), arc(yk, -0.7, 0.7, -1.7), arc(yk + 2.6, -0.5, 0.5, -1.2)] : []
      const hemArcs = kulot ? [] : [arc(hy - 4, -0.85, 0.85, 1.4), arc(hy - 7, -0.8, 0.8, 1.1)]
      const pts = (k: number, wob: number): P[] => Array.from({ length: 6 }, (_, i) => {
        const y = sy(yh + 6, hy - 1, i / 5)
        return [X(y, k + wob * Math.sin(i * 1.3 + k * 5)), y]
      })
      const crease1 = chino ? [openCurve(Array.from({ length: 5 }, (_, i): P => {
        const y = sy(yh + 8, hy - 1, i / 4)
        return [X(y, 0.05), y]
      }))] : []
      const drapes = kulot ? [-0.55, 0.15, 0.65].map((k) => openCurve(pts(k, 0.08))) : []
      const seam = openCurve(Array.from({ length: 6 }, (_, i): P => {
        const y = sy(yh + 2, hy, i / 5)
        return [X(y, 0.97), y]
      }))
      const hemStitch = [`M${X(hy, -0.9)},${hy - 1.6}L${X(hy, 0.9)},${hy - 1.6}`, ...(jeans ? [`M${X(hy, -0.9)},${hy - 2.6}L${X(hy, 0.9)},${hy - 2.6}`] : [])]
      const zMid = legZ(0.7 * H)

      return (
        <g key={'pl' + s}>
          <g filter={`url(#${id('dsP')})`}>
            <path d={legT.d} fill={bot.c} />
            <g fill="none" stroke={col} strokeLinecap="round" strokeLinejoin="round">
              <path d={legT.sides[1 - innerI]} strokeWidth={1.4} />
              <path d={legT.sides[innerI]} strokeWidth={innerW} />
              <path d={legT.sides[2]} strokeWidth={1.4} />
            </g>
          </g>
          {/* bayangan lipatan horizontal memudar di pangkal kaki */}
          <path d={legT.d} fill={ref('fabP')} mask={`url(#${id('pmask')})`} />
          {/* gradasi vertikal yang sama dengan pinggul */}
          <path d={legT.d} fill={ref('pw')} />
          <g opacity=".65" transform={gf(zMid)}>
            {stitchLines([seam], thread, jeans ? 0.9 : 0.45)}
          </g>
          <g opacity={front}>
            <g transform={gf(zT)}>
              {fabricLines(thigh, jeans ? 0.14 : 0.09, 0.7)}
              {fabricLines(crease1, 0.1, 0.5)}
              {fabricLines(drapes, 0.2, 1)}
            </g>
            <g transform={gf(zK)}>{fabricLines(knee, jeans ? 0.16 : 0.1, 0.6)}</g>
            <g transform={gf(zH)}>
              {fabricLines(hemArcs, 0.12, 0.6)}
              {stitchLines(hemStitch, thread, jeans ? 0.95 : 0.55)}
            </g>
          </g>
          <g opacity={back}>
            <g transform={gf(bK)}>{fabricLines(kneeBack, jeans ? 0.16 : 0.1, 0.6)}</g>
            <g transform={gf(bT)}>{fabricLines(kulot ? drapes : [], 0.2, 1)}</g>
            <g transform={gf(bH)}>
              {fabricLines(hemArcs, 0.12, 0.6)}
              {stitchLines(hemStitch, thread, jeans ? 0.95 : 0.55)}
            </g>
          </g>
        </g>
      )
    }
  }

  // ---------- Atasan ----------
  let shirt: ReactNode = null
  let sleeve: ((s: number) => ReactNode) | null = null
  let hoodEl: ReactNode = null
  if (top) {
    const col = VERDICT[evalTop(body, top, ts, tAdj).kind].color
    const kemeja = top.id === 'shirt' || /kemeja/i.test(top.n)
    const hood = top.id === 'hood' || /hood/i.test(top.n)
    const thread = 'rgba(0,0,0,.3)'
    const G = topChest(top, ts, tAdj) / 2.8
    const hy = ys + topLen(top, ts, tAdj)
    const W = Math.max(G, cw + 0.8)
    const Wt = Math.max(G * 0.98, ww + 0.8)
    const Wh = Math.max(G, bodyW(hy) + 0.8)
    const gs = Math.max(sh + 1, G * 1.03)
    const sleeveless = top.sl < 0.05
    const loose = Math.max(0, G - cw)
    const fo = Math.min(0.3, 0.1 + loose * 0.016) // makin longgar, makin banyak lipatan
    const ease = 1.6 + Math.min(10, Math.max(0, (topChest(top, ts, tAdj) - chest) * 0.1))
    const dip = hood ? 5 : f ? 8 : 6
    const G2 = (y: number, a: number): R => [0, y, a, gdep(y, a), bodyZ(y)]
    const e0 = ease / 2
    // lengan menyempit ke manset: hoodie berkerut di pergelangan, kemeja berkancing
    const taper = (t: number) => hood ? sy(e0, 0.9, sm((t - 0.7) / 0.3)) : kemeja ? sy(e0, 1.3, sm((t - 0.78) / 0.22)) : e0

    sleeve = (s: number) => {
      if (sleeveless) return null
      const k = armRows(s)
      const y0 = k[0][1] - 1.5
      const y1 = k[0][1] + top.sl * (yWr - k[0][1])
      const N = 10
      const rows = Array.from({ length: N + 1 }, (_, i): R => {
        const y = y0 + ((y1 - y0) * i) / N
        const [x, a, b, z] = sampleR(k, y)
        const e = taper(i / N)
        return [x, y, a + e, b + e, z]
      })
      const pk = proj(rows)
      const [lx, ly, lw] = pk[N]
      const long = y1 > yE + 6
      let elbow: ReactNode = null
      if (long) {
        const [ex, ea, eb, ez] = sampleR(rows, yE)
        const [px, , pw] = proj([[ex, yE, ea, eb, ez]])[0]
        elbow = fabricLines([
          `M${px - pw / 2 + 1},${yE - 2.5}Q${px},${yE - 0.2} ${px + pw / 2 - 1},${yE - 2.5}`,
          `M${px - pw / 2 + 1.4},${yE + 1.2}Q${px},${yE + 3.6} ${px + pw / 2 - 1.4},${yE + 1.2}`,
          `M${px - pw / 2 + 2},${yE + 4.6}Q${px},${yE + 6.4} ${px + pw / 2 - 2},${yE + 4.6}`,
        ], fo + 0.08, 0.8)
      }
      const ribs = hood && long
        ? Array.from({ length: Math.max(3, Math.floor((lw - 1.4) / 1.3)) }, (_, i) => {
          const x = lx - lw / 2 + 0.9 + i * 1.3
          return `M${x},${ly - 4.8}L${x},${ly - 0.6}`
        })
        : []
      return (
        <g key={'sl' + s}>
          {cloth(tube(pk, { cap: 0.12 }), top.c, col, 1.2, ref('fab'), undefined, id('ds'), ref('fabV'))}
          <path d={tube(pk, { cap: 0.12 }).d} fill={ref('fabV')} />
          {elbow}
          {hood && long && (
            <>
              <path d={tube(pk.slice(-2), { cap: 0.02, hem: false }).d} fill="rgba(0,0,0,.14)" />
              {stitchLines(ribs, crease, 0.5, 0.25, 'none')}
            </>
          )}
          {kemeja && long && (
            <>
              <path d={`M${lx - lw / 2 + 0.4},${ly - 4}Q${lx},${ly - 3.2} ${lx + lw / 2 - 0.4},${ly - 4}`} fill="none" stroke={crease} strokeWidth=".5" />
              <circle cx={lx - s * lw * 0.2} cy={ly - 2.2} r=".55" fill="rgba(255,255,255,.75)" stroke={crease} strokeWidth=".3" opacity={front} />
            </>
          )}
          {!hood && stitchLines([`M${lx - lw / 2 + 0.6},${ly - 2.2}Q${lx},${ly - 1.5} ${lx + lw / 2 - 0.6},${ly - 2.2}`], thread, 0.6)}
          <path d={`M${lx - lw / 2 + 0.6},${ly - 1.3}Q${lx},${ly - 0.6} ${lx + lw / 2 - 0.6},${ly - 1.3}`} fill="none" stroke={crease} strokeWidth=".5" />
        </g>
      )
    }

    // sisi kanan dari leher ke ujung bawah; kiri adalah cerminannya
    const side: P[] = ([
      [W / 2 + 0.2, yc - 2], [W / 2, yc + 2], [Wt / 2, yw],
    ] as P[]).filter((p) => p[1] < hy - 3)
    const rows: R[] = [
      G2(ys - 2.8, nh * 1.15),
      G2(ys - 0.2, gs * 0.3),
      sleeveless ? G2(ys + 4, gs / 2 - 3.4) : G2(ys + 4.6, gs / 2),
      ...(sleeveless ? [G2(yc - 3, W / 2 - 1)] : []),
      ...side.map(([a, y]) => G2(y, a)),
      G2(hy - 0.4, Wh / 2 - 0.6),
    ]
    const pr = proj(rows)
    const hemCap = 1.4 / Math.max(1, pr[pr.length - 1][2])
    const bodyD = outline(pr, hemCap)

    // tudung hoodie: menumpuk di belakang leher (dari depan di balik leher, dari belakang menutupi punggung)
    if (hood) {
      const hoodT = tube(proj([
        [0, ys - 6, nh * 1.5, nh * 1.4, -nh * 0.6],
        [0, ys + 0, nh * 2.5, nh * 1.6, -nh * 0.7],
        [0, ys + 7, nh * 2.9, nh * 1.7, -nh * 0.6],
        [0, ys + 13, nh * 2.3, nh * 1.4, -nh * 0.4],
      ]), { cap: 0.2 })
      hoodEl = (
        <g>
          {cloth(hoodT, top.c, col, 1.2, ref('fab'), undefined, id('ds'), ref('fabV'))}
          <path d={hoodT.d} fill="rgba(0,0,0,.1)" />
          <g transform={gf(-nh * 2.3)} opacity={back}>
            {fabricLines([`M0,${ys - 3}Q0.5,${ys + 5} 0,${ys + 12}`, `M${-nh * 1.2},${ys + 1}Q${-nh * 1.4},${ys + 7} ${-nh * 1.1},${ys + 12}`, `M${nh * 1.2},${ys + 1}Q${nh * 1.4},${ys + 7} ${nh * 1.1},${ys + 12}`], 0.28, 0.9)}
          </g>
        </g>
      )
    }

    const zN = nh * 1.2 + 1.2 // permukaan depan leher
    const zNb = -nh * 0.95 // permukaan belakang leher
    const zs = gdep(ys, gs * 0.3) + 0.4
    const zc = gdep(yc, W / 2)
    const neckCurve = `M${-nh * 1.2},${ys - 3}Q0,${ys + dip} ${nh * 1.2},${ys - 3}`
    const neckBack = `M${-nh * 1.2},${ys - 3}Q0,${ys - 0.4} ${nh * 1.2},${ys - 3}`
    const vOpen = `M${-nh * 1.2},${ys - 3}L0,${ys + 6}L${nh * 1.2},${ys - 3}Z`
    const collarW = hood ? 3.6 : 2.6
    const seamS = (s: number): P[] => [[s * (W / 2 - 0.3), yc + 2], [s * (Wt / 2 - 0.3), yw], [s * (Wh / 2 - 0.9), hy - 2]]
    const hemY = hy - 2.4
    const bandTop = hy - 5.6
    const bandT = hood ? tube(proj([G2(bandTop, Wh / 2 - 0.4), G2(hy - 0.4, Wh / 2 - 0.6)]), { cap: 0.02, hem: false }) : null
    const ribN = Math.floor((Wh - 4) / 1.5)
    const showPocket = hood && hy - 6 > yw + 22
    const showDraw = hood && ys + 25 < hy - 4

    shirt = (
      <>
        <path d={bodyD} fill={top.c} stroke={col} strokeWidth="1.4" strokeLinejoin="round" filter={`url(#${id('ds')})`} />
        <path d={bodyD} fill={ref('fab')} />
        <path d={bodyD} fill={ref('fabV')} />
        {/* jahitan sisi: terlihat dari samping */}
        <g opacity=".7" transform={gf(0)}>
          {[-1, 1].map((s) => <g key={s}>{stitchLines([openCurve(seamS(s))], thread, 0.55)}</g>)}
        </g>
        {hy > yw + 10 && (
          <>
            <g opacity={front} transform={gf(zc + 0.4)}>
              {fabricLines([-1, 1].flatMap((s) => [
                `M${s * (gs / 2 - 2)},${ys + 8}Q${s * W * 0.4},${ys + 16} ${s * W * 0.24},${yc + 14}`,
                `M${s * (W / 2 - 1)},${yc - 1}Q${s * W * 0.32},${yc + 6} ${s * W * 0.2},${yc + 13}`,
                `M${s * Wt * 0.42},${yw - 5}Q${s * Wt * 0.3},${yw + 2} ${s * Wt * 0.36},${yw + 9}`,
                `M${s * Wh * 0.22},${hy - 12}Q${s * Wh * 0.25},${hy - 6} ${s * Wh * 0.2},${hy - 2}`,
              ]), fo, 0.8)}
              {fabricLines([`M${-Wh * 0.3},${hy - 4}Q0,${hy - 2.2} ${Wh * 0.3},${hy - 4}`, `M${-Wt * 0.36},${yw + 2}Q0,${yw + 5} ${Wt * 0.36},${yw + 2}`], fo * 0.9, 0.7)}
              {fabricLines([-1, 1].map((s) => `M${s * gs * 0.2},${ys + 3}Q${s * gs * 0.34},${ys + 7} ${s * gs * 0.4},${ys + 8.5}`), 0.2, 0.8, '#fff')}
              {!hood && stitchLines([`M${-Wh / 2 + 1.2},${hemY}Q0,${hemY + 1.1} ${Wh / 2 - 1.2},${hemY}`], thread, 0.6)}
            </g>
            <g opacity={back} transform={gf(-(zc + 0.4))}>
              {fabricLines([-1, 1].flatMap((s) => [
                `M${s * (gs / 2 - 2)},${ys + 8}Q${s * W * 0.38},${ys + 16} ${s * W * 0.2},${yc + 12}`,
                `M${s * (W / 2 - 1)},${yc + 2}Q${s * W * 0.3},${yc + 9} ${s * W * 0.16},${yw - 4}`,
              ]), fo, 0.8)}
              {fabricLines([`M${-Wh * 0.3},${hy - 4}Q0,${hy - 2.2} ${Wh * 0.3},${hy - 4}`, `M${-Wt * 0.36},${yw + 2}Q0,${yw + 5} ${Wt * 0.36},${yw + 2}`], fo * 0.9, 0.7)}
              {fabricLines([-1, 1].map((s) => `M${s * gs * 0.2},${ys + 3}Q${s * gs * 0.34},${ys + 7} ${s * gs * 0.4},${ys + 8.5}`), 0.2, 0.8, '#fff')}
              {!hood && stitchLines([`M${-Wh / 2 + 1.2},${hemY}Q0,${hemY + 1.1} ${Wh / 2 - 1.2},${hemY}`], thread, 0.6)}
            </g>
          </>
        )}
        {/* ribbing pinggang hoodie */}
        {bandT && (
          <>
            <path d={bandT.d} fill="rgba(0,0,0,.14)" />
            <g opacity={front} transform={gf(zc + 0.5)}>
              {stitchLines(Array.from({ length: ribN }, (_, i) => {
                const x = -Wh / 2 + 2 + i * 1.5
                return `M${x},${bandTop + 0.8}L${x},${hy - 1.2}`
              }), crease, 0.45, 0.25, 'none')}
              {stitchLines([`M${-Wh / 2 + 1},${bandTop}Q0,${bandTop + 0.8} ${Wh / 2 - 1},${bandTop}`], crease, 0.6, 0.35, 'none')}
            </g>
            <g opacity={back} transform={gf(-(zc + 0.5))}>
              {stitchLines(Array.from({ length: ribN }, (_, i) => {
                const x = -Wh / 2 + 2 + i * 1.5
                return `M${x},${bandTop + 0.8}L${x},${hy - 1.2}`
              }), crease, 0.45, 0.25, 'none')}
            </g>
          </>
        )}
        {kemeja ? (
          <>
            <g opacity={front} transform={gf(zN)}>
              <path d={vOpen} fill={ref('sk')} />
              <path d={poly([[-nh * 1.2, ys - 3.6], [-nh * 2.5, ys + 3.2], [-nh * 0.3, ys + 6.4], [0, ys + 6]])} fill={top.c} stroke={crease} strokeWidth=".6" strokeLinejoin="round" />
              <path d={poly([[nh * 1.2, ys - 3.6], [nh * 2.5, ys + 3.2], [nh * 0.3, ys + 6.4], [0, ys + 6]])} fill={top.c} stroke={crease} strokeWidth=".6" strokeLinejoin="round" />
              {stitchLines([`M${-nh * 2.2},${ys + 2.9}L${-nh * 0.35},${ys + 5.8}`, `M${nh * 2.2},${ys + 2.9}L${nh * 0.35},${ys + 5.8}`], thread, 0.5, 0.3)}
            </g>
            <g opacity={front} transform={gf(zs)}>
              <line x1="0" x2="0" y1={ys + 6.4} y2={hy} stroke={crease} strokeWidth=".6" />
              {stitchLines([`M-1.7,${ys + 6.6}L-1.7,${hy}`, `M1.7,${ys + 6.6}L1.7,${hy}`], thread, 0.45, 0.3)}
              {Array.from({ length: 5 }, (_, i) => {
                const by = ys + 10 + ((hy - ys - 13) * i) / 4
                return by < hy - 2 ? <circle key={i} cx="0" cy={by} r=".6" fill="rgba(255,255,255,.75)" stroke={crease} strokeWidth=".3" /> : null
              })}
            </g>
            {/* saku dada kiri pemakai (kanan layar) */}
            {hy > yc + 20 && (
              <g opacity={front} transform={gf(zc + 0.5)}>
                <path d={`M${W * 0.12},${yc + 2}L${W * 0.3},${yc + 2}L${W * 0.3},${yc + 10.5}L${W * 0.21},${yc + 12.8}L${W * 0.12},${yc + 10.5}Z`} fill="rgba(0,0,0,.05)" stroke={crease} strokeWidth=".5" strokeLinejoin="round" />
                {stitchLines([`M${W * 0.125},${yc + 3.4}L${W * 0.295},${yc + 3.4}`], thread, 0.5, 0.3)}
              </g>
            )}
            <g opacity={back} transform={gf(zNb)} fill="none" strokeLinecap="round">
              <path d={neckBack} stroke={top.c} strokeWidth="2.8" />
              <path d={neckBack} stroke="rgba(0,0,0,.2)" strokeWidth="2.8" />
            </g>
            <g opacity={back} transform={gf(-zs)} fill="none" strokeLinecap="round">
              <path d={`M${-gs * 0.4},${ys + 9}Q0,${ys + 11.5} ${gs * 0.4},${ys + 9}`} stroke={crease} strokeWidth=".5" />
              <line x1="0" x2="0" y1={ys + 11} y2={hy} stroke={crease} strokeWidth=".5" />
              {fabricLines([`M${-gs * 0.1},${ys + 11.5}L${-gs * 0.1},${ys + 24}`, `M${gs * 0.1},${ys + 11.5}L${gs * 0.1},${ys + 24}`], 0.22, 0.8)}
            </g>
          </>
        ) : (
          <>
            <g opacity={front} transform={gf(zN)}>
              <path d={`${neckCurve}Z`} fill={ref('sk')} />
              <path d={neckCurve} fill="none" stroke={top.c} strokeWidth={collarW} strokeLinecap="round" />
              <path d={neckCurve} fill="none" stroke="rgba(0,0,0,.2)" strokeWidth={collarW} strokeLinecap="round" />
              {stitchLines([neckCurve], crease, 0.55, 0.3)}
              {showDraw && [-1, 1].map((s) => (
                <g key={s}>
                  <path d={`M${s * nh * 0.8},${ys + 5}Q${s * nh * 1.0},${ys + 14} ${s * nh * 0.85},${ys + 25}`} fill="none" stroke="#EEF1F2" strokeWidth=".85" strokeLinecap="round" />
                  <circle cx={s * nh * 0.85} cy={ys + 25.4} r=".7" fill="#C9CFD2" stroke={crease} strokeWidth=".25" />
                </g>
              ))}
            </g>
            <g opacity={back} transform={gf(zNb)} fill="none" strokeLinecap="round">
              <path d={neckBack} stroke={top.c} strokeWidth={collarW} />
              <path d={neckBack} stroke="rgba(0,0,0,.2)" strokeWidth={collarW} />
            </g>
            {/* saku kanguru hoodie */}
            {showPocket && (
              <g opacity={front} transform={gf(zc + 0.6)}>
                <path d={`M${-Wt * 0.3},${yw + 3}L${Wt * 0.3},${yw + 3}L${Wt * 0.4},${hy - 6}L${-Wt * 0.4},${hy - 6}Z`} fill="rgba(0,0,0,.07)" stroke={crease} strokeWidth=".5" strokeLinejoin="round" />
                {stitchLines([-1, 1].map((s) => `M${s * Wt * 0.31},${yw + 4.5}Q${s * Wt * 0.36},${yw + 10} ${s * Wt * 0.37},${yw + 17}`), thread, 0.7, 0.4, 'none')}
              </g>
            )}
          </>
        )}
      </>
    )
  }

  // ---------- Perakitan per sisi ----------
  const armUnit = (s: number) => (
    <g key={'arm' + s}>
      {part(outline(proj(armRows(s))))}
      {hand(s)}
      {sleeve?.(s)}
    </g>
  )
  // Kulit kaki dan pakaian kaki dipisah supaya urutan gambarnya bisa diatur:
  // kulit kaki sisi dekat harus digambar SEBELUM celana pinggul, kalau tidak ujung atasnya
  // yang membulat muncul menimpa celana dan terlihat seperti lubang saat tampak samping.
  const legSkin = (s: number) => {
    const l = legAt(s, 0.72 * H)
    return (
      <g key={'leg' + s}>
        {part(outline(proj(legSkinRows(s, nearSide(s) ? yr + 4 : yh - 3))))}
        <g {...detail} opacity={0.5 * front} transform={gf(l.z + l.b)}>
          <path d={`M${s * (l.cx - l.a * 0.5)},${0.678 * H}Q${s * l.cx},${0.688 * H} ${s * (l.cx + l.a * 0.5)},${0.678 * H}`} />
        </g>
        <g {...detail} opacity={0.5 * back} transform={gf(l.z - l.b)}>
          <path d={`M${s * (l.cx - l.a * 0.55)},${0.7 * H}Q${s * l.cx},${0.712 * H} ${s * (l.cx + l.a * 0.55)},${0.7 * H}`} />
        </g>
        {foot(s)}
      </g>
    )
  }
  const legCloth = (s: number) =>
    bot ? pantLeg?.(s) : cloth(trunksLeg(s), INNER, INNER_LINE, 0.6, undefined, 'tr' + s)
  const legUnit = (s: number) => (
    <g key={'lu' + s}>
      {legSkin(s)}
      {legCloth(s)}
    </g>
  )
  const far = [-1, 1].filter((s) => !nearSide(s))
  const near = [-1, 1].filter(nearSide)

  // ---------- Panggung putar ----------
  const R0 = 46, RY = 5.2
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (i * 7.5) * RAD + th
    const z = Math.cos(a)
    return { i, x: R0 * Math.sin(a), y: H + RY * z, z }
  })

  return (
    <svg viewBox="-80 -6 160 236" role="img" aria-label={`Manekin ${f ? 'perempuan' : 'laki-laki'} dengan pakaian pilihan, tampak ${C > 0.7 ? 'depan' : C < -0.7 ? 'belakang' : 'samping'}`}>
      <defs>
        <linearGradient id={id('sk')} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: 'var(--body, #EBCDB4)' }} />
          <stop offset=".45" style={{ stopColor: 'var(--body-hi, #F7E4D3)' }} />
          <stop offset="1" style={{ stopColor: 'var(--body, #EBCDB4)' }} />
        </linearGradient>
        {/* tepi lebih gelap agar bentuk terasa bulat */}
        <linearGradient id={id('rim')} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: 'var(--body-shade, rgba(120,85,65,.38))' }} stopOpacity=".55" />
          <stop offset=".24" stopColor="#000" stopOpacity="0" />
          <stop offset=".76" stopColor="#000" stopOpacity="0" />
          <stop offset="1" style={{ stopColor: 'var(--body-shade, rgba(120,85,65,.38))' }} stopOpacity=".55" />
        </linearGradient>
        {/* Gradasi horizontal atasan: bayangan di tepi, highlight lembut di tengah */}
        <linearGradient id={id('fab')} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".26" />
          <stop offset=".16" stopColor="#000" stopOpacity=".08" />
          <stop offset=".38" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".52" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".7" stopColor="#000" stopOpacity=".04" />
          <stop offset=".86" stopColor="#000" stopOpacity=".13" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        {/* Gradasi vertikal atasan: terang di bahu, menggelap ke ujung bawah */}
        <linearGradient id={id('fabV')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".13" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".02" />
          <stop offset="1" stopColor="#000" stopOpacity=".17" />
        </linearGradient>
        {/* Gradasi horizontal celana: satu sorotan lembut di tengah kaki, tepi sedikit lebih gelap.
            Sengaja hanya satu "pita" per kaki supaya kaki terbaca sebagai satu tabung utuh. */}
        <linearGradient id={id('fabP')} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".2" />
          <stop offset=".28" stopColor="#000" stopOpacity=".05" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".72" stopColor="#000" stopOpacity=".05" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </linearGradient>
        <filter id={id('soft')} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation=".35" />
        </filter>
        {/* Bayangan jatuh lembut di bawah atasan dan celana, agar tidak terasa menempel datar */}
        <filter id={id('ds')} x="-12%" y="-8%" width="124%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="blur" />
          <feOffset dx="0" dy="1.8" result="off" />
          <feFlood floodColor="#0d1f2a" floodOpacity=".18" result="col" />
          <feComposite in="col" in2="off" operator="in" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={id('dsP')} x="-12%" y="-8%" width="124%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="blur" />
          <feOffset dx="0" dy="1.4" result="off" />
          <feFlood floodColor="#0d1a2a" floodOpacity=".16" result="col" />
          <feComposite in="col" in2="off" operator="in" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id={id('hair')}>
          <rect x={hairClip.x} y={-10} width={Math.max(0, hairClip.w)} height={hh + 20} />
        </clipPath>
        {pantDefs}
      </defs>
      <g transform={`translate(0,${205 - H})`}>
        {/* lantai: bayangan, cincin putar, dan penanda arah depan */}
        <ellipse cx="0" cy={H} rx="44" ry="3.2" fill="#000" opacity=".1" />
        <ellipse cx="0" cy={H} rx={R0} ry={RY} fill="none" stroke="var(--body-line, #C9BFB4)" strokeWidth=".35" opacity=".7" />
        {ticks.map((t) => (
          <circle
            key={t.i}
            cx={t.x} cy={t.y}
            r={t.i === 0 ? 1.1 : 0.45}
            fill={t.i === 0 ? 'var(--marker, #1E4E5F)' : 'var(--body-line, #C9BFB4)'}
            opacity={t.i === 0 ? 1 : 0.3 + 0.5 * Math.max(0, t.z)}
          />
        ))}
        {[50, 100, 150, 200].filter((m) => m < H + 30).map((m) => (
          <g key={m} opacity=".7">
            <line x1="-76" x2="-68" y1={H - m} y2={H - m} stroke="var(--body-line, #C9BFB4)" strokeWidth=".6" />
            <text x="-76" y={H - m - 2} fontSize="4.5" fill="var(--body-line, #C9BFB4)">{m} cm</text>
          </g>
        ))}

        {longHair && <g opacity={longBehind}>{longHair}</g>}

        {/* sisi yang jauh dari penonton digambar lebih dulu */}
        {far.map(legUnit)}
        {far.map(armUnit)}

        {part(torso)}
        {hoodEl && <g opacity={longBehind}>{hoodEl}</g>}
        <path d={neck} fill={ref('sk')} />
        <ellipse cx={(1.5 * S).toFixed(2)} cy={hh + 0.5} rx={nh * 0.95} ry="2.6" fill="#000" opacity=".08" />
        {anatomyFront}
        {neckLinesF}
        {anatomyBackUp}
        {anatomyBackLow}

        {/* telinga: hanya yang menghadap penonton */}
        {[-1, 1].filter((s) => -s * S > -0.35).map((s) => (
          <ellipse key={'e' + s} {...skin} cx={s * hx * C} cy={0.5 * hh} rx={1.4 - Math.abs(S) * 0.3} ry="2.6" />
        ))}
        <g transform={`scale(${kHead.toFixed(4)} 1)`}>
          <path {...skin} d={headPath} />
          <path d={headPath} fill={ref('rim')} />
        </g>
        {nose}
        {face}
        <g transform={`scale(${kHead.toFixed(4)} 1)`}>
          <path d={hairCap} fill={HAIR} />
        </g>
        {/* rambut bagian belakang kepala: sebagian saat menoleh, penuh saat membelakangi */}
        <g transform={`scale(${kHead.toFixed(4)} 1)`}>
          <g clipPath={`url(#${id('hair')})`} opacity={hairSide * (1 - back)}>
            <path d={headPath} fill={HAIR} transform="scale(1.02 1.01) translate(0 -.4)" />
          </g>
          <path d={headPath} fill={HAIR} opacity={back} transform="scale(1.02 1.01) translate(0 -.4)" />
        </g>
        <path d={`M${-0.5 * hx * kHead},${0.12 * hh}Q0,-0.8 ${0.5 * hx * kHead},${0.12 * hh}`} fill="none" stroke="#fff" strokeWidth=".8" strokeLinecap="round" opacity=".12" />

        {near.map(legSkin)}

        {trunksHip && cloth(trunksHip, INNER, INNER_LINE, 0.6)}
        {bandeau && cloth(bandeau, INNER, INNER_LINE, 0.6)}
        {pantsHip}

        {near.map(legCloth)}
        {shirt}
        {hoodEl && <g opacity={longOver}>{hoodEl}</g>}
        {near.map(armUnit)}

        {longHair && <g opacity={longOver}>{longHair}</g>}
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ *
 *  Pemutar: geser untuk memutar, tombol sudut cepat, putar otomatis.
 *  Dipisah dari kartu manekin lewat useMannequinView(), supaya tombol
 *  Depan/Kanan/Belakang/Kiri bisa ditaruh di kartu lain (mis. kartu
 *  pengaturan pakaian) sementara manekinnya tetap di kartu sendiri.
 * ------------------------------------------------------------------ */

const VIEWS: { label: string; deg: number }[] = [
  { label: 'Depan', deg: 0 },
  { label: 'Kanan', deg: 90 },
  { label: 'Belakang', deg: 180 },
  { label: 'Kiri', deg: 270 },
]

const norm = (a: number) => ((a % 360) + 360) % 360
const gap = (a: number, b: number) => Math.abs(((norm(a) - b + 540) % 360) - 180)

export interface MannequinView {
  angle: number
  auto: boolean
  goTo: (deg: number) => void
  toggleAuto: () => void
  bind: {
    role: 'group'
    tabIndex: number
    'aria-label': string
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => void
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => void
    onPointerUp: () => void
    onPointerCancel: () => void
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void
  }
}

/** State dan logika putar manekin, lepas dari tampilannya. */
function useMannequinView(): MannequinView {
  const [angle, setAngle] = useState(0)
  const [auto, setAuto] = useState(false)
  const target = useRef(0)
  const cur = useRef(0)
  const drag = useRef<{ x: number; a: number } | null>(null)
  const reduce = useRef(false)

  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(48, now - last)
      last = now
      if (!drag.current) {
        if (auto && !reduce.current) target.current += dt * 0.03
        const diff = target.current - cur.current
        if (Math.abs(diff) > 0.02) {
          cur.current += reduce.current ? diff : diff * (1 - Math.exp(-dt / 90))
          setAngle(cur.current)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [auto])

  const goTo = (deg: number) => {
    setAuto(false)
    const delta = ((deg - norm(target.current) + 540) % 360) - 180
    target.current += delta
  }
  const toggleAuto = () => setAuto((a) => !a)

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, a: cur.current }
    setAuto(false)
  }
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const a = drag.current.a + (e.clientX - drag.current.x) * 0.8
    cur.current = target.current = a
    setAngle(a)
  }
  const onPointerUp = () => { drag.current = null }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { setAuto(false); target.current -= 15; e.preventDefault() }
    else if (e.key === 'ArrowRight') { setAuto(false); target.current += 15; e.preventDefault() }
    else if (e.key === 'Home') { goTo(0); e.preventDefault() }
  }

  return {
    angle, auto, goTo, toggleAuto,
    bind: {
      role: 'group',
      tabIndex: 0,
      'aria-label': 'Manekin 360 derajat. Geser ke kiri atau kanan, atau gunakan tombol panah, untuk memutar.',
      onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown,
    },
  }
}

/**
 * Baris tombol Depan/Kanan/Belakang/Kiri + putar otomatis.
 * Taruh di mana saja (kartu manekin, kartu pengaturan pakaian, dsb)
 * dengan `view` dari useMannequinView() yang sama yang dioper ke
 * <Mannequin controller={view} controls={false} />.
 */
export function MannequinViewControls({ view, className = '' }: { view: MannequinView; className?: string }) {
  return (
    <div className={`inline-flex max-w-full items-center gap-0.5 whitespace-nowrap rounded-full bg-white/85 p-1 shadow-sm ring-1 ring-black/5 backdrop-blur ${className}`}>
      {VIEWS.map((v) => {
        const on = gap(view.angle, v.deg) < 20
        return (
          <button
            key={v.deg}
            type="button"
            onClick={() => view.goTo(v.deg)}
            aria-pressed={on}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              on ? 'bg-[#1E4E5F] text-white' : 'text-[#1E4E5F]/70 hover:bg-[#1E4E5F]/10'
            }`}
          >
            {v.label}
          </button>
        )
      })}
      <button
        type="button"
        onClick={view.toggleAuto}
        aria-pressed={view.auto}
        aria-label={view.auto ? 'Hentikan putar otomatis' : 'Putar otomatis'}
        className={`ml-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors ${
          view.auto ? 'bg-[#1E4E5F] text-white' : 'text-[#1E4E5F]/70 hover:bg-[#1E4E5F]/10'
        }`}
      >
        {view.auto ? (
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" rx="1" /><rect x="9.5" y="3" width="3" height="10" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.2 8A5.2 5.2 0 1 1 11.4 4" /><path d="M11.8 1.6 11.6 4.4 8.9 4.2" /></svg>
        )}
      </button>
    </div>
  )
}

export default function Mannequin(
  props: Props & { className?: string; controls?: boolean; badge?: ReactNode; controller?: MannequinView },
) {
  const { className = '', controls = true, badge, controller, ...rest } = props
  const own = useMannequinView()
  const view = controller ?? own
  const showInline = controls && !controller

  return (
    <div className={`relative flex h-full w-full flex-col ${className}`}>
      {/* Tombol putar berada di alur normal (bukan absolute), jadi tidak bisa tertimpa elemen lain */}
      {showInline && (
        <div className="flex shrink-0 justify-center pb-2">
          <MannequinViewControls view={view} />
        </div>
      )}

      <div
        {...view.bind}
        className="min-h-0 flex-1 cursor-grab touch-pan-y select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E5F]/50 active:cursor-grabbing"
      >
        <MannequinFigure {...rest} angle={view.angle} />
      </div>

      {badge && <div className="mt-3 flex shrink-0 justify-center">{badge}</div>}
    </div>
  )
}