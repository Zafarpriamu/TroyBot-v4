import trackUrl from '../assets/replay26.mp3'
import spectrumUrl from '../assets/spectrum.bin?url'
import { COVERS } from './data'
import { TAU, clamp, mix, rng } from './math'

declare global {
  interface Window {
    __REPLAY_MEDIA__?: Record<string, string>
  }
}
export type Art = Record<string, HTMLImageElement | HTMLCanvasElement>
const files = import.meta.glob<string>('../assets/art/*.webp', { eager: true, import: 'default' })
export const urls: Record<string, string> = window.__REPLAY_MEDIA__ ?? {
  ...Object.fromEntries(
    Object.entries(files).map(([k, url]) => [k.split('/').pop()!.replace('.webp', ''), url]),
  ),
  soundtrack: trackUrl,
  spectrum: spectrumUrl,
}
let pending: Promise<Art> | null = null

// 24 logarithmic bands from the final mix at 30 samples/sec. Baked envelopes
// stay in sync on any seek, on a muted phone, and when rendering offline.
let spectrum = new Uint8Array()
export function amplitude(t: number, band: number) {
  if (!spectrum.length) return 0
  const pt = clamp(t * 30, 0, spectrum.length / 24 - 1.0001)
  const n = Math.floor(pt),
    i = n * 24 + clamp(Math.round(band), 0, 23)
  return mix(spectrum[i], spectrum[i + 24], pt - n) / 255
}

// A lit record with an etched runout and individually cut concentric grooves.
function makeRecord() {
  const el = document.createElement('canvas')
  el.width = el.height = 1080
  const c = el.getContext('2d')!
  c.translate(540, 540)
  c.beginPath()
  c.arc(0, 0, 538, 0, TAU)
  const shine =
    typeof c.createConicGradient === 'function'
      ? c.createConicGradient(-0.77, 0, 0)
      : c.createLinearGradient(-420, -400, 440, 520)
  const stops = [
    '#121212',
    '#2b2a2b',
    '#111112',
    '#09090a',
    '#111113',
    '#484549',
    '#111113',
    '#080809',
    '#121212',
    '#272628',
    '#111112',
    '#080809',
    '#101012',
    '#414044',
    '#161617',
    '#080809',
    '#121212',
  ]
  stops.forEach((col, i) => shine.addColorStop(i / (stops.length - 1), col))
  c.fillStyle = shine
  c.fill()
  const r = rng(26)
  for (let i = 196; i < 535; i += 2.6) {
    c.beginPath()
    c.arc(0, 0, i, 0, TAU)
    c.strokeStyle = i % 72 < 3 ? '#050505' : `rgba(0,0,0,${0.32 + r() * 0.52})`
    c.lineWidth = i % 72 < 3 ? 4 : 1.4
    c.stroke()
    c.beginPath()
    c.arc(0, 0, i + 1.35, 0, TAU)
    c.lineWidth = 0.9
    c.strokeStyle = `rgba(255,249,227,${0.035 + r() * 0.115})`
    c.stroke()
  }
  for (const i of [186, 191, 524, 536]) {
    c.beginPath()
    c.arc(0, 0, i, 0, TAU)
    c.lineWidth = 2
    c.strokeStyle = '#878582'
    c.stroke()
  }
  return el
}
export function preload() {
  if (!pending)
    pending = (async () => {
      const art: Art = { record: makeRecord() }
      const fontLoads = [
        '900 86px Tight',
        '800 28px Tight',
        '700 20px DM',
        '500 20px DM',
        '400 74px Archivo',
        'italic 400 74px Instrument',
        '700 20px Space',
      ].map((f) => document.fonts.load(f))
      const envelope = fetch(urls.spectrum)
        .then((r) => r.arrayBuffer())
        .then((data) => {
          spectrum = new Uint8Array(data)
        })
      const jobs = Object.entries(urls)
        .filter(([key]) => key !== 'soundtrack' && key !== 'spectrum')
        .map(async ([key, url]) => {
          const img = new Image()
          img.src = url
          await img.decode()
          art[key] = img
          if (COVERS.includes(key)) {
            const tile = document.createElement('canvas')
            tile.width = tile.height = 104
            const c = tile.getContext('2d')!
            c.imageSmoothingQuality = 'high'
            c.drawImage(img, 0, 0, 104, 104)
            art[`${key}-small`] = tile
          }
        })
      await Promise.all([...jobs, ...fontLoads, envelope])
      return art
    })()
  return pending
}
