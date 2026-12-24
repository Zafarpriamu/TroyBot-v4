import { preload, urls, type Art } from './assets'
import { CHAPTERS, DUR, chapterIndex, pad } from './data'
import { clamp } from './math'
import { paint } from './film'
import { downloadBlob } from './export'

const query = new URLSearchParams(location.search)
export const mode = { render: query.has('render'), clean: query.get('clean') === '1' }
export const INITIAL = {
  ready: false,
  playing: false,
  ended: false,
  time: 0,
  chapter: 0,
  muted: false,
  volume: 0.75,
}
export type PlayerState = typeof INITIAL

declare global {
  interface Window {
    __replay?: ReplayEngine
    VIDEO?: { w: number; h: number; duration: number }
    seek?: (t: number) => void
    buildAudio?: (ctx: BaseAudioContext) => Promise<void>
  }
}

export class ReplayEngine {
  canvas: HTMLCanvasElement
  art?: Art
  audio = new Audio()
  t = 0
  playing = false
  ready = false
  private gone = false
  private mutedValue = false
  private volumeValue = 0.75
  private frame = 0
  private lastDraw = 0
  private lastUI = -1
  private origin = 0
  private frameStats = { last: 0, samples: 0, elapsed: 0 }
  private pixelBudget = 3100000
  private fallback = false
  private cover = true
  private observer: ResizeObserver
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  private onState: (s: PlayerState) => void
  private onFrame: (t: number) => void
  private notify: (s: string) => void
  constructor(
    canvas: HTMLCanvasElement,
    onState: (s: PlayerState) => void,
    onFrame: (t: number) => void,
    notify: (s: string) => void,
  ) {
    this.canvas = canvas
    this.onState = onState
    this.onFrame = onFrame
    this.notify = notify
    this.audio.preload = 'auto'
    this.audio.src = urls.soundtrack
    this.audio.volume = this.volumeValue
    this.audio.onended = () => {
      if (this.playing) this.seek(DUR)
    }
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(canvas)
    this.resize()
    this.cover = !mode.render && !mode.clean && !this.reduced
    void preload()
      .then((art) => {
        if (this.gone) return
        this.art = art
        this.ready = true
        this.origin = performance.now()
        this.draw()
        this.emit()
        window.__replay = this
        window.VIDEO = { w: 1080, h: 1920, duration: DUR }
        window.seek = (t: number) => {
          this.pause()
          this.seek(t)
        }
        window.buildAudio = async (ctx: BaseAudioContext) => {
          const data = await fetch(urls.soundtrack).then((r) => r.arrayBuffer())
          const src = ctx.createBufferSource()
          src.buffer = await ctx.decodeAudioData(data)
          src.connect(ctx.destination)
          src.start(0)
        }
        if (this.cover) this.schedule()
      })
      .catch(() => {
        if (!this.gone) this.notify('Could not load the artwork. Reload to retry.')
      })
  }
  get chapter() {
    return chapterIndex(this.t)
  }
  get muted() {
    return this.mutedValue || !this.volumeValue
  }
  private emit() {
    this.lastUI = Math.floor(this.t * 10)
    this.onState({
      ready: this.ready,
      playing: this.playing,
      time: this.t,
      chapter: this.chapter,
      ended: this.t >= DUR,
      muted: this.muted,
      volume: this.volumeValue,
    })
    this.onFrame(this.t)
  }
  private fit() {
    const w = this.canvas.clientWidth || 1080,
      h = this.canvas.clientHeight || 1920
    const budget = this.playing ? this.pixelBudget : 3100000
    const d = mode.render ? 1 : Math.min(2, Math.max(1.2, devicePixelRatio), Math.sqrt(budget / (w * h)))
    const width = Math.round(w * d),
      height = Math.round(h * d)
    if (this.canvas.width === width && this.canvas.height === height) return false
    this.canvas.width = width
    this.canvas.height = height
    return true
  }
  private resize = () => {
    if (this.fit() && this.ready) this.draw()
  }
  // A sustained frame-rate dip reduces the backing store, never the clock.
  // Pause, render and still exports retain their original resolution.
  private adapt(now: number) {
    if (mode.render || this.pixelBudget <= 1152000) return
    const stats = this.frameStats,
      delta = now - stats.last
    stats.last = now
    if (delta > 0 && delta < 140) {
      stats.elapsed += delta
      stats.samples++
    }
    if (stats.samples < 20) return
    const average = stats.elapsed / stats.samples
    if (average > 31) {
      this.pixelBudget = Math.max(1152000, this.canvas.width * this.canvas.height * 0.57)
      this.fit()
    }
    stats.samples = 0
    stats.elapsed = 0
  }
  private draw(idle = 0) {
    if (this.art) paint(this.canvas, this.art, this.t, idle)
  }
  private schedule() {
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(this.loop)
  }
  private loop = (now: number) => {
    if (this.gone) return
    if (this.playing) {
      this.adapt(now)
      this.t = clamp(this.fallback ? (now - this.origin) / 1000 : this.audio.currentTime, 0, DUR)
      if (this.t >= DUR) {
        this.seek(DUR)
        return
      }
      this.draw()
      if (this.lastUI !== Math.floor(this.t * 10)) this.emit()
      else this.onFrame(this.t)
    } else if (this.cover && now - this.lastDraw > 1000 / 30) {
      this.draw((now - this.origin) / 1000)
      this.lastDraw = now
    }
    if (this.playing || this.cover) this.frame = requestAnimationFrame(this.loop)
  }
  start(fromZero = false) {
    if (fromZero) this.seek(0)
    this.play()
  }
  play() {
    if (this.playing || !this.ready) return
    if (this.t >= DUR - 0.01) this.seek(0)
    this.playing = true
    this.cover = false
    this.fallback = false
    this.frameStats.last = 0
    this.resize()
    this.audio.currentTime = this.t
    this.origin = performance.now() - this.t * 1000
    this.audio.play().catch((e) => {
      if (this.playing && !this.gone && e.name !== 'AbortError') {
        this.fallback = true
        this.origin = performance.now() - this.t * 1000
        this.notify('Audio unavailable. Playing silently.')
      }
    })
    this.emit()
    this.schedule()
  }
  pause() {
    this.playing = false
    this.cover = false
    this.audio.pause()
    cancelAnimationFrame(this.frame)
    this.resize()
    this.emit()
  }
  toggle() {
    if (this.playing) this.pause()
    else this.play()
  }
  seek(position: number) {
    if (!Number.isFinite(position)) return
    this.cover = false
    this.t = clamp(position, 0, DUR)
    this.origin = performance.now() - this.t * 1000
    if (this.t === DUR) {
      this.playing = false
      this.audio.pause()
      cancelAnimationFrame(this.frame)
      this.fit()
    }
    this.audio.currentTime = this.t
    this.draw()
    this.emit()
  }
  jump(index: number) {
    const i = index >= CHAPTERS.length ? 0 : Math.max(0, index)
    this.seek(CHAPTERS[i].t)
    this.play()
  }
  setVolume(n: number) {
    this.volumeValue = clamp(n)
    this.audio.volume = this.volumeValue
    this.mutedValue = n === 0
    this.audio.muted = this.mutedValue
    this.emit()
  }
  setMuted(b: boolean) {
    if (!b && !this.volumeValue) {
      this.volumeValue = 0.75
      this.audio.volume = this.volumeValue
    }
    this.mutedValue = b
    this.audio.muted = b
    this.emit()
  }
  async saveCard(kind: 'card' | 'frame' | 'poster') {
    const i = kind === 'poster' ? 12 : this.chapter
    const c = document.createElement('canvas')
    let t = CHAPTERS[i].hero
    if (kind === 'frame') {
      c.width = this.canvas.width
      c.height = this.canvas.height
      c.getContext('2d')!.drawImage(this.canvas, 0, 0)
    } else {
      if (i === 0 && this.t < 1.3) t = 0
      if (i === 5) t = 26.5 + Math.min(3, Math.floor((this.t - 26.5) / 1.5)) * 1.5 + 0.97
      c.width = 1080
      c.height = 1920
      paint(c, this.art!, t, 0, true)
    }
    const key =
      kind === 'frame' ? `frame-${Math.round(this.t * 1000)}` : i === 12 ? 'poster' : `card-${pad(i + 1)}`
    const blob = await new Promise<Blob>((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject()), 'image/png'),
    )
    downloadBlob(blob, `bitchord-replay-2026-${key}.png`)
  }
  destroy() {
    this.gone = true
    cancelAnimationFrame(this.frame)
    this.audio.onended = null
    this.audio.pause()
    this.observer.disconnect()
    if (window.__replay === this) {
      delete window.__replay
      delete window.seek
      delete window.VIDEO
      delete window.buildAudio
    }
  }
}
