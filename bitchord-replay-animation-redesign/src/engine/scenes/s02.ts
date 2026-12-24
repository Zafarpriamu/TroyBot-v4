/* S2 — "48,213 Minutes" (5.0 -> 10.2s)
 * A double ring of 96 standing sleeves topples inward like dominoes in a circular chain reaction.
 * Wave 1 (inner ring) 0.55 -> 1.70s, wave 2 (outer ring) 1.70 -> 2.90s, odometer lands at 3.55s.
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  easeIn3,
  easeInOut3,
  easeExpo,
  springEase,
  fallEase,
  rng,
  lerpColor,
  envelope,
} from '../math';
import {
  G,
  drawQuad3D,
  drawKinetic,
  drawCounter,
  drawChrome,
  drawPill,
  makeCam,
  project,
  ring,
  FONT,
} from '../draw';

const R1 = 186;
const R2 = 228;
const N1 = 44;
const N2 = 52;
const SPREAD = 0.55;

interface DCard {
  ring: number;
  i: number;
  a: number;
  cover: number;
  t0: number;
  w: number;
}

const CARDS: DCard[] = [];
(() => {
  const R = rng(48213);
  for (let i = 0; i < N1; i++) {
    CARDS.push({ ring: 0, i, a: (i / N1) * TAU, cover: 1 + ((R() * 15) | 0), t0: 0.55, w: TAU / 1.15 });
  }
  for (let i = 0; i < N2; i++) {
    CARDS.push({ ring: 1, i, a: (i / N2) * TAU + 0.07, cover: 1 + ((R() * 15) | 0), t0: 1.7, w: TAU / 1.2 });
  }
})();

interface DrawCard {
  d: number;
  x: number;
  y: number;
  z: number;
  ax: [number, number, number];
  ay: [number, number, number];
  cover: number;
  alpha: number;
  shade: number;
  landed: number;
  bx: number;
  bz: number;
  a: number;
}

const LIST: DrawCard[] = [];

export function renderS2() {
  const { W, H, lt, beat, mx, my, ctx } = G;
  const exit = invLerp(4.55, 5.2, lt);
  ctx.fillStyle = lerpColor('#F5C419', '#1632E8', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // radiant gold spotlight
  const sp = ctx.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, 430);
  sp.addColorStop(0, 'rgba(255,246,180,0.6)');
  sp.addColorStop(1, 'rgba(245,196,25,0)');
  ctx.fillStyle = sp;
  ctx.fillRect(0, 0, W, H);

  const camP = easeInOut3(invLerp(0.25, 3.35, lt));
  const cam = makeCam({
    cx: W / 2,
    cy: H * 0.5 + 24,
    focal: 860,
    zoom: lerp(1.36, 0.99, camP) * (1 + beat * 0.012),
    pitch: lerp(0.5, 1.02, camP) + my * 0.05,
    yaw: lerp(-0.42, 0.3, camP) + mx * 0.1 + lt * 0.02,
    ty: 14,
  });

  LIST.length = 0;
  for (const c of CARDS) {
    const R = c.ring === 0 ? R1 : R2;
    const ein = springEase(invLerp(0, 0.5, lt - c.i * 0.004 - c.ring * 0.12), 6, 8);
    const phi = c.w * (lt - c.t0);
    const p = (phi - c.a) / SPREAD;
    const theta = (Math.PI / 2) * fallEase(clamp(p, 0, 1.4));
    const rOff = 420 * (1 - ein);
    const lift = 130 * (1 - ein);
    const rr = R + rOff;
    const sa = Math.sin(c.a);
    const ca = Math.cos(c.a);
    const st = Math.sin(theta);
    const ct = Math.cos(theta);
    const hw = 16;
    const hh = 18;
    // cards stand facing outward and topple inward, landing cover-up
    const rad = rr - hh * st;
    const cx3 = ca * rad;
    const cy3 = hh * ct + lift;
    const cz3 = sa * rad;
    const ax: [number, number, number] = [-sa * hw, 0, ca * hw];
    const ay: [number, number, number] = [-ca * hh * st, hh * ct, -sa * hh * st];
    const pr = project(cam, cx3, cy3, cz3);
    LIST.push({
      d: pr.d,
      x: cx3,
      y: cy3,
      z: cz3,
      ax,
      ay,
      cover: c.cover,
      alpha: clamp(ein * 1.5) * (1 - exit * 0.9),
      shade: 0.93 + 0.17 * ct,
      landed: p,
      bx: ca * rr,
      bz: sa * rr,
      a: c.a,
    });
  }
  LIST.sort((a, b) => b.d - a.d);

  for (const c of LIST) {
    let x = c.x;
    let y = c.y;
    let z = c.z;
    let alpha = c.alpha;
    if (exit > 0) {
      const e = easeIn3(exit);
      x += Math.cos(c.a) * 300 * e;
      z += Math.sin(c.a) * 300 * e;
      y += 300 * e;
      alpha *= 1 - smooth(invLerp(0.45, 1, exit));
    }
    drawQuad3D(cam, x, y, z, c.ax, c.ay, G.covers[c.cover], alpha, {
      shade: c.shade,
      gloss: 0.05 + 0.25 * envelope(lt, 3.55, 0.01, 0.5),
      rim: 0.07,
    });
    // landing dust ring
    if (c.landed > 1 && c.landed < 1.4) {
      const lp = (c.landed - 1) / 0.4;
      const bp = project(cam, c.bx, 2, c.bz);
      ring(bp.x, bp.y, 4 + 17 * lp, '#FFFFFF', 2 * (1 - lp) + 0.3, (1 - lp) * 0.6 * alpha);
    }
  }

  // centre readout
  const c0 = project(cam, 0, 0, 0);
  const numA = easeOut3(invLerp(2.3, 2.7, lt)) * (1 - exit);
  if (numA > 0.01) {
    const g = ctx.createRadialGradient(c0.x, c0.y, 8, c0.x, c0.y, 190);
    g.addColorStop(0, 'rgba(255,248,205,0.92)');
    g.addColorStop(1, 'rgba(255,248,205,0)');
    ctx.save();
    ctx.globalAlpha = numA;
    ctx.fillStyle = g;
    ctx.fillRect(c0.x - 190, c0.y - 190, 380, 380);
    ctx.restore();

    const sc = 1 + beat * 0.03 + envelope(lt, 3.55, 0.001, 0.45) * 0.07;
    ctx.save();
    ctx.translate(c0.x, c0.y - 6);
    ctx.scale(sc, sc);
    const mins = 48213 * easeExpo(invLerp(2.45, 3.55, lt));
    drawCounter(mins, 0, -16, { size: 66, color: '#111114', weight: 900, align: 'center', alpha: numA });
    ctx.globalAlpha = numA * 0.9;
    ctx.fillStyle = '#111114';
    ctx.font = `700 23px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('minutes', 0, 42);
    ctx.restore();

    const pillP = springEase(invLerp(3.55, 4.0, lt), 7, 9);
    if (pillP > 0.01) {
      drawPill('48,213 ÷ 1,440 = 33.48 DAYS', c0.x, c0.y + 92 + (1 - pillP) * 16, {
        size: 12.5,
        bg: '#111114',
        fg: '#F5C419',
        align: 'center',
        alpha: clamp(pillP * 1.5) * (1 - exit),
      });
    }
  }

  // completion shockwave
  const sw = invLerp(3.55, 4.25, lt);
  if (sw > 0 && sw < 1) {
    const e = easeOut3(sw);
    ring(c0.x, c0.y, 40 + 340 * e, '#FFFFFF', 5 * (1 - sw) + 0.5, (1 - sw) * 0.9);
    ring(c0.x, c0.y, 20 + 250 * e, '#111114', 3 * (1 - sw) + 0.4, (1 - sw) * 0.35);
  }

  // headlines
  const swapOut = smooth(invLerp(3.6, 3.92, lt));
  const swapIn = invLerp(3.88, 4.3, lt);
  drawKinetic(['One minute', 'led to another.'], 34, 82, {
    size: 44,
    color: '#111114',
    weight: 800,
    p: invLerp(0.05, 0.5, lt),
    stagger: 0.22,
    alpha: (1 - swapOut) * (1 - exit),
  });
  drawKinetic(["That's 33½ days", 'without a pause.'], 34, 82, {
    size: 42,
    color: '#111114',
    weight: 800,
    p: swapIn,
    stagger: 0.22,
    alpha: (1 - exit) * (1 - swapOut * 0.0),
  });

  drawChrome(false, 1 - exit * 0.4);
}
