import { ARTISTS, COVERS, MINUTES, MONTHS, ON_REPEAT, SONGS, TOTALS, YEAR, count } from '../data'
import { Frame, GOLD, INK, PAPER, WHITE } from '../draw'
import { TAU, clamp, elastic, out, rng, seg, step } from '../math'

export function months(p: Frame, u: number) {
  const { w, h, wide, c } = p
  p.wash('#620c28', '#bd1548', 0.42 + 0.12 * Math.sin(u), 0.46)
  const cols = wide ? 6 : 3,
    rows = 12 / cols,
    active = clamp(Math.floor((u + 0.04) / 0.5), 0, 11)
  const gridWidth = Math.min(w * 0.895, h * (wide ? 1.96 : 0.8))
  const dx = gridWidth / cols,
    dy = h * (wide ? 0.374 : 0.197)
  const side = Math.min(dx * 0.83, dy * 0.691)
  const end = step(u, 4.92, 5.42)
  const focusX = w * 0.5 + Math.sin(1.4 * u) * w * 0.06 * (1 - end)
  p.rise(
    'On repeat',
    w * 0.5,
    h * 0.054,
    w * 0.64,
    h * (wide ? 0.096 : 0.069),
    WHITE,
    u + 0.12,
    'headline',
    'center',
  )
  p.underline(w * 0.42, h * (wide ? 0.17 : 0.131), w * 0.17, GOLD, seg(u, 0.01, 0.47), 8)
  const base = h * (wide ? 0.6 : 0.567) - (dy * (rows - 1)) / 2 - dy * 0.063
  const gridX = (w - gridWidth) * 0.5 + dx / 2
  p.camera(focusX, h / 2, 1.028 - 0.028 * end + 0.34 * (1 - out(seg(u, -0.16, 0.82))), 0, () => {
    for (let i = 0; i < 12; i++) {
      const col = i % cols,
        row = Math.floor(i / cols),
        x = gridX + dx * col,
        y = base + row * dy
      const song = SONGS[ON_REPEAT[i]]
      const arrive = seg(u, i * 0.5 - 0.36, i * 0.5 + 0.11)
      const e = elastic(arrive * 0.63, 9, 0.85)
      const a = (i - active) * 0.615 + u * 0.25
      const highlight =
        step(u, i * 0.5 - 0.11, i * 0.5 + 0.03) * (1 - step(u, i * 0.5 + 0.29, i * 0.5 + 0.49)) * (1 - end)
      const turn = (1 - arrive) * 0.5 + highlight * 0.053
      const size = side * (0.78 + e * 0.22 + highlight * 0.052)
      if (arrive === 0) {
        p.oval(x, y, side * 0.368, side * 0.368, 0, '#ffffff34', 2)
        p.oval(x, y, side * 0.428, side * 0.428, 0, '#ffffff20', 2)
        p.label(MONTHS[i], x, y, side * 0.21, '#ffffff98', 'center', 'mono')
        continue
      }
      p.at(x + (1 - e) * Math.cos(a) * side, y + (1 - e) * Math.sin(a) * side, turn, 1, 1, () => {
        if (highlight > 0) p.burst(0, 0, size * (0.527 + 0.093 * highlight), GOLD, u * 0.71, 16, 0.8)
        p.sleeve(song.cover, 0, 0, size, 0, Math.cos((1 - arrive) * 1.55), true)
        p.rect(-size * 0.518, -size * 0.492, size * 0.417, size * 0.192, highlight > 0.08 ? GOLD : WHITE)
        p.label(MONTHS[i], -size * 0.303, -size * 0.395, size * 0.133, INK, 'center', 'mono', 0.025)
      })
      p.alpha(e, () =>
        p.label(
          song.title,
          x,
          y + side * 0.681,
          Math.min(dx * 0.154, side * 0.19),
          highlight > 0.25 ? GOLD : WHITE,
          'center',
          'headline',
          -0.027,
          dx * 0.951,
        ),
      )
    }
  })
  c.globalAlpha = 1
}

const rand = rng(202613)
const drift = Array.from({ length: 50 }, () => [rand(), rand(), rand()])
export function totals(p: Frame, u: number) {
  const { w, h, wide, beat } = p
  p.wash('#060607', '#242026', 0.4 + 0.13 * Math.sin(u), 0.44)
  for (let i = 0; i < drift.length; i++) {
    const [a, r, z] = drift[i],
      theta = TAU * a + u * (0.17 + 0.16 * z)
    const rad = 0.521 + 0.13 * r + 0.035 * Math.cos(2 * u + a)
    const x = w * 0.5 + w * rad * Math.cos(theta),
      y = h * 0.5 + h * rad * Math.sin(theta)
    const s = (25 + z * 113) * (1 + 0.04 * beat)
    p.alpha(0.42 + 0.58 * r, () =>
      p.sleeve(p.cover(i), x, y, s, theta + u * z, 0.55 + 0.45 * Math.sin(u + z * 4)),
    )
  }
  const zoom = 1 + (1 - out(seg(u, 0.1, 2.64))) * 0.16
  p.camera(w * 0.5, h * 0.5, zoom, 0, () => {
    TOTALS.forEach((stat, i) => {
      const start = i * 0.8 - 0.325,
        k = elastic(u - start + 0.06, 10, 0.81)
      if (k <= 0) return
      const y = h * (0.182 + i * 0.233)
      const color = [GOLD, WHITE, '#ff653c'][i]
      const value = stat.val * out(seg(u, start, start + 1.69))
      p.at(w * 0.5, y + (1 - k) * 76, 0, k, k, () => {
        if (wide) {
          p.fit(count(value), -w * 0.037, 0, w * 0.354, h * 0.162, color, 'bold', 'right')
          const lines = stat.label === 'days you pressed play' ? ['days you', 'pressed play'] : [stat.label]
          lines.forEach((line, n) =>
            p.label(
              line,
              0,
              (lines.length === 1 ? 0.084 : 0.04 + n * 0.081) * h,
              h * 0.082,
              WHITE,
              'left',
              'headline',
              -0.047,
              w * 0.399,
            ),
          )
        } else {
          p.fit(count(value), 0, 0, w * 0.765, h * 0.115, color, 'bold', 'center')
          p.label(
            stat.label,
            0,
            h * 0.16,
            Math.min(h * 0.046, w * 0.073),
            WHITE,
            'center',
            'headline',
            -0.047,
            w * 0.812,
          )
        }
      })
    })
  })
  p.star(w * 0.843, h * 0.142, 46 * elastic(u - 0.56), GOLD, u * 0.4)
  p.star(w * 0.116, h * 0.733, 52 * elastic(u - 1.6), '#ff6233', -u * 0.36)
}

function list(
  p: Frame,
  x: number,
  y: number,
  width: number,
  s: number,
  heading: string,
  items: string[],
  u: number,
) {
  p.label(heading, x, y, s * 0.754, '#625b50', 'left', 'mono', 0.053)
  items.forEach((item, i) => {
    const a = elastic(u - 0.74 - i * 0.081, 12, 0.81)
    const top = y + (i + 1) * s * 1.34
    p.alpha(a, () => {
      p.label(String(i + 1), x, top, s * 0.9, '#db3921', 'left', 'bold')
      p.label(item, x + s * 0.955, top + (1 - a) * s, s, INK, 'left', 'headline', -0.032, width - s)
    })
  })
}
function details(p: Frame, x: number, y: number, w: number, size: number, u: number, rows: boolean) {
  const data = [
    ['Top genre', 'Indie Pop'],
    ['Peak hour', '11 PM'],
    ['Biggest day', '14 August'],
    ['Top album', 'Low Orbit'],
  ]
  data.forEach(([label, val], i) => {
    const col = rows ? i % 2 : i,
      row = rows ? Math.floor(i / 2) : 0
    const px = x + (col * w) / (rows ? 2 : 4),
      py = y + row * size * 3.22
    const a = elastic(u - 1.34 - i * 0.08)
    p.alpha(a, () => {
      p.label(label, px, py, size * 0.729, '#665c51', 'left', 'medium')
      p.label(
        val,
        px,
        py + size * 1.158 + (1 - a) * 14,
        size,
        INK,
        'left',
        'headline',
        -0.048,
        w * (rows ? 0.455 : 0.238),
      )
    })
  })
}
function tape(p: Frame, w: number, h: number, u: number) {
  const cam = elastic(u + 0.18, 7.4, 0.91)
  const s = Math.min(w, h),
    f = clamp(1 - u * 0.83)
  p.at(w / 2, h / 2 + s * 0.54 * (1 - cam), -0.085 * f, cam, cam, () => {
    const sw = w * 0.929,
      sh = h * 0.924
    p.rect(-sw * 0.5 + 9, -sh * 0.5 + 13, sw, sh, '#000a', 4)
    p.rect(-sw * 0.5, -sh * 0.5, sw, sh, PAPER, 4)
    p.c.translate(-sw * 0.5, -sh * 0.5)
    const left = sw * 0.057
    const minutes = count(MINUTES * out(seg(u, 0.34, 1.82)))
    const artistNames = ARTISTS.map((a) => a.name),
      songTitles = SONGS.map((s) => s.title)
    if (p.wide) {
      const a = sw * 0.464,
        ww = sw - a - left
      const fs = Math.min(sh * 0.054, ww * 0.05)
      p.rise(`My ${YEAR}`, left, sh * 0.1, sw * 0.335, sh * 0.154, INK, u + 0.12, 'bold')
      p.rise('in sound', left, sh * 0.277, sw * 0.301, sh * 0.161, '#ef4228', u - 0.07, 'serif')
      p.fit(minutes, left, sh * 0.53, sw * 0.345, sh * 0.139, INK, 'bold')
      p.label('minutes listened', left, sh * 0.739, sh * 0.055, INK, 'left', 'headline')
      p.waveBars(left, sh * 0.854, sw * 0.313, sh * 0.094, '#eb4525', 62)
      p.line(sw * 0.423, sh * 0.103, sw * 0.423, sh * 0.9, '#332d2466', 2)
      list(p, a, sh * 0.124, ww * 0.5, fs, 'TOP ARTISTS', artistNames, u)
      list(p, a + ww * 0.545, sh * 0.124, ww * 0.445, fs, 'TOP SONGS', songTitles, u)
      p.line(a, sh * 0.55, sw - left, sh * 0.55, INK, 2)
      details(p, a, sh * 0.641, ww, Math.min(ww * 0.05, sh * 0.049), u, false)
      p.label('BitChord', a, sh * 0.863, sh * 0.051, INK, 'left', 'bold')
      p.label('REPLAY 2026', sw - left, sh * 0.86, sh * 0.03, INK, 'right', 'mono')
      p.star(sw * 0.384, sh * 0.324, Math.min(43, sw * 0.024) * elastic(u - 0.1), GOLD, u * 0.49)
    } else {
      const fs = Math.min(sw * 0.044, sh * 0.03),
        half = sw * 0.45
      p.rise(`My ${YEAR}`, left, sh * 0.054, sw * 0.588, sh * 0.095, INK, u + 0.02, 'bold')
      p.rise('in sound', left, sh * 0.151, sw * 0.52, sh * 0.085, '#eb4228', u - 0.07, 'serif')
      p.disc(sw * 0.812, sh * 0.15, Math.min(sw * 0.131, sh * 0.105), u * 0.86, GOLD, 'glass')
      p.line(left, sh * 0.263, sw - left, sh * 0.263, INK, 3)
      p.fit(minutes, left, sh * 0.29, sw * 0.6, sh * 0.083, INK, 'bold')
      p.label('minutes', sw - left, sh * 0.348, sw * 0.047, INK, 'right', 'headline')
      list(p, left, sh * 0.428, half * 0.98, fs, 'TOP ARTISTS', artistNames, u)
      list(p, left + half * 1.03, sh * 0.428, half * 0.934, fs, 'TOP SONGS', songTitles, u)
      p.line(left, sh * 0.645, sw - left, sh * 0.645, '#453d3166', 2)
      details(p, left, sh * 0.681, sw * 0.915, Math.min(sw * 0.05, sh * 0.031), u, true)
      p.waveBars(left, sh * 0.871, sw - left * 2, sh * 0.065, '#eb4525', 78)
      p.label('BitChord', left, sh * 0.94, sw * 0.048, INK, 'left', 'bold')
      p.label('REPLAY 2026', sw - left, sh * 0.94, sw * 0.031, INK, 'right', 'mono')
    }
    p.glint(0, 0, sw, sh, seg(u, 1.9, 2.77))
  })
}
export function finale(p: Frame, u: number) {
  const { w, h } = p
  p.wash(INK)
  const s = Math.min(w, h) * 0.123
  let n = 0
  for (let i = 0; i <= w + s; i += s)
    for (let j = 0; j <= h + s; j += s) {
      if (i > s && j > s && i < w - s && j < h - s) continue
      const k = elastic(u + 0.24 - (i / w + j / h) * 0.12, 8, 0.86)
      const key = COVERS[n % COVERS.length]
      p.sleeve(key, i + s * 0.035 * Math.sin(u + i), j, s * k * 1.035, (1 - k) * 1.9)
      n++
    }
  tape(p, w, h, u)
  if (u < 3.24)
    for (const [a, b, x] of drift) {
      const dt = u - 0.27 - a * 0.4
      if (dt < 0) continue
      const xx = w * (0.5 + (a - 0.5) * dt * 1.8),
        yy = h * (0.525 - (b + 0.32) * dt * 1.45 + dt * dt * 0.7)
      p.at(xx, yy, x * dt * 10, 1, 1, () =>
        p.rect(
          -8,
          -4,
          16,
          10 * Math.cos(11 * dt),
          [GOLD, '#ff4f2e', '#334df9', '#2fc8a0'][Math.floor(x * 4)],
        ),
      )
    }
}
