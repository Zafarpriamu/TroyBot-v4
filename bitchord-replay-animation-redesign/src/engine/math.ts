/* Core math, easing and colour helpers for the Replay 26 engine. */

export const TAU = Math.PI * 2;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const fract = (v: number) => v - Math.floor(v);

export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut3 = (t: number) => {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
};
export const easeOut5 = (t: number) => {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 5);
};
export const easeIn3 = (t: number) => {
  t = clamp(t);
  return t * t * t;
};
export const easeIn5 = (t: number) => {
  t = clamp(t);
  return t * t * t * t * t;
};
export const easeInOut3 = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeInOut5 = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
};
export const easeExpo = (t: number) => {
  t = clamp(t);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
};
export const easeBack = (t: number, s = 1.45) => {
  t = clamp(t);
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};

/** Analytic damped spring (0 -> 1 with overshoot). Pure function of progress. */
export const springEase = (p: number, k = 6.5, w = 9.5) => {
  p = clamp(p);
  if (p >= 1) return 1;
  return 1 - Math.exp(-k * p) * Math.cos(w * p);
};

/** Gravity-flavoured fall with a tiny settle bounce. p in [0, 1.4]. */
export const fallEase = (p: number) => {
  if (p <= 0) return 0;
  if (p < 1) return Math.pow(p, 2.3);
  const q = Math.min(0.4, p - 1);
  return 1 - Math.abs(Math.sin(q * Math.PI * 3)) * Math.exp(-q * 8) * 0.06;
};

/** 0 -> 1 -> 0 envelope centred on `center` (rise before, decay after). */
export const envelope = (t: number, center: number, rise: number, decay: number) => {
  if (t <= center - rise || t >= center + decay) return 0;
  if (t <= center) return smooth((t - (center - rise)) / rise);
  return 1 - smooth((t - center) / decay);
};

export function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(h: string): [number, number, number] {
  if (h.charAt(0) === '#') {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = h.match(/\d+/g) || ['0', '0', '0'];
  return [parseInt(m[0], 10) || 0, parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0];
}

export function lerpColor(a: string, b: string, t: number) {
  t = clamp(t);
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}

export function lerpColorStops(stops: [number, string][], t: number) {
  t = clamp(t);
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, c0] = stops[i];
    const [p1, c1] = stops[i + 1];
    if (t >= p0 && t <= p1) return lerpColor(c0, c1, (t - p0) / (p1 - p0));
  }
  return stops[stops.length - 1][1];
}

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');
