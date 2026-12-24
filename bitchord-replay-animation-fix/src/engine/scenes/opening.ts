import { DAYS, MINUTES, YEAR, count } from '../data'
import { Frame, INK, WHITE, GOLD, PAPER } from '../draw'
import { TAU, clamp, elastic, inside, mix, out, rng, seg, step } from '../math'

// The title is a live record sleeve, not a curtain on top of the film.
function cover(p: Frame, t: number) {
  const { c, w, h } = p
  const time = t + p.idle
  const exit = inside(seg(t, 0.86, 1.55))
  // Re-compose the entire sleeve for square and phone displays. The title
  // and the photograph have separate anchors, so the face stays unobscured.
  const ratio = w / h,
    compact = ratio < 1.08,
    square = step(ratio, 0.59, 1.033)
  const head = compact
    ? mix(Math.min(w * 1.07, h * 0.601), h * 0.745, square)
    : Math.min(w * 0.812, Math.max(1.124 * h, Math.min(w * 0.562, h * 1.238)))
  const x = compact
    ? mix(w * 0.53 - head * 0.5, w * 0.343, square)
    : Math.max(w * 0.443, w * 0.77 - head * 0.49)
  const y = compact
    ? Math.max(h - head * 0.943, h * 0.44)
    : Math.max(h * 0.044 - Math.max(0, head - h * 1.165) * 0.32, h - head * 0.958)
  const drift = Math.sin(time * 1.08)
  const nod = 0.011 * drift + 0.04 * Math.sin(t * TAU * 2) * Math.exp(-t * 1.5)
  const impact = 1 + 0.031 * Math.sin(Math.min(1, t / 0.63) * Math.PI)
  const copyW = compact ? w * mix(0.824, 0.65, square) : Math.min(w * 0.446, h * 1.095)
  const copyX = compact ? w * mix(0.088, 0.067, square) : w * 0.071
  const copyY = h * (compact ? 0.259 : 0.497)
  const textH = compact
    ? Math.min(h * 0.349, w * 0.682)
    : Math.min(h * 0.6, copyW * 0.717 + Math.max(0, 1.62 - ratio) * h * 0.09)
  const left = copyX + copyW * 0.5
  const photoExit = exit * head * 1.13
  // Halftone patch and loose paper-white loops behind the cut-out.
  p.at(x + photoExit, y, nod, head / 1000, head / 1000, () => {
    c.save()
    c.beginPath()
    c.arc(791, 585, 523, 0, TAU)
    c.clip()
    for (let j = 0; j < 62; j++)
      for (let i = 0; i < 38; i++) {
        const xx = 630 + i * 13,
          yy = 135 + j * 13
        const r = clamp((xx + yy - 1020) / 645) * 4.1
        if (r > 1) p.circle(xx, yy, r, '#20180875')
      }
    c.restore()
    p.burst(519, 500, 488, '#ffe36c', 0.015 * Math.sin(time * 0.55), 17, 0.72)
    const line = Array.from({ length: 150 }, (_, i) => {
      const a = (TAU * i) / 137 + 0.16
      return [536 + 507 * Math.cos(a) - 69 * Math.sin(a), 479 + 420 * Math.sin(a) + 6 * Math.sin(a * 3)]
    })
    p.stroke(line, 11, WHITE, 1, 230)
    p.image('listener', 0, 0, 1000)
    // Little hand-inked sound rays are pinned to the ear cup.
    p.marks(623, 292, (88 + 5 * Math.sin(time * 3)) * (1 + 0.06 * p.beat), WHITE, 0.96 + 0.035 * drift)
    p.star(802, 520, 58 + 3 * drift, WHITE, 0.1 + 0.07 * drift)
    p.star(857, 456, 24, WHITE, -0.05)
    const loops = Array.from({ length: 210 }, (_, i) => {
      const a = i / 209,
        u = a * TAU * 1.85,
        bend = 0.035 * Math.sin(time * 1.1)
      return [625 + a * 540 - 94 * Math.sin(u), 797 - 410 * a + 101 * Math.cos(u + bend) + 17 * drift]
    })
    p.stroke(loops, 12, GOLD, 1, 22)
  })
  p.at(left - exit * w * 0.75, copyY + exit * h * 0.19, -0.038 - 0.13 * exit, impact, impact, () => {
    const a = -copyW / 2,
      b = -textH * 0.5
    const upper = b - textH * 0.112
    const tagSize = clamp(copyW * (ratio < 0.76 ? 0.041 : 0.034), 20, 38)
    const tagX = ratio > 0.73 ? a + copyW * 0.019 : -tagSize * 6.63
    p.waveBars(tagX, upper, tagSize * 2.08, tagSize * 1.49, INK, 14, time)
    p.label(
      'YOUR YEAR IN MUSIC',
      tagX + tagSize * 2.52,
      upper + tagSize * 0.025,
      tagSize * 0.89,
      INK,
      'left',
      'normal',
      0.122,
    )
    const punch = Math.sin(Math.PI * seg(t, 0.06, 0.43)) * 0.042
    p.camera(0, b + textH * 0.26, 1 + punch, 0, () =>
      p.fit('Replay', a, b, copyW, textH * 0.467, INK, 'bold', 'left', true, -0.02),
    )
    const yearX = a + copyW * 0.049,
      yearTop = b + textH * 0.518
    p.camera(0, b + textH * 0.73, 1 + 0.068 * Math.sin(seg(t, 0.39, 0.81) * Math.PI), -0.012, () => {
      p.fit(YEAR, yearX, yearTop, copyW * 0.866, textH * 0.434, INK, 'bold', 'left', true, -0.034)
      const lineY = yearTop + textH * 0.493
      const length = copyW * 0.9
      const pts = Array.from({ length: 115 }, (_, i) => {
        const f = i / 114
        return [
          yearX - copyW * 0.026 + f * length,
          lineY + textH * (0.089 - 0.045 * f - 0.077 * Math.sin(2.55 * f)),
        ]
      })
      p.stroke(pts, textH * 0.041, WHITE, 1, 11)
      p.underline(yearX + length * 0.14, lineY + textH * 0.081, length * 0.69, WHITE, 1, textH * 0.019)
    })
    p.star(
      a + copyW * 0.96,
      b - textH * 0.028,
      textH * (0.099 + 0.007 * drift),
      INK,
      0.18 + 0.06 * drift,
      0.86,
    )
    p.star(a + copyW * 1.021, b - textH * 0.107, textH * 0.042, INK, 0.2)
  })
  if (!compact) {
    const starX = w * mix(0.521, 0.544, step(ratio, 1.42, 1.94))
    const sparkY = h * mix(0.737, 0.69, step(ratio, 1.16, 1.88))
    p.star(starX - exit * w * 0.59, sparkY, h * (0.051 + 0.004 * drift), INK, -0.17)
    p.star(starX + w * 0.022 - exit * w * 0.52, sparkY - h * 0.074, h * 0.023, INK, -0.12)
    p.marks(w * 0.058 - exit * w * 0.8, h * 0.662, h * 0.065, WHITE, -1.87 + 0.08 * drift)
  } else {
    const starX = w * mix(0.108, 0.22, square)
    const starY = h * mix(0.526, 0.681, step(ratio, 0.62, 0.95))
    p.star(starX - exit * w * 0.45, starY, w * 0.058, INK, -0.1)
    p.star(starX - w * 0.064 - exit * w * 0.45, starY + h * 0.043, w * 0.023, INK)
  }
}

// Unlike the original y-up projection, rows are sampled in screen order. The
// first pair is also explicitly ABOVE the second on a portrait (20 over 26).
const DIGIT_MAP: Record<string, string[]> = {
  '2': ['11111', '00001', '00001', '11111', '10000', '10000', '11111'],
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '6': ['01111', '10000', '10000', '11110', '10001', '10001', '01110'],
}
const rand = rng(2026)
const tiles = YEAR.split('').flatMap((char, digit) =>
  DIGIT_MAP[char].flatMap((row, r) =>
    row
      .split('')
      .flatMap((v, col) =>
        v === '1'
          ? [{ digit, r, col, theta: rand() * TAU, z: rand(), phase: rand(), spin: rand() * 3 - 1.5 }]
          : [],
      ),
  ),
)
export function opening(p: Frame, u: number) {
  const { w, h, wide, c } = p
  p.wash('#ffbf06', '#ffda32', 0.43 + 0.09 * Math.sin((u + p.idle) * 0.6), 0.27, 1)
  if (u < 1.56) cover(p, u)
  if (u < 0.86) return
  const wideTile = Math.min(h * 0.081, w * 0.036)
  const size = wide ? wideTile : Math.min(w * 0.076, h * 0.046)
  const gx = (w - (wide ? 23.5 : 11.25) * size) / 2
  const gy = h * 0.503 - (wide ? 3.5 : 7.65) * size
  const pivotX = wide ? w * 0.777 : w * 0.5,
    pivotY = wide ? h * 0.43 : h * 0.64
  const open = step(u, 0.86, 1.58)
  const tilesIn = step(u, 1.55, 2.47)
  const wordWidth = wide ? size * 23.5 : size * 11.25
  if (open > 0.8) {
    const top = gy * 0.485,
      bot = h - gy * 0.48
    p.rise(
      'Every day you pressed play',
      w * 0.5,
      top - h * 0.037,
      Math.min(w * 0.87, wordWidth),
      Math.min(h * 0.071, w * 0.056),
      INK,
      u - 1.77,
      'headline',
      'center',
    )
    const a = elastic(u - 2.12)
    p.alpha(a, () => {
      const days = Math.round(DAYS * out(seg(u, 2.24, 3.55)))
      p.label(
        `${days} / 365 days`,
        w * 0.5,
        bot + 26 * (1 - a),
        Math.min(w * 0.055, h * 0.055),
        INK,
        'center',
        'headline',
      )
      const gap = Math.min(w * 0.206, h * 0.21)
      for (const side of [-1, 1]) p.waveBars(w * 0.5 + (side < 0 ? -gap - 118 : gap), bot, 118, 53, INK, 21)
    })
  }
  for (let k = 0; k < tiles.length; k++) {
    const q = tiles[k]
    const targetX = gx + ((wide ? q.digit : q.digit % 2) * 6.25 + q.col + 0.5) * size
    const targetY = gy + ((wide ? 0 : Math.floor(q.digit / 2) * 8.3) + q.r + 0.5) * size
    const a = q.theta + u * 1.68
    const burst = out(seg(u, 0.86 + q.phase * 0.31, 1.78))
    if (!burst) continue
    const flyX = mix(pivotX, w * 0.5, open) + Math.cos(a) * w * (0.19 + 0.32 * q.z) * burst
    const flyY = mix(pivotY, h * 0.5, open) + Math.sin(a) * h * (0.18 + 0.27 * q.z) * burst
    const local = u - (1.32 + q.digit * 0.159 + q.phase * 0.21)
    const lock = elastic(local, 10.3, 0.79)
    const jolt = Math.sin(12 * local) * Math.exp(-5 * local) * clamp(local * 3) * 0.07
    const wave = step(u, 3.2, 3.8) * Math.exp(-Math.pow((u - 3.57 - (targetX / w) * 0.85) / 0.146, 2))
    const x = mix(flyX, targetX, lock),
      y = mix(flyY, targetY, lock) - wave * size * 0.135
    const scale = (0.97 + jolt + 0.065 * wave) * burst * mix(0.6 + q.z, 1, lock)
    const pitch = Math.cos((1 - lock) * q.spin * 4)
    p.at(x, y, (1 - lock) * (q.spin + u) + wave * 0.035, scale, scale, () => {
      const side = size * 0.998
      p.rect(-side * 0.5, -side * 0.49, side, side * 1.038, INK, size * 0.025)
      p.sleeve(p.cover(k + q.digit + q.col), 0, 0, side * 0.895, 0, pitch)
      p.rect(-side * 0.46, -side * 0.46, side * 0.92, side * 0.92, `rgba(9,8,7,${0.27 * tilesIn})`)
      p.glint(
        -side / 2,
        -side / 2,
        side,
        side,
        seg(u, 2.6 + (targetX / w) * 0.59, 2.89 + (targetX / w) * 0.59),
      )
    })
  }
  const rip = seg(u, 3.53, 4.32)
  if (rip > 0 && rip < 1) {
    c.save()
    c.globalAlpha = 0.6 * (1 - rip)
    p.oval(w * 0.5, h - gy * 0.48, 144 + out(rip) * 165, 35 + rip * 73, -0.07, WHITE, 7 * (1 - rip))
    c.restore()
  }
}

export function minutes(p: Frame, u: number) {
  const { w, h, wide, t, beat } = p,
    cx = w / 2,
    cy = h * 0.49
  const r = Math.min(w * (wide ? 0.26 : 0.414), h * (wide ? 0.407 : 0.287))
  p.wash('#0c0a09', '#30251c', 0.5 + 0.1 * Math.sin(t), 0.53, 0.78)
  for (let j = 0; j < 16; j++)
    p.oval(cx, cy, r * (1.1 + j * 0.035), r * (1.1 + j * 0.035), 0, j % 4 ? '#fff5d910' : '#ffce2142', 1.6)
  const ringIn = out(seg(u, -0.22, 1.46))
  const number = MINUTES * (1 - (1 - seg(u, 0.15, 3.45)) ** 2.4)
  p.camera(cx, cy, 1.19 - 0.19 * ringIn + 0.009 * beat, 0, () => {
    for (let ring = 0; ring < 2; ring++) {
      const outer = ring === 0,
        n = outer ? 56 : 40
      const R = r * (outer ? 1 : 0.788)
      for (let i = 0; i < n; i++) {
        const arc = (i / n) * TAU
        const a = arc + (outer ? 1 : -1) * (0.3 * u + (1 - ringIn) * 0.83) - Math.PI * 0.5
        const lock = elastic(u - (i / n) * 0.77 - ring * 0.26 + 0.14, 9, 0.76)
        const fall = step(u, (outer ? 1.67 : 0.53) + (i / n) * 1.14, (outer ? 2.1 : 0.96) + (i / n) * 1.14)
        const radius = R * (0.76 + 0.24 * lock + 0.055 * fall + 0.02 * Math.sin((i / n) * TAU * 3 - u * 3))
        const x = cx + Math.cos(a) * radius,
          y = cy + Math.sin(a) * radius * (0.91 + 0.09 * ringIn)
        const s = r * (outer ? 0.181 : 0.174) * (0.64 + 0.36 * lock)
        p.sleeve(
          p.cover(i + ring * 3),
          x,
          y,
          s,
          a + 1.57 + fall * 0.54 + (1 - lock) * 1.4,
          0.43 + 0.57 * fall,
          true,
        )
        if (Math.abs(Math.sin(a)) < 0.022) p.star(x, y, 14, WHITE)
      }
    }
    const span = r * 1.3
    p.fit(count(number), cx, cy - r * 0.221, span, r * 0.31, GOLD, 'bold', 'center')
    p.rise('minutes', cx, cy + r * 0.101, r * 0.92, r * 0.205, WHITE, u - 0.36, 'serif', 'center')
    p.waveBars(cx - r * 0.255, cy - r * 0.37, r * 0.51, r * 0.143, GOLD, 27)
    p.underline(cx - r * 0.32, cy + r * 0.372, r * 0.66, GOLD, seg(u, 3.23, 3.65), 6)
  })
  if (!wide) {
    p.rise('One minute led to another', cx, h * 0.081, w * 0.82, 74, WHITE, u + 0.15, 'headline', 'center')
    p.rise('33½ days without a pause', cx, h * 0.847, w * 0.85, 73, GOLD, u - 2.63, 'headline', 'center')
  } else {
    const width = Math.min(cx - r * 1.12, w * 0.23),
      x = Math.max(width * 0.18, 25)
    const lines = ['One minute', 'led to another']
    const rowH = Math.min(70, width * 0.202)
    for (let i = 0; i < lines.length; i++)
      p.rise(lines[i], x, h * 0.166 + i * rowH, width * 0.92, 62, WHITE, u - 0.06 - i * 0.16, 'headline')
    p.rise('33½ days', w - x, h * 0.807 - rowH * 1.18, width * 0.99, 70, GOLD, u - 2.74, 'headline', 'right')
    p.rise('without a pause', w - x, h * 0.814, width * 0.98, 54, PAPER, u - 2.98, 'medium', 'right')
    p.star(w - x * 1.55, h * 0.19, 48 + beat * 7, GOLD, t * 0.3)
    p.star(x * 1.6, h * 0.778, 42 + beat * 8, WHITE, -t * 0.22)
  }
}
