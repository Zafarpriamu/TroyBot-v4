import type { Art } from './assets'
import { CHAPTERS, DUR, chapterIndex } from './data'
import { Frame, GOLD, WHITE } from './draw'
import { TAU, clamp, ease, mix, rng, seg, step } from './math'
import { opening, minutes } from './scenes/opening'
import { biggestDay, skyClock, genres } from './scenes/time'
import { artists, mara, mystery, glass, songs } from './scenes/music'
import { months, totals, finale } from './scenes/finale'

const renderers = [
  opening,
  minutes,
  biggestDay,
  skyClock,
  genres,
  artists,
  mara,
  mystery,
  glass,
  songs,
  months,
  totals,
  finale,
]

// A glint runs along a fresh arc at each handoff. The trail is sampled from
// the path, not from the previous frame, so it also works in reverse.
function passGlint(p: Frame, index: number, progress: number) {
  if (progress <= 0 || progress >= 1) return
  const { w, h, wide } = p
  const points = wide
    ? [
        [0.388, 0.5],
        [0.19, 0.781],
        [0.746, 0.289],
        [0.69, 0.16],
        [0.41, 0.383],
        [0.86, 0.255],
        [0.508, 0.407],
        [0.795, 0.209],
        [0.904, 0.523],
        [0.308, 0.569],
        [0.802, 0.71],
        [0.864, 0.126],
        [0.38, 0.345],
      ]
    : [
        [0.684, 0.32],
        [0.833, 0.369],
        [0.51, 0.534],
        [0.498, 0.37],
        [0.186, 0.279],
        [0.796, 0.224],
        [0.781, 0.589],
        [0.735, 0.384],
        [0.801, 0.684],
        [0.185, 0.448],
        [0.818, 0.778],
        [0.844, 0.144],
        [0.78, 0.159],
      ]
  const [x, y] = points[index],
    [dx, dy] = points[index + 1]
  const track = (v: number) => {
    const a = clamp(v),
      f = ease(a),
      d = Math.sin(Math.PI * f) * (index % 2 ? -1 : 1)
    return [w * (mix(x, dx, f) + 0.114 * d), h * (mix(y, dy, f) - 0.236 * d)]
  }
  const [px, py] = track(progress)
  const size = Math.sin(progress * Math.PI) ** 0.75
  const trail = Array.from({ length: 32 }, (_, i) => track(progress - (31 - i) * 0.006))
  p.alpha(size, () => {
    p.stroke(trail, 8 * size, WHITE)
    p.star(px, py, 46 * size, GOLD, progress * 2.2, 0.91)
    p.star(px, py, 33 * size, WHITE, progress * 2.2, 0.91)
  })
}

// One lens transform, shared by image, type and background. Aim at the next
// contact point rather than applying a series of unconnected element zooms.
function shoot(p: Frame, index: number, u: number) {
  if (index === 0 || index === 12 || index === 7 || index === 8) {
    renderers[index](p, u)
    return
  }
  const drift = step(u, -0.35, 4.65)
  const pull = index === 3 || index === 5 || index === 10
  const amount = index === 1 || index === 4 || index === 9 ? 0.023 : 0.046
  const zoom = 1 + amount * (pull ? 1 - drift : drift)
  const x = p.w * (p.wide ? (index % 2 ? 0.62 : 0.39) : 0.5),
    y = p.h * (index === 10 ? 0.71 : 0.5)
  p.camera(x, y, zoom, 0, () => renderers[index](p, u))
}

// Each outgoing object is a matte for the next shot. All transforms, masks,
// texture and shared vinyl positions derive from one clock, including on seek.
function transfer(p: Frame, index: number, f: number, draw: () => void) {
  const { w, h, c, wide } = p
  const q = ease(f)
  const r = Math.hypot(w, h)
  c.save()
  if (index === 0 || index === 8) {
    const cx = w * (index === 0 ? (wide ? 0.382 : 0.69) : 0.79),
      cy = h * (index === 0 ? (wide ? 0.5 : 0.242) : 0.45)
    const outer = r * q * 1.11
    if (outer < r * 1.02) p.disc(cx, cy, outer, f * 2.75, GOLD)
    const hole = outer * q
    c.beginPath()
    c.arc(cx, cy, hole, 0, TAU)
    c.clip()
  } else if (index === 1 || index === 9) {
    const n = index === 1 ? 19 : 9
    c.beginPath()
    for (let i = 0; i < n; i++) {
      const a = ease(f * 1.64 - (0.5 + 0.5 * Math.sin(i * 0.573 + 2)) * 0.64)
      const bh = a * h
      c.rect((w * i) / n, index === 1 ? h - bh : 0, w / n + 0.6, bh)
    }
    c.clip()
  } else if (index === 2 || index === 10) {
    const cx = w * (wide && index === 2 ? 0.71 : 0.5),
      cy = h * (index === 2 ? 0.38 : 0.5)
    const rr = r * q
    if (index === 2) p.circle(cx, cy, rr * 1.12, GOLD)
    else
      for (let i = 0; i < 14; i++) {
        const angle = (TAU * i) / 14 + q * 2.6
        p.sleeve(p.cover(i), cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr, rr * 0.5, angle)
      }
    c.beginPath()
    c.arc(cx, cy, rr, 0, TAU)
    c.clip()
  } else if (index === 3 || index === 6) {
    const x = w * (wide ? 0.69 : 0.5),
      y = h * (wide ? 0.45 : 0.528)
    p.burst(x, y, r * q * 1.35, index === 3 ? WHITE : GOLD, 1.6 * q, 18, 0.71)
    p.burst(x, y, r * q * 1.18, '#151412', 1.6 * q, 18, 0.74)
    c.clip()
  } else if (index === 5) {
    const rnd = rng(399),
      off = w * (1.25 - q * 1.57)
    c.beginPath()
    c.moveTo(w, 0)
    c.lineTo(w, h)
    for (let j = 55; j >= 0; j--) c.lineTo(off + (rnd() - 0.5) * 18 - (j / 55) * w * 0.21, (h * j) / 55)
    c.closePath()
    c.strokeStyle = WHITE
    c.lineWidth = 18
    c.stroke()
    c.clip()
  } else {
    const x = w * (index === 7 ? (wide ? 0.665 : 0.491) : 0.5),
      y = h * 0.5
    const k = q * r * 1.25
    c.translate(x, y)
    c.rotate((1 - q) * (index === 4 ? 0.83 : -0.56))
    const dw = k * (0.32 + 0.68 * q)
    p.rect(-dw - 10, -k - 10, 2 * dw + 20, 2 * k + 20, WHITE)
    c.beginPath()
    c.rect(-dw, -k, 2 * dw, 2 * k)
    c.clip()
    c.rotate(-(1 - q) * (index === 4 ? 0.83 : -0.56))
    c.translate(-x, -y)
  }
  draw()
  c.restore()
}

export function paint(canvas: HTMLCanvasElement, art: Art, time: number, idle = 0, still = false) {
  const t = clamp(time, 0, DUR)
  const ctx = canvas.getContext('2d', { alpha: false })!
  const ratio = canvas.width / canvas.height
  const wide = ratio >= 1.19
  const w = wide ? 900 * ratio : 900,
    h = wide ? 900 : 900 / ratio
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = still ? 'high' : 'low'
  const frame = new Frame(ctx, art, w, h, t, idle, still)
  const i = chapterIndex(t),
    ch = CHAPTERS[i],
    next = CHAPTERS[i + 1]
  shoot(frame, i, t - ch.t)
  if (i > 0) passGlint(frame, i - 1, seg(t, ch.t - 0.59, ch.t + 0.216))
  if (next) {
    const duration = [0.61, 0.57, 0.55, 0.58, 0.52, 0.34, 0.6, 0.25, 0.62, 0.47, 0.55, 0.59][i]
    const progress = seg(t, next.t - duration, next.t)
    if (progress > 0)
      transfer(frame, i, progress, () => {
        // A short pre-roll lets the new subject start moving while the old one
        // is still carrying the camera through the transition.
        const incoming = t - next.t
        shoot(frame, i + 1, i === 11 ? incoming * 0.22 : incoming)
      })
    passGlint(frame, i, seg(t, next.t - 0.59, next.t + 0.216))
  }
  frame.texture(i === 0 ? 0.094 : i === 1 || i === 11 ? 0.052 : 0.074)
}
