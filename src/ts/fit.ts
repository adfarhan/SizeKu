import type { Body, Bottom, Kind, Top } from './data'

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL']

export const VERDICT: Record<Kind, { label: string; color: string }> = {
  small: { label: 'Terlalu kecil', color: '#D64545' },
  snug: { label: 'Ketat', color: '#D9902B' },
  fit: { label: 'Pas', color: '#2F8F6B' },
  loose: { label: 'Longgar', color: '#3B7DD8' },
  big: { label: 'Kebesaran', color: '#7A5BD0' },
}

// Penyesuaian dari pengguna (cm): w = lebar/keliling, l = panjang
export interface Adj { w: number; l: number }
export const NO_ADJ: Adj = { w: 0, l: 0 }

// Tabel ukuran contoh (cm). Ganti dengan data toko asli nanti.
export const topChest = (p: Top, i: number, a: Adj = NO_ADJ) => 92 + 6 * i + p.ease + a.w
export const topLen = (p: Top, i: number, a: Adj = NO_ADJ) => p.len + 2 * i + a.l
export const botWaist = (i: number, a: Adj = NO_ADJ) => 72 + 6 * i + a.w
export const botHip = (p: Bottom, i: number, a: Adj = NO_ADJ) => botWaist(i, a) + 22 + p.ease
export const botLen = (p: Bottom, i: number, a: Adj = NO_ADJ) => p.len + 1.5 * i + a.l

const clamp = (v: number, a: number, z: number) => Math.round(Math.min(z, Math.max(a, v)))

export function autoMeasure({ g, h, w }: Pick<Body, 'g' | 'h' | 'w'>) {
  const bmi = w / (h / 100) ** 2
  const f = g === 'f'
  return {
    chest: clamp(f ? 86 + (bmi - 21) * 2.4 + (h - 165) * 0.1 : 90 + (bmi - 22) * 2.6 + (h - 175) * 0.15, 70, 140),
    waist: clamp(f ? 69 + (bmi - 21) * 2.8 : 78 + (bmi - 22) * 2.9, 55, 140),
    hip: clamp(f ? 95 + (bmi - 21) * 2.3 : 96 + (bmi - 22) * 2, 75, 150),
  }
}

export interface Dimensions {
  len: number
  chest?: number
  halfChest?: number
  waist?: number
  hip?: number
}

export interface Eval {
  kind: Kind
  detail: string
  note: string
  dims: Dimensions
}

export function evalTop(b: Body, p: Top, i: number, a: Adj = NO_ADJ): Eval {
  const chest = Math.round(topChest(p, i, a))
  const len = Math.round(topLen(p, i, a))
  const halfChest = Math.round(chest / 2)
  const d = chest - Math.max(b.chest, b.hip - 4)
  const kind: Kind = d < 0 ? 'small' : d < 6 ? 'snug' : d < 18 ? 'fit' : d < 30 ? 'loose' : 'big'
  const diffLen = Math.round(len - (0.315 * b.h + 4))

  let detail: string
  if (d < 0) {
    detail = `Lingkar dada baju ${chest} cm lebih kecil ${Math.round(-d)} cm dibanding lingkar dada tubuhmu (${b.chest} cm), sehingga akan terasa sempit atau sesak.`
  } else if (d < 6) {
    detail = `Lingkar dada baju ${chest} cm pas mendekati lingkar dada tubuhmu (${b.chest} cm) dengan selisih ${Math.round(d)} cm. Menghasilkan potongan pas badan (slim fit).`
  } else if (d < 18) {
    detail = `Lingkar dada baju ${chest} cm memberikan ruang gerak ideal ${Math.round(d)} cm dari tubuhmu (${b.chest} cm). Potongan nyaman dan proporsional untuk aktivitas sehari-hari.`
  } else if (d < 30) {
    detail = `Lingkar dada baju ${chest} cm memiliki ruang ekstra ${Math.round(d)} cm dari tubuhmu (${b.chest} cm). Menghasilkan siluet santai dan leluasa (relaxed fit).`
  } else {
    detail = `Lingkar dada baju ${chest} cm sangat besar (${Math.round(d)} cm lebih lebar dari tubuhmu ${b.chest} cm), terlihat kedodoran.`
  }

  let note: string
  if (diffLen > 10) {
    note = `Panjang baju ${len} cm cukup panjang menutupi seluruh area pinggul hingga paha atas (gaya longline / oversized).`
  } else if (diffLen < -6) {
    note = `Panjang baju ${len} cm cenderung pendek (${Math.round(-diffLen)} cm di atas standar pinggul), cocok untuk gaya semi-crop.`
  } else {
    note = `Panjang baju ${len} cm proporsional dan jatuh tepat di sekitar pinggul.`
  }

  return {
    kind,
    detail,
    note,
    dims: {
      len,
      chest,
      halfChest,
    },
  }
}

export function evalBottom(b: Body, p: Bottom, i: number, a: Adj = NO_ADJ): Eval {
  const waist = Math.round(botWaist(i, a))
  const hip = Math.round(botHip(p, i, a))
  const len = Math.round(botLen(p, i, a))
  const dw = waist - b.waist
  const dh = hip - b.hip
  const t = Math.min(dw, dh)
  const kind: Kind = t < 0 ? 'small' : t < 3 ? 'snug' : dw < 12 ? 'fit' : dw < 20 ? 'loose' : 'big'
  const diffLen = Math.round(len - (0.615 * b.h - 2))

  let detail: string
  if (dw < 0) {
    detail = `Lingkar pinggang celana ${waist} cm kurang ${Math.round(-dw)} cm dari pinggangmu (${b.waist} cm), kancing akan sulit dikaitkan atau menekan perut.`
  } else if (dw < 3) {
    detail = `Lingkar pinggang celana ${waist} cm pas melekat pada pinggangmu (${b.waist} cm, ruang gerak tipis ${Math.round(dw)} cm). Pinggul celana ${hip} cm (kelonggaran ${Math.round(dh)} cm dari pinggulmu ${b.hip} cm).`
  } else if (dw < 12) {
    detail = `Lingkar pinggang celana ${waist} cm memberikan ruang nyaman ${Math.round(dw)} cm dari pinggangmu (${b.waist} cm). Bagian pinggul celana ${hip} cm berselisih ${Math.round(dh)} cm dari pinggulmu (${b.hip} cm), nyaman untuk duduk maupun berjalan.`
  } else if (dw < 20) {
    detail = `Lingkar pinggang celana ${waist} cm longgar (+${Math.round(dw)} cm dari pinggangmu ${b.waist} cm). Pinggul ${hip} cm (+${Math.round(dh)} cm). Disarankan menggunakan ikat pinggang.`
  } else {
    detail = `Lingkar pinggang celana ${waist} cm kebesaran (+${Math.round(dw)} cm) dan pinggul ${hip} cm terlalu lebar (+${Math.round(dh)} cm).`
  }

  let note: string
  if (diffLen > 6) {
    note = `Panjang celana ${len} cm melebihi mata kaki sekitar ${Math.round(diffLen)} cm untuk tinggi badanmu (${b.h} cm), mungkin perlu ditekuk atau dipotong agar tidak menginjak lantai.`
  } else if (diffLen < -6) {
    note = `Panjang celana ${len} cm menggantung sekitar ${Math.round(-diffLen)} cm di atas mata kaki untuk tinggi badanmu (${b.h} cm) (potongan cropped / di atas mata kaki).`
  } else {
    note = `Panjang celana ${len} cm pas jatuh rapi tepat di sekitar mata kaki / sepatu untuk tinggi badanmu (${b.h} cm).`
  }

  return {
    kind,
    detail,
    note,
    dims: {
      len,
      waist,
      hip,
    },
  }
}

/** Index ukuran terbaik: pas dulu, lalu ketat, lalu longgar. -1 jika tidak ada. */
export function recommend(kinds: Kind[]): number {
  for (const k of ['fit', 'snug', 'loose'] as Kind[]) if (kinds.includes(k)) return kinds.indexOf(k)
  return -1
}