/* S9 — "Glass Hours" (42.9 -> 48.7s)
 * The sleeve slides left, the vinyl slides out, and at the 44.0s drop three true-Z orbital rings burst open.
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  easeOut5,
  easeIn3,
  easeExpo,
  springEase,
  lerpColor,
  envelope,
} from '../math';
import { G, drawTile, drawTile3D, drawKinetic, drawCounter, drawChrome, makeCam, glow, rrect } from '../draw';

interface Orb {
  a0: number;
  rx: number;
  ry: number;
  ct: number;
  st: number;
  speed: number;
  zAmp: number;
  delay: number;
  cov: number;
  px: number;
  py: number;
  z: number;
  p: number;
  a: number;
  ep: number;
  sz: number;
}

const ORB_POOL: Orb[] = [];
{
  const ringsDef = [
    { n: 14, rx: 196, ry: 58, tilt: -0.22, speed: 0.92, zAmp: 170 },
    { n: 16, rx: 242, ry: 74, tilt: 0.14, speed: -0.68, zAmp: 210 },
    { n: 12, rx: 158, ry: 42, tilt: 0.34, speed: 1.24, zAmp: 138 },
  ];
  ringsDef.forEach((rg, ri) => {
    const ct = Math.cos(rg.tilt);
    const st = Math.sin(rg.tilt);
    for (let i = 0; i < rg.n; i++) {
      ORB_POOL.push({
        a0: (i / rg.n) * TAU + ri * 1.1,
        rx: rg.rx,
        ry: rg.ry,
        ct,
        st,
        speed: rg.speed,
        zAmp: rg.zAmp,
        delay: (i % 9) * 0.045 + ri * 0.06,
        cov: i % 5 === 0 ? 0 : (ri + i) % 3 === 0 ? 12 : 0,
        px: 0,
        py: 0,
        z: 0,
        p: 1,
        a: 0,
        ep: 0,
        sz: 22,
      });
    }
  });
}

let _vinyl: HTMLCanvasElement | null = null;
function vinylSprite(): HTMLCanvasElement {
  if (_vinyl) return _vinyl;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S * 2;
  c.height = S * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.translate(S / 2, S / 2);
  const vr = 114;
  g.fillStyle = '#0E0E12';
  g.beginPath();
  g.arc(0, 0, vr, 0, TAU);
  g.fill();
  for (let r = 0.88; r > 0.38; r -= 0.065) {
    g.strokeStyle = 'rgba(255,255,255,0.09)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, vr * r, 0, TAU);
    g.stroke();
  }
  const wg = g.createConicGradient(0, 0, 0);
  wg.addColorStop(0, 'rgba(255,255,255,0.22)');
  wg.addColorStop(0.14, 'rgba(255,255,255,0)');
  wg.addColorStop(0.5, 'rgba(255,255,255,0.2)');
  wg.addColorStop(0.64, 'rgba(255,255,255,0)');
  wg.addColorStop(1, 'rgba(255,255,255,0.22)');
  g.fillStyle = wg;
  g.beginPath();
  g.arc(0, 0, vr * 0.96, 0, TAU);
  g.fill();
  g.fillStyle = '#0F9884';
  g.beginPath();
  g.arc(0, 0, vr * 0.3, 0, TAU);
  g.fill();
  g.fillStyle = '#0B1D1B';
  g.beginPath();
  g.arc(0, 0, vr * 0.07, 0, TAU);
  g.fill();
  _vinyl = c;
  return c;
}

export function renderS9() {
  const { W, H, lt, beat, ctx } = G;
  const exit = invLerp(5.2, 5.8, lt);
  ctx.fillStyle = lerpColor('#0FA890', '#F4EFE2', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // studio caustic spotlight
  const sp = ctx.createRadialGradient(W / 2, 396, 30, W / 2, 396, 400);
  sp.addColorStop(0, 'rgba(130,255,232,0.36)');
  sp.addColorStop(1, 'rgba(15,168,144,0)');
  ctx.fillStyle = sp;
  ctx.fillRect(0, 0, W, H);

  // orbital pool update
  const orbEnter = springEase(invLerp(1.02, 1.72, lt), 6, 8);
  for (const o of ORB_POOL) {
    const a = o.a0 + lt * o.speed;
    const lx = Math.cos(a) * o.rx * orbEnter;
    const ly = Math.sin(a) * o.ry * orbEnter;
    const z = Math.sin(a) * o.zAmp;
    const tx = W / 2 + lx * o.ct - ly * o.st + exit * Math.cos(a) * 300;
    const ty = 398 + lx * o.st + ly * o.ct + exit * (Math.sin(a) * 220 - 120);
    const ep = springEase(clamp((lt - 1.05 - o.delay) / 0.7), 7, 9);
    o.px = lerp(W / 2, tx, ep);
    o.py = lerp(398, ty, ep);
    o.z = z;
    o.p = 1 / (1 - z / 680);
    o.a = a;
    o.ep = ep;
    o.sz = 26 * o.p * (0.35 + 0.65 * clamp(ep));
  }
  ORB_POOL.sort((a, b) => a.z - b.z);

  const drawOrb = (front: boolean) => {
    for (const o of ORB_POOL) {
      if (o.z >= 0 !== front) continue;
      if (G.slow && !front && Math.floor(o.a0 * 7) % 2 === 0) continue;
      drawTile(
        o.cov,
        o.px,
        o.py,
        o.sz,
        clamp((front ? 0.98 : 0.72) * (1 - exit * 0.9) * clamp(o.ep * 1.4)),
        o.a * 0.25,
        Math.abs(Math.sin(o.a)) * 0.65 + 0.35,
        1,
        front ? 0.1 : 0,
      );
    }
  };

  // floor confetti reflections
  for (let i = 0; i < 16; i += 2) {
    const c = CONFETTI_SMALL[i];
    drawTile(c.cover, W / 2 + c.x * 0.68, H - 110 + (i % 4) * 14, c.sz * 0.92, 0.7 * (1 - exit), c.rot, 1, 0.44, 0);
  }

  drawOrb(false);

  // sliding vinyl
  const slide = easeOut5(invLerp(0.18, 1.05, lt));
  const vx = lerp(W / 2, 344, slide) + exit * 140;
  const vy = 398;
  const vr = 114 * (1 - exit * 0.2);
  ctx.save();
  ctx.globalAlpha = (1 - exit) * 0.32;
  ctx.fillStyle = '#06302A';
  ctx.beginPath();
  ctx.ellipse(vx, vy + vr * 0.94, vr * 0.95, vr * 0.16, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 1 - exit;
  ctx.translate(vx, vy);
  ctx.rotate(lt * 2.4);
  ctx.drawImage(vinylSprite(), -128, -128, 256, 256);
  ctx.restore();
  // sparkle on the disc
  const spk = envelope(lt, 1.35, 0.2, 0.5);
  if (spk > 0.01) glow(vx - 34, vy - 40, 80, 'rgba(200,255,245,0.5)', spk * 0.8);

  // hero sleeve
  const covX = lerp(W / 2, 212, slide);
  const covS = (232 + beat * 8) * (1 - exit * 0.15);
  drawTile(0, covX, vy, covS, 1 - exit, 0, 1, 1, 0.25, 0.06);

  drawOrb(true);

  // title block
  const ta = invLerp(1.12, 1.6, lt);
  drawKinetic(['Glass Hours'], W / 2, 606, {
    size: 72,
    color: '#07221E',
    weight: 900,
    p: ta,
    align: 'center',
    alpha: 1 - exit,
  });
  const sub = easeOut3(invLerp(1.3, 1.7, lt)) * (1 - exit);
  ctx.save();
  ctx.globalAlpha = sub;
  ctx.fillStyle = '#07221E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 25px ${'"Inter Tight","Helvetica Neue",sans-serif'}`;
  ctx.fillText('Kofi Lumen', W / 2, 694);
  ctx.restore();
  const plays = 212 * easeExpo(invLerp(1.4, 2.6, lt));
  drawCounter(plays, W / 2, 730, {
    size: 18,
    color: 'rgba(7,34,30,0.86)',
    weight: 700,
    align: 'center',
    suffix: ' plays, all in orbit',
    alpha: easeOut3(invLerp(1.35, 1.7, lt)) * (1 - exit),
    suffixWeight: 600,
  });

  // drop burst rings at 44.0s (local 1.1)
  const drop = invLerp(1.1, 1.9, lt);
  if (drop > 0 && drop < 1) {
    const e = easeOut3(drop);
    ctx.save();
    ctx.globalAlpha = (1 - drop) * 0.8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4 * (1 - drop) + 0.5;
    ctx.beginPath();
    ctx.ellipse(W / 2, 398, 60 + 240 * e, 24 + 90 * e, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  drawKinetic(['You wore out', 'this one.'], 34, 82, {
    size: 42,
    color: '#FFFFFF',
    weight: 800,
    p: invLerp(0.06, 0.5, lt),
    stagger: 0.22,
    alpha: 1 - exit,
  });

  drawChrome(true, 1 - exit * 0.5);
}

const CONFETTI_SMALL: { x: number; cover: number; sz: number; rot: number }[] = [];
{
  let a = 888 | 0;
  const R = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 16; i++) {
    CONFETTI_SMALL.push({ x: (R() - 0.5) * 620, cover: (R() * 16) | 0, sz: 18 + R() * 26, rot: R() * TAU });
  }
}
