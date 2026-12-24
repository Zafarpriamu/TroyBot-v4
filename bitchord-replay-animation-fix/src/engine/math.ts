// Absolute time only: the same choreography runs forward, backward or to a still.
// Analytic spring adapted from Bart's explainer-high-energy, seeded RNG from Replay 26.
export const TAU = 2 * Math.PI
export const clamp = (n: number, min = 0, max = 1) => Math.min(Math.max(n, min), max)
export const mix = (x: number, y: number, f: number) => x + (y - x) * f
export const frac = (v: number) => v - Math.floor(v)
export const seg = (t: number, start: number, end: number) => clamp((t - start) / (end - start))
export const ease = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x))
export const step = (t: number, a: number, b: number) => ease(seg(t, a, b))
export const out = (x: number) => 1 - (1 - clamp(x)) ** 4
export const inside = (x: number) => clamp(x) ** 3
export const elastic = (t: number, w = 15, z = 0.76) => {
  if (t <= 0) return 0
  if (z >= 1) return 1 - Math.exp(-t * w) * (1 + w * t)
  const d = w * Math.sqrt(1 - z * z)
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t))
}
export function rng(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let b = Math.imul(a ^ (a >>> 15), a | 1)
    b = (b + Math.imul(b ^ (b >>> 7), 61 | b)) ^ b
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296
  }
}
export const wave = (t: number) => Math.exp(-frac(t * 2) * 6)
export function blend(a: string, b: string, p: number) {
  const x = parseInt(a.slice(1), 16),
    y = parseInt(b.slice(1), 16)
  return (
    '#' +
    [16, 8, 0]
      .map((k) =>
        Math.round(mix((x >> k) & 255, (y >> k) & 255, clamp(p)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
