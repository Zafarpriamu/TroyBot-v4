/* Drawing primitives: 3D perspective tiles/boxes, odometer counters, kinetic type, shatter transitions. */
import { TAU, clamp, lerp, springEase, easeOut5, easeIn3, rng } from './math';

export const FONT = '"Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif';
export const SERIF = '"Instrument Serif",Georgia,"Times New Roman",serif';

export interface FrameState {
  ctx: CanvasRenderingContext2D;
  dpr: number;
  W: number;
  H: number;
  t: number;
  lt: number;
  dur: number;
  beat: number;
  bass: number;
  mid: number;
  mx: number;
  my: number;
  covers: HTMLCanvasElement[];
  imgs: Record<string, HTMLImageElement>;
  slow: boolean;
  freq: Uint8Array<ArrayBuffer> | null;
  live: boolean;
}

export const G: FrameState = {
  ctx: null as unknown as CanvasRenderingContext2D,
  dpr: 2,
  W: 540,
  H: 960,
  t: 0,
  lt: 0,
  dur: 5,
  beat: 0,
  bass: 0,
  mid: 0,
  mx: 0,
  my: 0,
  covers: [],
  imgs: {},
  slow: false,
  freq: null,
  live: false,
};

/* ------------------------------------------------------------------ */
/* 2D helpers                                                          */
/* ------------------------------------------------------------------ */

export function rrect(x: number, y: number, w: number, h: number, r: number) {
  const ctx = G.ctx;
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fillBg(color: string) {
  const ctx = G.ctx;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, G.W, G.H);
}

/** Soft radial glow blob. */
export function glow(x: number, y: number, r: number, color: string, alpha = 1) {
  if (alpha <= 0.004 || r <= 0) return;
  const ctx = G.ctx;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function ring(x: number, y: number, r: number, color: string, lw = 2, alpha = 1) {
  if (alpha <= 0.004 || r <= 0) return;
  const ctx = G.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** Rounded label pill. Returns its width. */
export function drawPill(
  text: string,
  x: number,
  y: number,
  o: {
    size?: number;
    bg: string;
    fg: string;
    alpha?: number;
    align?: 'left' | 'center' | 'right';
    padX?: number;
    h?: number;
    weight?: number;
    border?: string;
    tracking?: number;
  },
): number {
  const ctx = G.ctx;
  const size = o.size ?? 14;
  const weight = o.weight ?? 800;
  ctx.save();
  ctx.globalAlpha = clamp(o.alpha ?? 1);
  ctx.font = `${weight} ${size}px ${FONT}`;
  const ls = ctx as unknown as { letterSpacing?: string };
  if ('letterSpacing' in ctx) ls.letterSpacing = `${o.tracking ?? 0.08}em`;
  const tw = ctx.measureText(text).width;
  const padX = o.padX ?? size * 0.95;
  const h = o.h ?? size * 2.15;
  const w = tw + padX * 2;
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  rrect(x0, y - h / 2, w, h, h / 2);
  ctx.fillStyle = o.bg;
  ctx.fill();
  if (o.border) {
    ctx.strokeStyle = o.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = o.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y + size * 0.05);
  ctx.restore();
  return w;
}

/* ------------------------------------------------------------------ */
/* 3D camera + projection                                              */
/* ------------------------------------------------------------------ */

export interface Cam {
  cx: number;
  cy: number;
  yaw: number;
  pitch: number;
  zoom: number;
  focal: number;
  tx: number;
  ty: number;
  tz: number;
}

export function makeCam(p: Partial<Cam>): Cam {
  return { cx: G.W / 2, cy: G.H / 2, yaw: 0, pitch: 0, zoom: 1, focal: 1000, tx: 0, ty: 0, tz: 0, ...p };
}

export interface Proj {
  x: number;
  y: number;
  s: number;
  d: number;
}

/** Perspective projection. World y is up, +z is away from camera, pitch > 0 looks down. */
export function project(c: Cam, x: number, y: number, z: number): Proj {
  x -= c.tx;
  y -= c.ty;
  z -= c.tz;
  const cy = Math.cos(c.yaw);
  const sy = Math.sin(c.yaw);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const cp = Math.cos(c.pitch);
  const sp = Math.sin(c.pitch);
  const y2 = y * cp + z1 * sp;
  const z2 = -y * sp + z1 * cp;
  const s = c.focal / Math.max(60, c.focal + z2);
  return { x: c.cx + x1 * s * c.zoom, y: c.cy - y2 * s * c.zoom, s: s * c.zoom, d: z2 };
}

/** Rotate a vector by Euler angles (Rz then Rx then Ry). */
export function rot3(x: number, y: number, z: number, rx: number, ry: number, rz: number): [number, number, number] {
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y2 = y1 * cx - z * sx;
  const z2 = y1 * sx + z * cx;
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
}

const LIGHT: [number, number, number] = [-0.42, 0.62, -0.66];

export interface QuadOpts {
  gloss?: number;
  shade?: number;
  srcSize?: number;
  backCover?: HTMLCanvasElement | null;
  rim?: number;
}

/**
 * Draw a textured quad in 3D given its centre and half-extent vectors (ax = +X edge, ay = +Y edge).
 * Front faces show the cover; back faces show a dark sleeve (or `backCover`).
 */
export function drawQuad3D(
  cam: Cam,
  px: number,
  py: number,
  pz: number,
  ax: [number, number, number],
  ay: [number, number, number],
  cover: HTMLCanvasElement | null,
  alpha: number,
  o?: QuadOpts,
) {
  if (alpha <= 0.012) return;
  const ctx = G.ctx;
  const A = project(cam, px - ax[0] + ay[0], py - ax[1] + ay[1], pz - ax[2] + ay[2]);
  const B = project(cam, px + ax[0] + ay[0], py + ax[1] + ay[1], pz + ax[2] + ay[2]);
  const C = project(cam, px - ax[0] - ay[0], py - ax[1] - ay[1], pz - ax[2] - ay[2]);
  const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
  if (Math.abs(cross) < 0.6) return;
  const front = cross > 0;
  const sz = o?.srcSize ?? 100;
  const a = (B.x - A.x) / sz;
  const b = (B.y - A.y) / sz;
  const c = (C.x - A.x) / sz;
  const d = (C.y - A.y) / sz;
  const dpr = G.dpr;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.setTransform(a * dpr, b * dpr, c * dpr, d * dpr, A.x * dpr, A.y * dpr);
  if (front && cover) {
    ctx.drawImage(cover, 0, 0, sz, sz);
    const sh = o?.shade ?? 1;
    if (sh > 1.002) {
      ctx.fillStyle = `rgba(255,255,255,${clamp((sh - 1) * 0.9, 0, 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, sz, sz);
    } else if (sh < 0.998) {
      ctx.fillStyle = `rgba(4,4,16,${clamp((1 - sh) * 0.95, 0, 0.74).toFixed(3)})`;
      ctx.fillRect(0, 0, sz, sz);
    }
    const gl = o?.gloss ?? 0;
    if (gl > 0.012) {
      const gr = ctx.createLinearGradient(0, 0, sz, sz);
      gr.addColorStop(0, `rgba(255,255,255,${clamp(gl * 0.95, 0, 0.8).toFixed(3)})`);
      gr.addColorStop(0.42, `rgba(255,255,255,${clamp(gl * 0.22, 0, 0.4).toFixed(3)})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, sz, sz);
    }
    const rim = o?.rim ?? 0;
    if (rim > 0.01) {
      ctx.strokeStyle = `rgba(255,255,255,${clamp(rim, 0, 0.6).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, sz - 2, sz - 2);
    }
  } else if (front) {
    ctx.fillStyle = '#1A1B22';
    ctx.fillRect(0, 0, sz, sz);
  } else if (o?.backCover) {
    ctx.drawImage(o.backCover, 0, 0, sz, sz);
  } else {
    ctx.fillStyle = '#232639';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, sz, sz * 0.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = sz * 0.028;
    ctx.strokeRect(sz * 0.12, sz * 0.12, sz * 0.76, sz * 0.76);
    ctx.fillStyle = 'rgba(245,196,25,0.9)';
    ctx.beginPath();
    ctx.arc(sz * 0.5, sz * 0.5, sz * 0.07, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Euler-oriented square tile in 3D with automatic lighting. */
export function drawTile3D(
  cam: Cam,
  coverIdx: number,
  x: number,
  y: number,
  z: number,
  size: number,
  rx: number,
  ry: number,
  rz: number,
  alpha: number,
  o?: QuadOpts,
) {
  const h = size / 2;
  const ax = rot3(h, 0, 0, rx, ry, rz);
  const ay = rot3(0, h, 0, rx, ry, rz);
  const n = rot3(0, 0, 1, rx, ry, rz);
  const dot = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
  const shade = (o?.shade ?? 1) * (0.93 + 0.2 * dot);
  const cover = G.covers[((coverIdx % G.covers.length) + G.covers.length) % G.covers.length];
  drawQuad3D(cam, x, y, z, ax, ay, cover, alpha, { ...o, shade });
}

/** Fill a projected quad. */
export function fillQuad3D(cam: Cam, pts: [number, number, number][], color: string, alpha = 1) {
  const ctx = G.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = project(cam, pts[i][0], pts[i][1], pts[i][2]);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Axis-aligned box standing on y = 0, with yaw-based face culling. */
export function drawBox3D(
  cam: Cam,
  cx: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  top: string,
  sideA: string,
  sideB: string,
  alpha = 1,
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const sy = Math.sin(cam.yaw);
  const cyw = Math.cos(cam.yaw);
  if (sy > 0) {
    fillQuad3D(cam, [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], sideA, alpha);
  } else {
    fillQuad3D(cam, [[x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0]], sideB, alpha);
  }
  if (cyw > 0) {
    fillQuad3D(cam, [[x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0]], sideA, alpha);
  } else {
    fillQuad3D(cam, [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], sideB, alpha);
  }
  fillQuad3D(cam, [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], top, alpha);
}

/* ------------------------------------------------------------------ */
/* 2D tiles (fast path for small / background tiles)                   */
/* ------------------------------------------------------------------ */

const SMALL: HTMLCanvasElement[] = [];

function smallCover(idx: number, src: HTMLCanvasElement): HTMLCanvasElement {
  const hit = SMALL[idx];
  if (hit && (hit as unknown as { _src: HTMLCanvasElement })._src === src) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  c.getContext('2d')!.drawImage(src, 0, 0, 64, 64);
  (c as unknown as { _src: HTMLCanvasElement })._src = src;
  SMALL[idx] = c;
  return c;
}

export function drawTile(
  coverIdx: number,
  x: number,
  y: number,
  sz: number,
  alpha = 1,
  rot = 0,
  scaleX = 1,
  scaleY = 1,
  shadow = 0,
  gloss = 0,
) {
  if (alpha <= 0.012 || sz < 1) return;
  const ctx = G.ctx;
  const idx = ((coverIdx % G.covers.length) + G.covers.length) % G.covers.length;
  const img = G.covers[idx];
  if (shadow <= 0 && sz <= 56 && gloss <= 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    ctx.drawImage(smallCover(idx, img), -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  if (shadow > 0) {
    ctx.shadowColor = `rgba(0,0,18,${Math.min(0.45, shadow * 0.35)})`;
    ctx.shadowBlur = shadow * 18;
    ctx.shadowOffsetY = shadow * 8;
  }
  const r = Math.max(1.5, sz * 0.09);
  rrect(-sz / 2, -sz / 2, sz, sz, r);
  ctx.save();
  ctx.clip();
  ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
  if (gloss > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${clamp(gloss, 0, 0.55)})`;
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
  }
  ctx.restore();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Typography                                                          */
/* ------------------------------------------------------------------ */

/** Masked line-by-line kinetic headline reveal. `p` is 0..1 over the reveal. */
export function drawKinetic(
  lines: string[],
  x: number,
  y: number,
  o: {
    size: number;
    color: string;
    weight?: number;
    p: number;
    stagger?: number;
    lineH?: number;
    align?: 'left' | 'center' | 'right';
    font?: string;
    italic?: boolean;
    alpha?: number;
    tracking?: number;
  },
) {
  const ctx = G.ctx;
  const n = lines.length;
  const st = o.stagger ?? 0.16;
  const span = Math.max(0.05, 1 - st * (n - 1));
  const lh = o.size * (o.lineH ?? 1.06);
  ctx.save();
  ctx.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 800} ${o.size}px ${o.font ?? FONT}`;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'top';
  if (o.tracking) {
    const ls = ctx as unknown as { letterSpacing?: string };
    if ('letterSpacing' in ctx) ls.letterSpacing = `${o.tracking}em`;
  }
  ctx.fillStyle = o.color;
  for (let i = 0; i < n; i++) {
    const lp = easeOut5(clamp((o.p - i * st) / span));
    if (lp <= 0.001) continue;
    const ly = y + i * lh;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, ly - o.size * 0.14, G.W + 80, lh * 1.2);
    ctx.clip();
    ctx.globalAlpha = clamp(o.alpha ?? 1) * clamp(lp * 2.4);
    ctx.fillText(lines[i], x, ly + (1 - lp) * lh * 1.08);
    ctx.restore();
  }
  ctx.restore();
}

export interface CounterOpts {
  size: number;
  color: string;
  weight?: number;
  align?: 'left' | 'center' | 'right';
  alpha?: number;
  prefix?: string;
  suffix?: string;
  font?: string;
  cellH?: number;
  minDigits?: number;
  shadow?: string;
  tracking?: number;
  prefixWeight?: number;
  suffixWeight?: number;
}

/**
 * Mechanical odometer counter. `value` is continuous; digits roll with true carry
 * (a higher column only moves while the column below it wraps 9 -> 0).
 */
export function drawCounter(value: number, x: number, y: number, o: CounterOpts) {
  const ctx = G.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(o.alpha ?? 1);
  const weight = o.weight ?? 900;
  const font = `${weight} ${o.size}px ${o.font ?? FONT}`;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cellW = ctx.measureText('0').width * 1.02;
  const cellH = o.cellH ?? o.size * 1.1;
  const v = Math.max(0, value);
  let intStr = Math.floor(v).toString();
  if (o.minDigits) intStr = intStr.padStart(o.minDigits, '0');
  const n = intStr.length;
  const commaW = cellW * 0.34;

  type Col = { kind: 'digit'; k: number } | { kind: 'comma' };
  const cols: Col[] = [];
  for (let i = 0; i < n; i++) {
    const k = n - 1 - i;
    cols.push({ kind: 'digit', k });
    if (k > 0 && k % 3 === 0) cols.push({ kind: 'comma' });
  }

  // mechanical carry fractions per column
  const fracs: number[] = [];
  let carry = v - Math.floor(v);
  for (let k = 0; k < n; k++) {
    if (k === 0) fracs[k] = carry;
    else {
      carry = clamp((carry - 0.9) * 10);
      fracs[k] = carry;
    }
  }

  // prefix / suffix
  let preW = 0;
  let sufW = 0;
  if (o.prefix) {
    ctx.font = `${o.prefixWeight ?? 600} ${o.size * 0.92}px ${o.font ?? FONT}`;
    preW = ctx.measureText(o.prefix).width;
  }
  if (o.suffix) {
    ctx.font = `${o.suffixWeight ?? 600} ${o.size * 0.92}px ${o.font ?? FONT}`;
    sufW = ctx.measureText(o.suffix).width;
  }
  const numW = cols.reduce((s, c) => s + (c.kind === 'digit' ? cellW : commaW), 0);
  const totalW = preW + numW + sufW;
  let curX = o.align === 'center' ? x - totalW / 2 : o.align === 'right' ? x - totalW : x;

  ctx.fillStyle = o.color;
  if (o.shadow) {
    ctx.shadowColor = o.shadow;
    ctx.shadowBlur = o.size * 0.16;
  }
  if (o.prefix) {
    ctx.font = `${o.prefixWeight ?? 600} ${o.size * 0.92}px ${o.font ?? FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(o.prefix, curX, y + o.size * 0.04);
    curX += preW;
  }
  ctx.font = font;
  for (const c of cols) {
    if (c.kind === 'comma') {
      ctx.textAlign = 'center';
      ctx.fillText(',', curX + commaW / 2, y + o.size * 0.02);
      curX += commaW;
    } else {
      const p10 = Math.pow(10, c.k);
      const q = v / p10;
      const base = Math.floor(q) % 10;
      const frac = fracs[c.k];
      const next = (base + 1) % 10;
      const cx = curX + cellW / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(curX - 0.5, y - cellH / 2, cellW + 1, cellH);
      ctx.clip();
      ctx.textAlign = 'center';
      if (frac > 0.002) {
        ctx.fillText(String(base), cx, y + frac * cellH);
        ctx.fillText(String(next), cx, y - (1 - frac) * cellH);
      } else {
        ctx.fillText(String(base), cx, y);
      }
      ctx.restore();
      curX += cellW;
    }
  }
  if (o.suffix) {
    ctx.font = `${o.suffixWeight ?? 600} ${o.size * 0.92}px ${o.font ?? FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(o.suffix, curX, y + o.size * 0.04);
  }
  ctx.restore();
}

/** Measure the width a counter would occupy (for laying out suffixes). */
export function counterWidth(value: number, o: { size: number; weight?: number; minDigits?: number; prefix?: string; suffix?: string }) {
  const ctx = G.ctx;
  ctx.save();
  ctx.font = `${o.weight ?? 900} ${o.size}px ${FONT}`;
  const cellW = ctx.measureText('0').width * 1.02;
  let intStr = Math.floor(Math.max(0, value)).toString();
  if (o.minDigits) intStr = intStr.padStart(o.minDigits, '0');
  const n = intStr.length;
  let w = n * cellW + Math.floor((n - 1) / 3) * cellW * 0.34;
  if (o.prefix) {
    ctx.font = `600 ${o.size * 0.92}px ${FONT}`;
    w += ctx.measureText(o.prefix).width;
  }
  if (o.suffix) {
    ctx.font = `600 ${o.size * 0.92}px ${FONT}`;
    w += ctx.measureText(o.suffix).width;
  }
  ctx.restore();
  return w;
}

/** Top chrome: Replay 26 (left) / BitChord (right). */
export function drawChrome(light: boolean, alpha = 1) {
  const ctx = G.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(alpha) * 0.95;
  ctx.fillStyle = light ? '#FFFFFF' : '#111114';
  ctx.beginPath();
  ctx.arc(27, 36, 4, 0, TAU);
  ctx.fillStyle = '#F5C419';
  ctx.fill();
  ctx.fillStyle = light ? '#FFFFFF' : '#111114';
  ctx.font = `700 17px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Replay 26', 39, 36);
  ctx.textAlign = 'right';
  ctx.fillText('BitChord', G.W - 32, 36);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Shatter portrait transition                                         */
/* ------------------------------------------------------------------ */

const SHATTER_N = 6;
const SHATTER: { r: number; c: number; delay: number; ox: number; oy: number; rot: number; sc: number }[] = [];
{
  const R = rng(777);
  for (let r = 0; r < SHATTER_N; r++) {
    for (let c = 0; c < SHATTER_N; c++) {
      const dxc = c - (SHATTER_N - 1) / 2;
      const dyc = r - (SHATTER_N - 1) / 2;
      const dist = clamp(Math.hypot(dxc, dyc) / (SHATTER_N * 0.62));
      SHATTER.push({
        r,
        c,
        delay: dist * 0.34 + R() * 0.14,
        ox: (dxc / (SHATTER_N / 2)) * (120 + R() * 170),
        oy: (dyc / (SHATTER_N / 2)) * (120 + R() * 170) - 26,
        rot: (R() - 0.5) * 2.4,
        sc: 0.35 + R() * 0.55,
      });
    }
  }
}

export function drawShatter(img: HTMLImageElement | undefined, x: number, y: number, size: number, p: number, mode: 'in' | 'out') {
  if (!img || !img.complete || img.naturalWidth <= 0) return;
  const ctx = G.ctx;
  const N = SHATTER_N;
  const cs = size / N;
  const sw = img.naturalWidth / N;
  const sh = img.naturalHeight / N;
  for (const tl of SHATTER) {
    if (mode === 'in') {
      const lp = clamp((p - tl.delay) / 0.5);
      if (lp <= 0) continue;
      const e = springEase(lp, 7, 9);
      const sc = lerp(tl.sc, 1, easeOut5(lp));
      ctx.save();
      ctx.globalAlpha = clamp(lp * 2.4);
      ctx.translate(x + tl.c * cs + cs / 2 + tl.ox * (1 - e), y + tl.r * cs + cs / 2 + tl.oy * (1 - e));
      ctx.rotate(tl.rot * (1 - e));
      ctx.scale(sc, sc);
      ctx.drawImage(img, tl.c * sw, tl.r * sh, sw, sh, -cs / 2, -cs / 2, cs + 0.7, cs + 0.7);
      ctx.restore();
    } else {
      const lp = clamp((p - tl.delay * 0.35) / 0.45);
      if (lp <= 0) {
        ctx.drawImage(img, tl.c * sw, tl.r * sh, sw, sh, x + tl.c * cs, y + tl.r * cs, cs + 0.7, cs + 0.7);
        continue;
      }
      const e = easeIn3(lp);
      const al = 1 - Math.pow(lp, 0.65);
      if (al <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = al;
      ctx.translate(x + tl.c * cs + cs / 2 + tl.ox * 1.9 * e, y + tl.r * cs + cs / 2 + tl.oy * 1.9 * e + e * e * 170);
      ctx.rotate(tl.rot * e * 1.6);
      const sc = lerp(1, tl.sc, e);
      ctx.scale(sc, sc);
      ctx.drawImage(img, tl.c * sw, tl.r * sh, sw, sh, -cs / 2, -cs / 2, cs + 0.7, cs + 0.7);
      ctx.restore();
    }
  }
}

export function drawGridLines(x: number, y: number, size: number, alpha: number) {
  const ctx = G.ctx;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 1;
  const N = 8;
  const cs = size / N;
  for (let i = 1; i < N; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * cs, y);
    ctx.lineTo(x + i * cs, y + size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + i * cs);
    ctx.lineTo(x + size, y + i * cs);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw a portrait image inside a rounded frame (with fallback tint). */
export function drawPortrait(img: HTMLImageElement | undefined, x: number, y: number, size: number, fallback: string) {
  const ctx = G.ctx;
  ctx.save();
  rrect(x, y, size, size, 14);
  ctx.clip();
  if (img && img.complete && img.naturalWidth > 0) {
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x, y, size, size);
  } else {
    ctx.fillStyle = fallback;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}
