export type Gender = 'f' | 'm'
export type Kind = 'small' | 'snug' | 'fit' | 'loose' | 'big'

export interface Body {
  g: Gender
  h: number
  w: number
  chest: number
  waist: number
  hip: number
}
export interface Top {
  id: string; n: string; d: string
  ease: number; len: number; sl: number; c: string
}
export interface Bottom {
  id: string; n: string; d: string
  ease: number; hem: number; len: number; c: string
}

export const TOPS: Top[] = [
  { id: 'tee', n: 'Kaos basic', d: 'Potongan regular', ease: 6, len: 66, sl: 0.4, c: '#2F4B63' },
  { id: 'shirt', n: 'Kemeja panjang', d: 'Potongan rapi', ease: 10, len: 72, sl: 1, c: '#E8ECEF' },
  { id: 'hood', n: 'Hoodie oversized', d: 'Sengaja longgar', ease: 24, len: 68, sl: 1, c: '#74887A' },
]
export const BOTTOMS: Bottom[] = [
  { id: 'chino', n: 'Chino slim', d: 'Potongan ramping', ease: 4, hem: 17, len: 100, c: '#B9A184' },
  { id: 'jeans', n: 'Jeans lurus', d: 'Potongan lurus', ease: 10, hem: 20, len: 102, c: '#3F5C7E' },
  { id: 'kulot', n: 'Celana kulot', d: 'Lebar dan longgar', ease: 22, hem: 32, len: 92, c: '#2B3138' },
]