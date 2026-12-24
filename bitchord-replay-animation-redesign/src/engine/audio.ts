/* Audio engine: embedded score + live analyser, with a 120 BPM synthetic fallback. */

export class AudioEngine {
  el: HTMLAudioElement;
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  freq: Uint8Array<ArrayBuffer> | null = null;
  muted = false;
  private attached = false;

  constructor(el: HTMLAudioElement) {
    this.el = el;
    this.el.preload = 'auto';
  }

  attach() {
    if (this.attached) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC: typeof AudioContext | undefined =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const src = this.ctx.createMediaElementSource(this.el);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;
      src.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      this.attached = true;
    } catch {
      // WebAudio unavailable — synthetic groove takes over.
    }
  }

  async play(from?: number) {
    this.attach();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        /* ignore */
      }
    }
    if (typeof from === 'number') {
      try {
        this.el.currentTime = from;
      } catch {
        /* ignore */
      }
    }
    try {
      await this.el.play();
    } catch {
      /* autoplay blocked — timeline still runs on the clock */
    }
  }

  pause() {
    this.el.pause();
  }

  seek(t: number) {
    try {
      this.el.currentTime = t;
    } catch {
      /* ignore */
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.el.muted = m;
  }

  /** Returns bass / mid energy and a beat pulse for the current time. */
  sample(t: number, playing: boolean): { bass: number; mid: number; beat: number; live: boolean } {
    if (!playing) return { bass: 0, mid: 0.12, beat: 0, live: false };
    let bass = 0;
    let mid = 0;
    let live = false;
    if (this.analyser && this.freq && playing && !this.el.paused && !this.el.muted) {
      this.analyser.getByteFrequencyData(this.freq);
      for (let i = 0; i < 8; i++) bass += this.freq[i];
      bass /= 8 * 255;
      for (let i = 10; i < 36; i++) mid += this.freq[i];
      mid /= 26 * 255;
      live = true;
    }
    // Synthetic 120 BPM groove (beats land on 0.02 + k * 0.5s in the score)
    const ph = (((t - 0.02) / 0.5) % 1 + 1) % 1;
    const syn = Math.exp(-ph * 6.5) * 0.72;
    const synMid = 0.22 + 0.22 * Math.sin(t * 4.2);
    bass = Math.max(bass, syn * 0.85);
    mid = Math.max(mid, synMid);
    const beat = Math.max(0, Math.exp(-ph * 5.5) * 0.9, live ? Math.max(0, bass - 0.3) * 1.2 : 0);
    return { bass, mid, beat, live };
  }
}
