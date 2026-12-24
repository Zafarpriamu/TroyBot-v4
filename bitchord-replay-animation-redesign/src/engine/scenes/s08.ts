/* S8 — "Mystery Drop" (37.9 -> 42.9s)
 * Sleeves rain down with gravity and bounce, while the "?" sleeve floats, flips, and lets a vinyl peek out.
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
  springEase,
  rng,
  lerpColor,
  envelope,
} from '../math';
import { G, drawTile, drawTile3D, drawKinetic, drawChrome, makeCam, glow, ring } from '../draw';
import { MYSTERY } from '../assets';

interface Faller {
  x: number;
  spawn: number;
  vy: number;
  rot: number;
  vrot: number;
  cover: number;
  sz: number;
  floor: number;
  phase: number;
  tHit: number;
}

const FALLERS: Faller[] = [];
(() => {
  const R = rng(888);
  for (let i = 0; i < 46; i++) {
    const vy = 40 + R() * 130;
    const floor = 960 - 64 - (i % 6) * 11;
    const tHit = (-vy + Math.sqrt(vy * vy + 2 * 820 * (floor + 90))) / 820;
    FALLERS.push({
      x: 270 + (R() - 0.5) * 440,
      spawn: R() * 1.5,
      vy,
      rot: R() * TAU,
      vrot: (R() - 0.5) * 3.2,
      cover: 1 + ((R() * 15) | 0),
      sz: 30 + R() * 34,
      floor,
      phase: R() * TAU,
      tHit,
    });
  }
})();

export function renderS8() {
  const { W, H, lt, beat, mx, my, ctx } = G;
  const exit = invLerp(4.5, 5.0, lt);
  ctx.fillStyle = lerpColor('#053D3B', '#0FA890', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // floor horizon glow
  const fl = ctx.createLinearGradient(0, H * 0.72, 0, H);
  fl.addColorStop(0, 'rgba(0,0,0,0)');
  fl.addColorStop(1, 'rgba(0,22,20,0.5)');
  ctx.fillStyle = fl;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // falling sleeves
  for (const f of FALLERS) {
    const tau = lt - f.spawn;
    if (tau <= 0) continue;
    let y = -90 + f.vy * tau + 0.5 * 820 * tau * tau;
    let landed = false;
    if (y > f.floor) {
      landed = true;
      const over = y - f.floor;
      y = f.floor - Math.abs(Math.sin(over * 0.03)) * 34 * Math.exp(-over * 0.011);
    }
    const tRot = Math.min(tau, f.tHit);
    const rot = f.rot + f.vrot * tRot + (landed ? 0 : 0);
    const tumble = landed ? 0.62 : 0.5 + 0.5 * Math.sin(tau * 3.4 + f.phase);
    drawTile(f.cover, f.x, y, f.sz, clamp(tau * 5) * 0.96, rot, 1, tumble, 0);
  }

  // mystery sleeve in 3D
  const cam = makeCam({ cx: W / 2, cy: 430, focal: 900, zoom: 1, yaw: mx * 0.2, pitch: my * 0.16 });
  const enter = springEase(invLerp(0.05, 0.85, lt), 6, 8);
  const yOff = (1 - enter) * 300;
  const sway = Math.sin(lt * 2.1) * 0.26;
  const flip = Math.PI * easeInOut3(invLerp(2.0, 2.6, lt));
  const exitSpin = easeIn3(exit) * Math.PI * 2;
  const ry = sway + flip + exitSpin;
  const rx = Math.sin(lt * 1.3) * 0.1;
  const rz = Math.sin(lt * 0.9) * 0.04;
  const sz = 250 * (1 + beat * 0.03 + exit * 0.35);

  // vinyl peeking out from behind
  const peek = springEase(invLerp(2.55, 3.3, lt), 6, 8);
  if (peek > 0.01) {
    const vx = W / 2 + 30 + 158 * peek;
    const vy = 430;
    ctx.save();
    ctx.globalAlpha = clamp(peek * 1.5) * (1 - exit);
    ctx.translate(vx, vy);
    ctx.rotate(lt * 2.6);
    ctx.drawImage(G.covers[0] ? vinylSprite() : vinylSprite(), -114, -114, 228, 228);
    ctx.restore();
    // sheen
    glow(vx - 40, vy - 46, 90, 'rgba(180,255,240,0.35)', 0.6 * peek * (1 - exit));
  }

  // shadow under sleeve
  ctx.save();
  ctx.globalAlpha = 0.3 * clamp(enter) * (1 - exit);
  ctx.fillStyle = '#02110F';
  ctx.beginPath();
  ctx.ellipse(W / 2, 430 + sz * 0.56, sz * 0.42, sz * 0.09, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  glow(W / 2, 430, 260, 'rgba(80,230,205,0.3)', 0.8 * clamp(enter) * (1 - exit));
  drawTile3D(cam, MYSTERY, 0, yOff, 0, sz, rx, ry, rz, clamp(enter * 1.5) * (1 - exit), {
    gloss: 0.14 + 0.2 * envelope(lt, 2.3, 0.3, 0.5),
    rim: 0.2,
    backCover: G.covers[MYSTERY],
  });

  // flip ring
  const fr = invLerp(2.05, 2.75, lt);
  if (fr > 0 && fr < 1) {
    ring(W / 2, 430, 120 + 190 * easeOut3(fr), '#9FFFF0', 3 * (1 - fr) + 0.5, (1 - fr) * 0.7);
  }

  drawKinetic(['And the song you', 'wore out?'], 34, 82, {
    size: 42,
    color: '#FFFFFF',
    weight: 800,
    p: invLerp(0.06, 0.52, lt),
    stagger: 0.22,
    alpha: 1 - exit,
  });

  drawChrome(true, 1 - exit * 0.3);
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
