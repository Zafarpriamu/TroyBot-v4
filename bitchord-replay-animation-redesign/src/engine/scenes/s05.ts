/* S5 — "Genre Spheres" (21.2 -> 26.5s)
 * Five tiled disco spheres drop in on taut strings, assemble from scattered facets and spin.
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  easeIn3,
  easeExpo,
  springEase,
  rng,
  lerpColor,
} from '../math';
import { G, drawKinetic, drawChrome, rrect, FONT } from '../draw';

interface SphereTile {
  phi: number;
  th: number;
  s: number;
  scatterX: number;
  scatterY: number;
  scatterA: number;
  delay: number;
}

interface Sphere {
  name: string;
  pct: number;
  x: number;
  y: number;
  r: number;
  col: string;
  hi: string;
  lo: string;
  text: string;
  fs: number;
  delay: number;
  tiles: SphereTile[];
}

const SPHERES: Sphere[] = [
  { name: 'Indie Pop', pct: 34, x: 270, y: 312, r: 94, col: '#D82018', hi: '#FF7060', lo: '#780A08', text: '#fff', fs: 30, delay: 0.0, tiles: [] },
  { name: 'Electronic', pct: 18, x: 132, y: 546, r: 62, col: '#F5C419', hi: '#FFF2A0', lo: '#9E7404', text: '#111', fs: 19, delay: 0.14, tiles: [] },
  { name: 'Afrobeats', pct: 24, x: 394, y: 568, r: 74, col: '#244CE8', hi: '#7CA0FF', lo: '#0D1E80', text: '#fff', fs: 22, delay: 0.08, tiles: [] },
  { name: 'R&B', pct: 14, x: 214, y: 744, r: 52, col: '#18B85C', hi: '#82F2B0', lo: '#085E2C', text: '#fff', fs: 17, delay: 0.22, tiles: [] },
  { name: 'Amapiano', pct: 10, x: 398, y: 758, r: 46, col: '#1C1D24', hi: '#686E82', lo: '#050508', text: '#fff', fs: 12.5, delay: 0.28, tiles: [] },
];

SPHERES.forEach((sp, si) => {
  const R = rng(500 + si * 31);
  const latN = Math.max(5, Math.round(sp.r / 11));
  for (let i = 0; i < latN; i++) {
    const phi = ((i + 0.5) / latN) * Math.PI - Math.PI / 2;
    const ringR = Math.cos(phi);
    const lonN = Math.max(4, Math.round(ringR * latN * 1.9));
    for (let j = 0; j < lonN; j++) {
      const th = (j / lonN) * TAU;
      sp.tiles.push({
        phi,
        th,
        s: (sp.r / latN) * 1.85,
        scatterX: (R() - 0.5) * 460,
        scatterY: 330 + R() * 430,
        scatterA: (R() - 0.5) * 8,
        delay: R() * 0.5,
      });
    }
  }
});

export function renderS5() {
  const { W, H, lt, beat, ctx } = G;
  const exit = invLerp(4.6, 5.3, lt);
  ctx.fillStyle = lerpColor('#F9C8D4', '#24B85B', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  const bgG = ctx.createRadialGradient(W / 2, H * 0.48, 30, W / 2, H * 0.48, 470);
  bgG.addColorStop(0, 'rgba(255,244,248,0.55)');
  bgG.addColorStop(1, 'rgba(249,200,212,0)');
  ctx.fillStyle = bgG;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(270, 530);
  ctx.scale(1.06, 1.06);
  ctx.translate(-270, -530);
  SPHERES.forEach((sp, si) => {
    const arrive = springEase(invLerp(sp.delay, sp.delay + 1.05, lt), 6, 8);
    const out = easeIn3(clamp((exit - si * 0.04) / 0.8));
    const sway = Math.sin(lt * 2.1 + si * 1.4) * 5;
    const bounce = Math.sin(lt * 3.1 + si * 0.9) * 3.5 + beat * 4;
    const sx = sp.x + sway + out * ((si % 2 ? 1 : -1) * 300);
    const sy = lerp(-140, sp.y, arrive) + bounce - out * 140;
    const a = clamp(arrive * 1.6) * (1 - out);

    // hanging string
    ctx.save();
    ctx.globalAlpha = a;
    const stGrad = ctx.createLinearGradient(0, 175, 0, Math.max(195, sy - sp.r));
    stGrad.addColorStop(0, 'rgba(25,20,25,0)');
    stGrad.addColorStop(1, 'rgba(25,20,25,0.5)');
    ctx.strokeStyle = stGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, 175);
    ctx.lineTo(sx, sy - sp.r);
    ctx.stroke();
    ctx.restore();

    // soft floor shadow
    ctx.save();
    ctx.globalAlpha = 0.1 * a;
    ctx.fillStyle = '#5A1428';
    ctx.beginPath();
    ctx.ellipse(sx, sy + sp.r + 22, sp.r * 0.72, sp.r * 0.14, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // glossy base sphere
    const sg = ctx.createRadialGradient(sx - sp.r * 0.34, sy - sp.r * 0.36, sp.r * 0.1, sx, sy, sp.r * 1.05);
    sg.addColorStop(0, sp.hi);
    sg.addColorStop(0.55, sp.col);
    sg.addColorStop(1, sp.lo);
    ctx.save();
    ctx.globalAlpha = clamp(invLerp(0.15, 0.7, arrive) * (1 - out));
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sp.r, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 3D mosaic facets
    const rotY = lt * (0.35 + si * 0.08);
    const lx = -0.42 + Math.sin(lt * 0.55 + si) * 0.22;
    const ly = 0.56;
    const lz = -0.72;
    ctx.save();
    ctx.globalAlpha = clamp(1 - out);
    if (arrive > 0.85 && out < 0.05) {
      ctx.beginPath();
      ctx.arc(sx, sy, sp.r - 0.5, 0, TAU);
      ctx.clip();
    }
    for (const tl of sp.tiles) {
      const tp = easeOut3(invLerp(sp.delay + tl.delay * 0.8, sp.delay + tl.delay * 0.8 + 0.65, lt));
      const th = tl.th + rotY;
      const cph = Math.cos(tl.phi);
      const nx = cph * Math.sin(th);
      const ny = Math.sin(tl.phi);
      const nz = cph * Math.cos(th);
      if (nz < -0.15 && tp > 0.85) continue;
      const ox = nx * sp.r * 0.94;
      const oy = ny * sp.r * 0.94;
      const tx = lerp(sx + tl.scatterX, sx + ox, tp) + out * tl.scatterX * 1.1;
      const ty = lerp(sy + tl.scatterY, sy + oy, tp) + out * (tl.scatterY * 0.5 - 260);
      const light = clamp(nz * 0.5 + 0.5);
      const hl = Math.max(0, nx * lx + ny * ly + nz * lz);
      const bright = clamp(light + Math.pow(hl, 5) * 0.55);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(lerp(tl.scatterA, Math.atan2(oy, ox) + Math.PI / 2, tp));
      ctx.globalAlpha = clamp(tp * 0.94 * (0.32 + 0.68 * bright) * (1 - out));
      ctx.fillStyle = bright > 0.8 ? sp.hi : bright > 0.38 ? sp.col : sp.lo;
      const s = tl.s * (0.68 + 0.32 * bright);
      rrect(-s / 2, -s / 2, s, s, 2);
      ctx.fill();
      if (hl > 0.6) {
        ctx.globalAlpha *= clamp((hl - 0.6) * 2.2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        rrect(-s / 2, -s / 2, s, s, 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // specular highlight + rim light
    ctx.save();
    ctx.globalAlpha = clamp(invLerp(0.3, 0.9, arrive) * (1 - out));
    const hlG = ctx.createRadialGradient(sx - sp.r * 0.36, sy - sp.r * 0.4, 1, sx - sp.r * 0.36, sy - sp.r * 0.4, sp.r * 0.62);
    hlG.addColorStop(0, 'rgba(255,255,255,0.5)');
    hlG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hlG;
    ctx.beginPath();
    ctx.arc(sx, sy, sp.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, sp.r - 1, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.restore();

    // label + count-up
    const pctVal = Math.round(sp.pct * easeExpo(invLerp(sp.delay + 0.35, sp.delay + 1.9, lt)));
    ctx.save();
    ctx.globalAlpha = clamp(invLerp(sp.delay + 0.25, sp.delay + 0.75, lt) * (1 - out));
    ctx.fillStyle = sp.text === '#111' ? '#111114' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (sp.text === '#fff') {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 10;
    }
    ctx.font = `900 ${sp.fs}px ${FONT}`;
    ctx.fillText(sp.name, sx, sy - sp.fs * 0.3);
    ctx.font = `800 ${Math.max(12.5, sp.fs * 0.62)}px ${FONT}`;
    ctx.fillText(`${pctVal}%`, sx, sy + sp.fs * 0.56);
    ctx.restore();
  });

  ctx.restore();

  drawKinetic(['Turns out you', 'have a type.'], 34, 82, {
    size: 44,
    color: '#111114',
    weight: 800,
    p: invLerp(0.06, 0.52, lt),
    stagger: 0.22,
    alpha: 1 - exit,
  });

  drawChrome(false, 1 - exit * 0.35);
}
