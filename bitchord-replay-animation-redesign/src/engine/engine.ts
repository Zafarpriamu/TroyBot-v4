/* ReplayEngine — timeline, scene dispatch, overlays (comet mote, chapter bloom, vignette),
 * audio sync, adaptive DPR and poster export. Every frame is a pure function of time. */
import { CHAPTERS, DUR, CARD_SAVES, SPARK_ANCHORS, chapterIndex, chapterEnd } from './data';
import { G } from './draw';
import { clamp, lerp, invLerp, TAU } from './math';
import { loadImages, buildCovers, type ImgMap } from './assets';
import { AudioEngine } from './audio';
import { renderS1 } from './scenes/s01';
import { renderS2 } from './scenes/s02';
import { renderS3 } from './scenes/s03';
import { renderS4 } from './scenes/s04';
import { renderS5 } from './scenes/s05';
import { renderS6, renderS7 } from './scenes/s06';
import { renderS8 } from './scenes/s08';
import { renderS9 } from './scenes/s09';
import { renderS10 } from './scenes/s10';
import { renderS11 } from './scenes/s11';
import { renderS12 } from './scenes/s12';
import { renderS13 } from './scenes/s13';

export const W = 540;
export const H = 960;

export interface EngineState {
  started: boolean;
  playing: boolean;
  time: number;
  chapter: number;
  saveReady: boolean;
  finale: boolean;
  ended: boolean;
  muted: boolean;
}

const RENDERERS: (() => void)[] = [
  renderS1,
  renderS2,
  renderS3,
  renderS4,
  renderS5,
  renderS6,
  renderS7,
  renderS8,
  renderS9,
  renderS10,
  renderS11,
  renderS12,
  renderS13,
];

export class ReplayEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  audio: AudioEngine;
  covers: HTMLCanvasElement[];
  imgs: ImgMap;

  dpr = 2;
  t = 0;
  playing = false;
  started = false;
  ended = false;

  private raf = 0;
  private lastNow = 0;
  private ema = 8;
  private qFrames = 0;
  private slow = false;
  private mxT = 0;
  private myT = 0;
  private mx = 0;
  private my = 0;
  private hideSpark = false;
  private lastSig = '';
  private errLogged = false;
  private destroyed = false;
  private onState: (s: EngineState) => void;
  private onFrame: (t: number) => void;

  constructor(canvas: HTMLCanvasElement, audioEl: HTMLAudioElement, opts: { onState: (s: EngineState) => void; onFrame: (t: number) => void }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.audio = new AudioEngine(audioEl);
    this.onState = opts.onState;
    this.onFrame = opts.onFrame;
    this.imgs = loadImages();
    this.covers = buildCovers(this.imgs);
    this.setDpr(2);
    this.render(3.62);
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------- playback control ---------------- */

  start(fromZero = false) {
    if (fromZero) {
      this.t = 0;
      this.ended = false;
    }
    this.started = true;
    this.playing = true;
    this.audio.play(fromZero ? 0 : this.t);
  }

  toggle() {
    if (!this.started) {
      this.start(false);
      return;
    }
    if (this.ended || this.t >= DUR - 0.04) {
      this.start(true);
      return;
    }
    this.playing = !this.playing;
    if (this.playing) this.audio.play(this.t);
    else this.audio.pause();
  }

  seek(t: number) {
    this.t = clamp(t, 0, DUR);
    this.ended = this.t >= DUR - 0.01;
    this.audio.seek(this.t);
    this.render(this.t);
    this.emit();
    this.onFrame(this.t);
  }

  setMuted(m: boolean) {
    this.audio.setMuted(m);
    this.emit();
  }

  setPointer(nx: number, ny: number) {
    this.mxT = clamp(nx, -1, 1);
    this.myT = clamp(ny, -1, 1);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.audio.pause();
  }

  /* ---------------- resolution ---------------- */

  private setDpr(nd: number) {
    nd = Math.round(nd * 100) / 100;
    if (nd === this.dpr) return;
    this.dpr = nd;
    this.canvas.width = Math.round(W * nd);
    this.canvas.height = Math.round(H * nd);
    this.ctx.setTransform(nd, 0, 0, nd, 0, 0);
    this.slow = this.dpr <= 1.21;
  }

  /* ---------------- main loop ---------------- */

  private loop = (now: number) => {
    if (this.destroyed) return;
    if (!this.lastNow) this.lastNow = now;
    const dt = Math.min(0.05, (now - this.lastNow) / 1000);
    this.lastNow = now;

    if (this.playing) {
      const el = this.audio.el;
      if (!el.paused && !el.ended && Math.abs(el.currentTime - this.t) < 0.9) {
        this.t = el.currentTime;
      } else {
        this.t += dt;
      }
      if (this.t >= DUR) {
        this.t = DUR;
        this.playing = false;
        this.ended = true;
      }
    }
    this.mx += (this.mxT - this.mx) * 0.06;
    this.my += (this.myT - this.my) * 0.06;

    const t0 = performance.now();
    try {
      this.render(this.t);
    } catch (e) {
      if (!this.errLogged) {
        this.errLogged = true;
        console.error(e);
      }
    }
    const ft = performance.now() - t0;
    this.ema = this.ema * 0.92 + ft * 0.08;
    if (++this.qFrames > 45) {
      this.qFrames = 0;
      if (this.ema > 26 && this.dpr > 1.01) {
        this.setDpr(Math.max(1, this.dpr >= 2 ? 1.5 : this.dpr > 1.3 ? 1.2 : 1));
        this.ema = 9;
      }
    }
    this.emit();
    this.onFrame(this.t);
    this.raf = requestAnimationFrame(this.loop);
  };

  /* ---------------- state emission ---------------- */

  private emit() {
    const ci = chapterIndex(this.t);
    const cs = CARD_SAVES[ci];
    const saveReady = this.started && ci < 12 && this.t >= cs.win[0] && this.t <= cs.win[1];
    const finale = this.started && this.t >= 69.4;
    const sig = `${this.started}|${this.playing}|${ci}|${Math.floor(this.t)}|${saveReady}|${finale}|${this.ended}|${this.audio.muted}`;
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    this.onState({
      started: this.started,
      playing: this.playing,
      time: this.t,
      chapter: ci,
      saveReady,
      finale,
      ended: this.ended,
      muted: this.audio.muted,
    });
  }

  /* ---------------- rendering ---------------- */

  render(t: number) {
    t = clamp(t, 0, DUR);
    const ctx = this.ctx;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ci = chapterIndex(t);
    const ch = CHAPTERS[ci];
    const end = chapterEnd(ci);
    const s = this.audio.sample(t, this.playing);

    G.ctx = ctx;
    G.dpr = dpr;
    G.W = W;
    G.H = H;
    G.t = t;
    G.lt = t - ch.t;
    G.dur = end - ch.t;
    G.beat = s.beat;
    G.bass = s.bass;
    G.mid = s.mid;
    G.live = s.live;
    G.mx = this.mx;
    G.my = this.my;
    G.covers = this.covers;
    G.imgs = this.imgs;
    G.slow = this.slow;
    G.freq = this.audio.freq;

    RENDERERS[ci]();

    if (!this.hideSpark) this.drawSpark(t);
    this.drawChapterGlow(t);

    // cinema vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.36, W / 2, H * 0.5, H * 0.64);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(5,5,12,0.18)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  private sparkPos(tt: number): [number, number] {
    tt = clamp(tt, 0, DUR);
    for (let i = 0; i < SPARK_ANCHORS.length - 1; i++) {
      const a = SPARK_ANCHORS[i];
      const b = SPARK_ANCHORS[i + 1];
      if (tt <= b[0] || i === SPARK_ANCHORS.length - 2) {
        const p = clamp((tt - a[0]) / Math.max(0.001, b[0] - a[0]));
        const e = p * p * (3 - 2 * p);
        return [lerp(a[1], b[1], e), lerp(a[2], b[2], e) + Math.sin(tt * 1.7 + i) * 6];
      }
    }
    return [270, 480];
  }

  private drawSpark(t: number) {
    const ctx = this.ctx;
    const fade = clamp(invLerp(0, 0.6, t)) * (1 - invLerp(64.6, 66.4, t));
    if (fade <= 0.01) return;
    for (let k = 10; k >= 1; k--) {
      const tt = t - k * 0.065;
      if (tt < 0) continue;
      const sp = this.sparkPos(tt);
      ctx.save();
      ctx.globalAlpha = fade * (1 - k / 11) * 0.32;
      ctx.fillStyle = '#F5C419';
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], 3 + (1 - k / 11) * 4.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    const sp = this.sparkPos(t);
    const pulse = 1 + G.beat * 0.35;
    const g = ctx.createRadialGradient(sp[0], sp[1], 1, sp[0], sp[1], 32 * pulse);
    g.addColorStop(0, 'rgba(255,255,240,0.95)');
    g.addColorStop(0.25, 'rgba(245,196,25,0.85)');
    g.addColorStop(1, 'rgba(245,196,25,0)');
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp[0], sp[1], 32 * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#FFF7D6';
    ctx.beginPath();
    ctx.arc(sp[0], sp[1], 5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  private drawChapterGlow(t: number) {
    const ctx = this.ctx;
    const ci = chapterIndex(t);
    const since = t - CHAPTERS[ci].t;
    if (since > 0.45 || ci === 0) return;
    const a = (1 - since / 0.45) * 0.2;
    const g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 560);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------------- poster export ---------------- */

  saveCard(ci: number) {
    const c = CARD_SAVES[ci];
    if (!c) return;
    const prevDpr = this.dpr;
    const upscaled = prevDpr < 2;
    if (upscaled) this.setDpr(2);
    this.hideSpark = true;
    this.render(c.hero);
    const slug = CHAPTERS[ci].name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const name = ci === 12 ? 'bitchord-replay26-poster.png' : `bitchord-replay26-card${String(ci + 1).padStart(2, '0')}-${slug}.png`;
    this.canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, 'image/png');
    this.hideSpark = false;
    if (upscaled) this.setDpr(prevDpr);
    this.render(this.t);
  }
}
