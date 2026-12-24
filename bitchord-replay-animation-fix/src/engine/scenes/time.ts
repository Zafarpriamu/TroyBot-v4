import { Frame, GOLD, INK, WHITE } from '../draw'
import { GENRES } from '../data'
import { TAU, blend, clamp, elastic, mix, out, rng, seg, step } from '../math'

const rand = rng(1408)
const towers = Array.from({ length: 121 }, (_, i) => ({
  x: (i % 11) - 5,
  z: Math.floor(i / 11) - 5,
  seed: rand(),
  tone: Math.floor(rand() * 5),
})).filter((b) => b.x * b.x + b.z * b.z <= 37)
const stars = Array.from({ length: 82 }, () => [rand(), rand(), rand()])
const hours = [12, 9, 7, 5, 4, 3, 4, 6, 8, 10, 9, 11, 10, 12, 13, 11, 10, 13, 15, 17, 19, 21, 23, 28]

export function biggestDay(p: Frame, u: number) {
  const { w, h, wide, c, beat } = p
  const x = wide ? w * 0.061 : w * 0.076,
    cx = wide ? w * 0.745 : w * 0.5,
    cy = wide ? h * 0.697 : h * 0.807
  const cam = step(u, -0.34, 2.62)
  const unit = Math.min(wide ? w * 0.043 : w * 0.091, h * (wide ? 0.113 : 0.059))
  p.wash('#2228ce', '#546afe', 0.72 + 0.115 * Math.sin(u), 0.55, 1)
  for (const [a, b, s] of stars) p.circle(a * w, (b * h - u * (10 + 9 * s) + h) % h, s * 2.1, '#fff9')
  // Depth-sort the 11 x 11 vinyl skyline, then crane toward the high point.
  const theta = 0.35 + cam * 0.51 + u * 0.046
  const ca = Math.cos(theta),
    sa = Math.sin(theta)
  const items = towers
    .map((b) => ({ ...b, px: b.x * ca - b.z * sa, pz: b.x * sa + b.z * ca }))
    .sort((a, b) => a.pz - b.pz)
  const cols = ['#9678ff', '#758aff', '#6758ee', '#5951fd', '#a081ee']
  const iso = 0.405 - 0.084 * cam
  const peakHeight = Math.min(wide ? 458 : h * 0.259, unit * 6.9) * elastic(u - 1.22, 8, 0.73)
  const height = peakHeight * (1 + 0.03 * beat)
  const zoom = 0.84 + 0.16 * cam
  const topY = cy - zoom * height
  p.camera(cx, cy, zoom, 0, () => {
    for (const b of items) {
      const peak = b.x === 0 && b.z === 0
      const progress = elastic(u - 0.064 * Math.hypot(b.x, b.z) - b.seed * 0.22 + 0.48, 10, 0.67)
      const H = peak
        ? height
        : unit * (0.29 + 1.3 * b.seed + 0.125 * Math.sin(u * 5 + b.z + b.x) + 0.16 * beat) * progress
      const S = unit * 0.413,
        tx = cx + unit * b.px,
        ty = cy + unit * b.pz * iso
      const col = peak ? '#fff2ca' : cols[b.tone]
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([dx, dz]) => [tx + S * (dx * ca - dz * sa), ty + S * (dx * sa + dz * ca) * iso])
      for (let f = 1; f < 3; f++) {
        const a = corners[f],
          d = corners[(f + 1) % 4]
        c.beginPath()
        c.moveTo(a[0], a[1])
        c.lineTo(d[0], d[1])
        c.lineTo(d[0], d[1] - H)
        c.lineTo(a[0], a[1] - H)
        c.closePath()
        c.fillStyle = peak ? (f === 1 ? '#ffc42f' : '#ffe680') : blend(col, '#16128d', f === 1 ? 0.69 : 0.28)
        c.fill()
        if (peak) for (let j = 18; j < H; j += 18) p.line(a[0], a[1] - j, d[0], d[1] - j, '#12134739', 2)
      }
      c.beginPath()
      for (const pt of corners) c.lineTo(pt[0], pt[1] - H)
      c.closePath()
      c.fillStyle = col
      c.fill()
    }
  })
  if (u > 1.42) {
    const k = elastic(u - 1.42)
    p.star(cx, topY - 14, 37 * k, GOLD, 0.6 * u)
    p.oval(cx, topY, 91 * k, 32 * k, -0.17, WHITE, 4, -u, TAU - u - 0.74)
    p.star(cx + 88, topY - 34, k * 16, WHITE, -u)
  }
  const start = wide ? h * 0.21 : h * 0.065,
    ww = wide ? w * 0.401 : w * 0.838
  p.rise('Your biggest day', x, start, ww, wide ? 65 : h * 0.049, WHITE, u + 0.12, 'headline')
  const dateTop = start + (wide ? 94 : h * 0.073),
    dateH = Math.min(ww * 0.258, h * (wide ? 0.196 : 0.123))
  p.rise('14 August', x, dateTop, ww, dateH, GOLD, u - 0.35, 'bold', 'left', true)
  const bottom = dateTop + dateH + (wide ? 68 : h * 0.052)
  p.underline(x + 7, dateTop + dateH + 17, ww * 0.86, WHITE, seg(u, 0.92, 1.49), 11)
  p.rise(
    `${Math.round(612 * out(seg(u, 1.07, 2.68)))} minutes`,
    x,
    bottom,
    ww * 0.947,
    wide ? 84 : h * 0.065,
    WHITE,
    u - 0.93,
    'headline',
  )
  p.rise(
    'Daily average: 132 minutes',
    x,
    bottom + Math.min(wide ? 111 : h * 0.088, ww * 0.203),
    ww * 0.94,
    wide ? 39 : h * 0.032,
    '#f5f2ff',
    u - 1.75,
    'medium',
  )
}

export function skyClock(p: Frame, u: number) {
  const { c, w, h, wide, t, beat } = p
  const q = seg(u, 0.08, 3.89),
    hour = Math.round(23 * (0.5 - 0.5 * Math.cos(Math.PI * q)))
  const warm = step(q, 0.06, 0.36) * (1 - step(q, 0.62, 0.93))
  const glow = step(q, 0.31, 0.51) * (1 - step(q, 0.63, 0.8))
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, blend(blend('#151447', '#e86151', warm), '#1a52eb', glow))
  g.addColorStop(0.57, blend(blend('#383189', '#ff9474', warm), '#7f9cf5', glow))
  g.addColorStop(0.91, blend('#da678e', '#ffe486', warm))
  g.addColorStop(1, '#f8af5b')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (const [a, b, r] of stars)
    p.alpha((1 - warm) * (0.59 + 0.38 * Math.sin(t * 3 + r * 12)), () =>
      p.star(a * w, b * h * 0.86, r * 5.3 + 1, WHITE),
    )
  const cx = wide ? w * 0.71 : w * 0.5,
    cy = wide ? h * 0.484 : h * 0.628,
    r = Math.min(wide ? w * 0.205 : w * 0.397, h * (wide ? 0.37 : 0.261))
  const sunAngle = TAU * q * 0.77 + Math.PI * 0.67,
    sx = cx + r * 1.19 * Math.cos(sunAngle),
    sy = cy + r * 1.19 * Math.sin(sunAngle)
  p.circle(sx, sy, r * 0.25, GOLD)
  p.oval(sx, sy, r * 0.31, r * 0.31, 0, '#ffdf8b9e', 3)
  if (q > 0.73) p.circle(sx + r * 0.102, sy - r * 0.077, r * 0.232, '#211d59')
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(0, h)
    for (let i = 0; i <= w + 12; i += 12) {
      const a = (i / w) * TAU + u * (0.17 + j * 0.053)
      c.lineTo(
        i,
        h * (0.863 + 0.049 * j) + h * (0.042 * Math.sin(a * 1.4 + j * 5) + 0.016 * Math.cos(3 * a + j)),
      )
    }
    c.lineTo(w, h)
    c.closePath()
    c.fillStyle = ['#3d3382', '#272359', '#12132f'][j]
    c.fill()
  }
  const shade = c.createLinearGradient(0, 0, wide ? w * 0.63 : 0, wide ? 0 : h * 0.46)
  shade.addColorStop(0, '#0c114c95')
  shade.addColorStop(1, '#0c114c00')
  p.alpha(warm, () => {
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  })
  const intro = elastic(u + 0.22, 7, 0.87)
  p.camera(cx, cy, 0.7 + 0.3 * intro, 0, () => {
    p.disc(cx, cy, r * 0.86, t * 0.27, GOLD)
    p.oval(cx, cy, r * 0.938, r * 0.938, 0, '#fff9e980', 2)
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU - Math.PI / 2
      const sc = i % 4 ? 1 : 0.98
      const inner = r * sc * 0.933,
        outer = r * (i % 4 ? 0.953 : 0.982)
      p.line(
        cx + Math.cos(a) * inner,
        cy + Math.sin(a) * inner,
        cx + Math.cos(a) * outer,
        cy + Math.sin(a) * outer,
        WHITE,
        i % 4 ? 1.4 : 3.7,
      )
    }
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * TAU - Math.PI / 2
      const lit = hour === i
      const segments = Math.floor(hours[i] * 0.38 * clamp((u + 0.17) * 2) + 2 * beat)
      p.at(cx, cy, a, 1, 1, () => {
        for (let j = 0; j < segments; j++)
          p.rect(
            r * (0.997 + j * 0.024),
            -r * 0.05,
            r * 0.019,
            r * 0.1,
            lit ? GOLD : i <= hour ? '#fff9e9' : '#ffffff60',
          )
      })
    }
    p.circle(cx, cy, r * 0.64, '#161520')
    const hand = ((hour + 0.5) / 24) * TAU - Math.PI / 2
    p.circle(cx + r * 0.884 * Math.cos(hand), cy + r * 0.884 * Math.sin(hand), r * 0.042, GOLD)
    p.label(
      `${((hour + 11) % 12) + 1} ${hour < 12 ? 'AM' : 'PM'}`,
      cx,
      cy,
      r * 0.39,
      GOLD,
      'center',
      'bold',
      -0.032,
      r * 1.08,
    )
    if (hour === 23) p.label('PEAK HOUR', cx, cy + r * 0.305, r * 0.084, WHITE, 'center', 'mono', 0.085)
    else p.waveBars(cx - r * 0.28, cy + r * 0.304, r * 0.56, r * 0.112, WHITE, 26)
  })
  const x = wide ? w * 0.074 : w * 0.5,
    y = wide ? h * 0.277 : h * 0.079,
    width = wide ? w * 0.376 : w * 0.793
  const pivot = wide ? 'left' : 'center'
  const s = step(u, 3.03, 3.62)
  if (s < 1)
    p.alpha(1 - s, () => {
      p.rise('Follow', x, y - s * 50, width, wide ? 160 : h * 0.109, WHITE, u + 0.12, 'bold', pivot)
      p.rise(
        'the sun',
        x,
        y + (wide ? 172 : h * 0.12) - s * 58,
        width,
        wide ? 168 : h * 0.118,
        GOLD,
        u - 0.04,
        'serif',
        pivot,
      )
    })
  p.rise('You’re a', x, y, width, wide ? 129 : h * 0.09, WHITE, u - 3.34, 'headline', pivot)
  p.rise(
    'night owl',
    x,
    y + (wide ? 153 : h * 0.105),
    width,
    wide ? 205 : h * 0.13,
    GOLD,
    u - 3.47,
    'serif',
    pivot,
  )
  p.star(wide ? w * 0.39 : w * 0.86, y - h * 0.045, 32 + 8 * beat, WHITE, t * 0.38)
}

// Facets are projected from the visible hemisphere, not a static ball texture.
function ball(p: Frame, x: number, y: number, r: number, tone: string, index: number, u: number) {
  const { c } = p
  if (r < 1) return
  const g = c.createRadialGradient(x - r * 0.38, y - r * 0.4, 0, x, y, r)
  g.addColorStop(0, blend(tone, '#ffffff', 0.85))
  g.addColorStop(0.39, tone)
  g.addColorStop(1, blend(tone, '#12021f', 0.6))
  c.save()
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fillStyle = g
  c.fill()
  c.clip()
  const lat = r >= 170 ? 11 : 8,
    lon = lat * 2
  const edges = new Path2D()
  for (let i = 0; i < lat; i++) {
    const phi = (i / lat - 0.5) * Math.PI,
      b = ((i + 1) / lat - 0.5) * Math.PI
    for (let j = 0; j < lon; j++) {
      const a = (j * TAU) / lon + u * 0.76 + index,
        k = a + TAU / lon
      if (Math.cos((a + k) * 0.5) < -0.1) continue
      const light = Math.sin(a * 3 + i * 0.47 + tint(index) + u) * 0.15 + 0.12 * Math.cos(i * 22 + j * 41)
      const sparkle = Math.pow(Math.max(0, Math.cos(a - 2 * phi + u * 0.88) * Math.sin(i * 33 + j * 9)), 8)
      const left = Math.sin(a),
        right = Math.sin(k),
        top = y + r * Math.sin(phi),
        bottom = y + r * Math.sin(b),
        dx = r * Math.cos(phi),
        dx2 = r * Math.cos(b)
      const x0 = x + dx * left,
        x1 = x + dx * right,
        x2 = x + dx2 * right,
        x3 = x + dx2 * left
      c.beginPath()
      c.moveTo(x0, top)
      c.lineTo(x1, top)
      c.lineTo(x2, bottom)
      c.lineTo(x3, bottom)
      c.closePath()
      c.fillStyle =
        light > 0 ? `rgba(255,255,255,${clamp(light + sparkle * 0.87)})` : `rgba(21,3,23,${-light})`
      c.fill()
      edges.moveTo(x0, top)
      edges.lineTo(x1, top)
      edges.lineTo(x2, bottom)
    }
  }
  c.strokeStyle = '#1008125e'
  c.lineWidth = r * 0.008
  c.stroke(edges)
  c.restore()
}
const tint = (i: number) => i * 2.37
export function genres(p: Frame, u: number) {
  const { w, h, wide, c } = p
  p.wash('#f9a2c5', '#ffe7df', 0.38 + 0.13 * Math.sin(u), 0.45)
  const points = wide
    ? [
        [0.5, 0.54, 0.137],
        [0.765, 0.624, 0.115],
        [0.225, 0.654, 0.104],
        [0.916, 0.327, 0.074],
        [0.084, 0.358, 0.069],
      ]
    : [
        [0.32, 0.375, 0.237],
        [0.708, 0.574, 0.202],
        [0.251, 0.711, 0.17],
        [0.794, 0.303, 0.137],
        [0.641, 0.847, 0.146],
      ]
  const titleTop = h * 0.068,
    titleHeight = Math.min(h * (wide ? 0.109 : 0.081), w * 0.115)
  const titleWidth = Math.min(wide ? w * 0.58 : w * 0.85, titleHeight * 7.75)
  GENRES.forEach((item, i) => {
    const [a, b, s] = points[i],
      delay = [0, 0.29, 0.52, 0.77, 1.02][i]
    const local = u + 0.507 - delay
    const k = elastic(local, 7.5, 0.69),
      r = s * Math.min(w, h * (wide ? 1.96 : 0.622))
    const sway = Math.exp(-Math.max(0, local) * 2) * Math.sin(local * 5) * 0.6
    const x = w * a + r * (0.05 * Math.sin(u * 2 + i * 3) + sway * (i % 2 ? -1 : 1)),
      y = mix(-r, b * h, k) + r * 0.036 * Math.cos(u * 3 + i)
    if (local <= 0) return
    c.save()
    c.beginPath()
    c.rect(0, 0, w, h)
    c.rect(w * 0.5 - titleWidth * 0.52, titleTop - 12, titleWidth * 1.04, titleHeight + 24)
    c.clip('evenodd')
    p.line(w * a, -1, x, y, INK, 2)
    c.restore()
    p.rect(x - r * 0.087, y - r * 1.057, r * 0.174, r * 0.12, INK)
    ball(p, x, y, r, item.color, i, u)
    const size = Math.max(20, r * 0.286)
    p.at(x, y, -0.09 + 0.035 * (i % 3), 1, 1, () => {
      p.rect(-0.9 * r, -size * 0.78, r * 1.8, size * 1.15, INK)
      p.label(item.name, 0, -size * 0.2, size, WHITE, 'center', 'headline', -0.023, r * 1.68)
      p.rect(-r * 0.47, size * 0.36, r * 0.94, size * 1.15, WHITE)
      p.label(
        `${Math.round(item.pct * out(seg(local, 0.43, 2.12)))}%`,
        0,
        size * 0.95,
        size * 1.03,
        INK,
        'center',
        'bold',
      )
    })
    p.star(
      x - r * 0.633,
      y - r * 0.659,
      r * (0.15 + 0.125 * Math.sin(i * 5 + u * 2.67) ** 4),
      WHITE,
      0.18 * u,
    )
    p.star(x + r * 0.82, y + r * 0.32, r * 0.128, WHITE, -0.22 * u)
  })
  p.rise('You have a type', w * 0.5, titleTop, titleWidth, titleHeight, INK, u - 0.76, 'bold', 'center')
}
