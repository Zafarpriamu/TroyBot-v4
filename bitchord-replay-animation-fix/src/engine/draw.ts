import { amplitude, type Art } from './assets'
import { COVERS } from './data'
import { TAU, clamp, elastic, mix, rng, wave } from './math'

export const INK = '#10100f',
  WHITE = '#fff9e9',
  GOLD = '#ffce21',
  PAPER = '#f6efdd'
export type Ctx = CanvasRenderingContext2D
type Align = 'left' | 'center' | 'right'
type Face = 'bold' | 'black' | 'serif' | 'normal' | 'mono' | 'medium' | 'headline'
const styles: Record<Face, [string, string, number]> = {
  bold: ['900', 'Tight', -0.032],
  black: ['400', 'Archivo', -0.05],
  serif: ['italic 400', 'Instrument', -0.023],
  headline: ['800', 'Tight', -0.028],
  medium: ['600', 'DM', -0.021],
  normal: ['800', 'DM', -0.022],
  mono: ['700', 'Space', 0.065],
}

/** All dimensions use the same short-edge unit, including card export. Positive y
 * ALWAYS means down for type, mosaic bitmaps and projected sleeve positions. */
export class Frame {
  c: Ctx
  art: Art
  w: number
  h: number
  t: number
  beat: number
  wide: boolean
  idle: number
  still: boolean
  constructor(c: Ctx, art: Art, w: number, h: number, t: number, idle = 0, still = false) {
    this.c = c
    this.art = art
    this.w = w
    this.h = h
    this.t = t
    this.wide = w / h >= 1.19
    this.beat = 0.7 * wave(t) + 0.3 * amplitude(t, 0)
    this.idle = idle
    this.still = still
  }
  at(x: number, y: number, rotation: number, sx: number, sy: number, draw: () => void) {
    if (Math.abs(sx * sy) < 0.00001) return
    const c = this.c
    c.save()
    c.translate(x, y)
    c.rotate(rotation)
    c.scale(sx, sy)
    draw()
    c.restore()
  }
  alpha(a: number, draw: () => void) {
    if (a <= 0) return
    this.c.save()
    this.c.globalAlpha *= clamp(a)
    draw()
    this.c.restore()
  }
  camera(x: number, y: number, zoom: number, rot: number, draw: () => void) {
    this.at(x, y, rot, zoom, zoom, () => {
      this.c.translate(-x, -y)
      draw()
    })
  }
  rect(x: number, y: number, w: number, h: number, color: string, r = 0) {
    const c = this.c
    c.fillStyle = color
    if (r) {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fill()
    } else c.fillRect(x, y, w, h)
  }
  circle(x: number, y: number, r: number, color: string) {
    if (r <= 0) return
    const c = this.c
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
  }
  oval(x: number, y: number, rx: number, ry: number, r: number, color: string, lw = 2, start = 0, end = TAU) {
    if (Math.min(rx, ry) <= 0) return
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, rx, ry, r, start, end)
    c.strokeStyle = color
    c.lineWidth = lw
    c.stroke()
  }
  line(x1: number, y1: number, x2: number, y2: number, stroke: string, width = 2) {
    const c = this.c
    c.beginPath()
    c.moveTo(x1, y1)
    c.lineTo(x2, y2)
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
  wash(base: string, light?: string, x = 0.47, y = 0.39, r = 0.87) {
    const { w, h, c } = this
    if (!light) {
      this.rect(0, 0, w, h, base)
      return
    }
    const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, Math.max(w, h) * r)
    g.addColorStop(0, light)
    g.addColorStop(1, base)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }
  font(face: Face, size: number, spacing?: number) {
    const [weight, family, kern] = styles[face]
    const c = this.c
    c.font = `${weight} ${size}px ${family}, sans-serif`
    c.letterSpacing = `${(spacing ?? kern) * size}px`
  }
  label(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: Align = 'left',
    face: Face = 'normal',
    space?: number,
    maxWidth?: number,
  ) {
    if (size <= 0) return
    const c = this.c
    this.font(face, size, space)
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    if (maxWidth) c.fillText(text, x, y, maxWidth)
    else c.fillText(text, x, y)
  }
  /** Optical bounding boxes, not em boxes, keep type locked to the printed art. */
  fit(
    text: string,
    x: number,
    y: number,
    bw: number,
    bh: number,
    color: string,
    face: Face = 'bold',
    align: Align = 'left',
    stretch = false,
    spacing?: number,
  ) {
    if (bw < 0.5 || bh < 0.5 || !text) return
    const c = this.c
    this.font(face, 212, spacing)
    c.textBaseline = 'alphabetic'
    c.textAlign = 'left'
    c.fillStyle = color
    const metrics = c.measureText(text)
    const width = metrics.actualBoundingBoxRight + metrics.actualBoundingBoxLeft
    const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
    if (!width || !height) return
    const sx = stretch ? bw / width : Math.min(bw / width, bh / height)
    const sy = stretch ? bh / height : sx
    const left = align === 'center' ? x - (width * sx) / 2 : align === 'right' ? x - width * sx : x
    this.at(left, y, 0, sx, sy, () =>
      c.fillText(text, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent),
    )
  }
  rise(
    text: string,
    x: number,
    y: number,
    bw: number,
    bh: number,
    color: string,
    t: number,
    face: Face = 'bold',
    align: Align = 'left',
    stretch = false,
  ) {
    if (t <= 0) return
    const c = this.c
    const k = elastic(t, 12, 0.88)
    const sx = align === 'center' ? x - bw / 2 : align === 'right' ? x - bw : x
    c.save()
    c.beginPath()
    c.rect(sx - 20, y - bh * 0.13, bw + 40, bh * 1.23)
    c.clip()
    const dy = (1 - k) * bh * 1.25
    if (t < 0.27 && !this.still)
      this.alpha(0.12 * clamp(1 - t / 0.27), () =>
        this.fit(text, x, y + dy * 1.45, bw, bh, color, face, align, stretch),
      )
    this.fit(text, x, y + dy, bw, bh, color, face, align, stretch)
    c.restore()
  }
  image(id: string, x: number, y: number, w: number, h = w) {
    const img = (w < 99 ? this.art[`${id}-small`] : null) ?? this.art[id]
    if (img) this.c.drawImage(img, x, y, w, h)
  }
  sleeve(id: string, x: number, y: number, size: number, angle = 0, pitch = 1, shadow = false) {
    if (size <= 0.25 || Math.abs(pitch) < 0.001) return
    this.at(x, y, angle, Math.max(0.025, Math.abs(pitch)), 1, () => {
      if (shadow) this.rect(-size * 0.48, -size * 0.465, size, size, '#10090754')
      this.image(id, -size / 2, -size / 2, size)
      const c = this.c
      c.strokeStyle = '#ffffff3d'
      c.lineWidth = Math.max(1, size * 0.005)
      c.strokeRect(-size * 0.495, -size * 0.495, size * 0.99, size * 0.99)
    })
  }
  cover(i: number) {
    return COVERS[((i % COVERS.length) + COVERS.length) % COVERS.length]
  }
  disc(x: number, y: number, r: number, angle: number, label = GOLD, key?: string) {
    const c = this.c
    if (r <= 0) return
    this.at(x, y, angle, r / 200, r / 200, () => {
      this.image('record', -200, -200, 400)
      this.circle(0, 0, 71, label)
      if (key) {
        c.save()
        c.beginPath()
        c.arc(0, 0, 70, 0, TAU)
        c.clip()
        this.image(key, -71, -71, 142)
        c.restore()
      } else {
        this.label('BitChord', 0, -34, 19, INK, 'center', 'bold')
        this.label('REPLAY 2026', 0, 34, 10.5, INK, 'center', 'mono')
      }
      this.oval(0, 0, 65, 65, 0, '#1113', 1.6)
      this.circle(0, 0, 9, INK)
      this.circle(0, 0, 4.2, PAPER)
    })
  }
  star(x: number, y: number, size: number, color: string, angle = 0, slim = 0.78) {
    if (size <= 0) return
    const c = this.c
    this.at(x, y, angle, size * slim, size, () => {
      c.beginPath()
      c.moveTo(0, -1)
      c.bezierCurveTo(0.14, -0.25, 0.25, -0.12, 1, 0)
      c.bezierCurveTo(0.25, 0.12, 0.14, 0.25, 0, 1)
      c.bezierCurveTo(-0.14, 0.25, -0.25, 0.12, -1, 0)
      c.bezierCurveTo(-0.25, -0.12, -0.14, -0.25, 0, -1)
      c.fillStyle = color
      c.fill()
    })
  }
  burst(x: number, y: number, r: number, color: string, turn = 0, n = 18, depth = 0.76) {
    if (r <= 0) return
    const c = this.c
    c.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = turn + (i * Math.PI) / n,
        rad = (i % 2 === 0 ? 1 : depth) * r
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  // The moving edge of a paint pen. Each sample has a pressure and a tiny
  // repeatable deviation, even in high-resolution output.
  stroke(points: number[][], width: number, color: string, progress = 1, seed = 718) {
    const c = this.c,
      rnd = rng(seed)
    const n = Math.min(Math.floor(progress * points.length), points.length)
    if (n < 2) return
    const l: number[][] = [],
      r: number[][] = []
    for (let i = 0; i < n; i++) {
      const [x, y] = points[i],
        a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)]
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1
      const f = i / n,
        v = width * (0.23 + 0.72 * Math.sin(Math.PI * f) ** 0.46) * (0.87 + 0.21 * rnd()) * 0.52
      const jitter = (rnd() - 0.5) * width * 0.14
      l.push([x + ((v + jitter) * dy) / d, y - ((v + jitter) * dx) / d])
      r.push([x + ((-v + jitter) * dy) / d, y - ((-v + jitter) * dx) / d])
    }
    c.fillStyle = color
    c.beginPath()
    for (const pt of l) c.lineTo(pt[0], pt[1])
    for (let i = n - 1; i >= 0; i--) c.lineTo(r[i][0], r[i][1])
    c.closePath()
    c.fill()
  }
  underline(x: number, y: number, w: number, color: string, p = 1, lw = 13) {
    const pts = Array.from({ length: 105 }, (_, i) => {
      const q = i / 104
      return [x + w * q, y + w * (0.04 * (1 - q) - 0.053 * Math.sin(q * 2.7))]
    })
    this.stroke(pts, lw, color, p)
  }
  marks(x: number, y: number, r: number, color: string, rotation = 0) {
    this.at(x, y, rotation, r, r, () => {
      const c = this.c
      c.fillStyle = color
      for (let i = 0; i < 3; i++)
        this.at(0, 0, (i - 1) * 0.6, 1, i === 1 ? 1 : 0.82, () => {
          c.beginPath()
          c.moveTo(0, -0.4)
          c.quadraticCurveTo(-0.06, -0.53, -0.085, -1.13)
          c.quadraticCurveTo(0.02, -1.24, 0.105, -1.14)
          c.quadraticCurveTo(0.094, -0.78, 0, -0.4)
          c.fill()
        })
    })
  }
  // A fixed layer above the camera, as on the Bang Motion stage rig.
  texture(strength = 0.115) {
    const { c, w, h, art } = this
    const tile = 647
    c.save()
    c.globalAlpha = strength
    for (let x = 0; x < w; x += tile)
      for (let y = 0; y < h; y += tile) c.drawImage(art.grain, x, y, tile, tile)
    c.restore()
  }
  glint(x: number, y: number, w: number, h: number, progress: number) {
    if (progress <= 0 || progress >= 1) return
    const c = this.c
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    const a = x + mix(-0.5, 1.25, progress) * w
    const g = c.createLinearGradient(a, y, a + w * 0.19, y + h * 0.075)
    g.addColorStop(0, '#ffffff00')
    g.addColorStop(0.5, '#ffffff63')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(x, y, w, h)
    c.restore()
  }
  waveBars(x: number, y: number, width: number, height: number, color: string, count = 68, t = this.t) {
    const rand = rng(354),
      s = width / count
    for (let i = 0; i < count; i++) {
      const level = amplitude(t, Math.abs((2 * i) / count - 1) * 23)
      const heightScale = 0.13 + 0.52 * rand() + 0.09 * Math.sin(i * 0.65 + t * 3)
      const h =
        height *
        (heightScale * (0.5 + 0.36 * Math.sin(i / 5 + t * 5) ** 2) + 0.51 * level) *
        (0.88 + 0.12 * this.beat)
      this.rect(x + s * i, y - h * 0.5, s * 0.58, h, color)
    }
  }
}
