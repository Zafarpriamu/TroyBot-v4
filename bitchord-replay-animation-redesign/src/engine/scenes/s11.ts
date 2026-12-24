/* S11 — "12 Months" (54.5 -> 60.7s): a hyper-tunnel of sleeves, one gate per month (0.517s each).
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  springEase,
  lerpColor,
} from '../math';
import { G, drawTile, drawChrome, rrect, FONT } from '../draw';
import { MONTHS } from '../data';

export function renderS11() {
  const { W, H, lt, beat, ctx } = G;
  const dur = 6.2;
  const each = dur / 12;
  const mi = Math.min(11, Math.floor(lt / each));
  const m = MONTHS[mi];
  const mp = (lt - mi * each) / each;
  const fg = m.dark ? '#111114' : '#FFFFFF';
  const exit = invLerp(5.6, 6.2, lt);

  ctx.fillStyle = lerpColor(m.bg, '#06060A', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // radial speed lines
  ctx.save();
  ctx.strokeStyle = fg;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + mi * 0.6;
    const r0 = lerp(120, 300, mp) + (i % 3) * 24;
    const r1 = r0 + 40 + mp * 70;
    ctx.globalAlpha = 0.16 * (1 - Math.abs(mp - 0.5) * 1.2) * (1 - exit);
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * r0, H * 0.52 + Math.sin(a) * r0 * 1.12);
    ctx.lineTo(W / 2 + Math.cos(a) * r1, H * 0.52 + Math.sin(a) * r1 * 1.12);
    ctx.stroke();
  }
  ctx.restore();

  // flying sleeves
  for (let i = 0; i < 10; i++) {
    const a = (i / 16) * TAU + mi * 0.42;
    const rad = lerp(240, 380, mp);
    const tx = W / 2 + Math.cos(a) * rad;
    const ty = H * 0.52 + Math.sin(a) * (rad * 1.15);
    if (tx < 330 && ty < 205) continue;
    drawTile((mi * 3 + i) % 16, tx, ty, lerp(32, 54, mp), 0.78 * (1 - mp * 0.35) * (1 - exit), a + Math.PI / 2, 1, 1, 0);
  }

  // 4 zooming concentric rings of glossy tiles
  for (let ri = 0; ri < 4; ri++) {
    const depth = (ri * 0.26 + mp * 0.9) % 1.05;
    const rx = lerp(42, 232, easeOut3(depth));
    const ry = lerp(28, 178, easeOut3(depth));
    const n = 18 + ri * 6;
    const col = m.ring[ri % m.ring.length];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + mp * (ri % 2 ? 0.55 : -0.55);
      const px = W / 2 + Math.cos(a) * rx;
      const py = H * 0.52 + Math.sin(a) * ry;
      const sz = lerp(8, 22, depth);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + Math.PI / 2);
      ctx.globalAlpha = clamp(depth * 1.8) * 0.94 * (1 - exit);
      ctx.fillStyle = col;
      rrect(-sz / 2, -sz / 2, sz, sz, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-sz / 2, -sz / 2, sz, 2);
      ctx.restore();
    }
  }

  // month abbreviation punch
  const punch = springEase(invLerp(0, 0.42, mp), 7, 9);
  ctx.save();
  ctx.translate(W / 2, H * 0.52);
  ctx.rotate((1 - clamp(punch)) * -0.08);
  ctx.scale(lerp(0.62, 1.05, punch) * (1 + beat * 0.012), lerp(0.62, 1.05, punch) * (1 + beat * 0.012));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 124px ${FONT}`;
  ctx.globalAlpha = 0.3 * (1 - exit);
  ctx.fillStyle = m.dark ? '#FFFFFF' : '#000000';
  ctx.fillText(m.ab, 0, 10);
  ctx.globalAlpha = 1 - exit;
  ctx.fillStyle = fg;
  ctx.fillText(m.ab, 0, 4);
  ctx.restore();

  // top label
  const lp = invLerp(0, 0.4, mp);
  ctx.save();
  ctx.globalAlpha = (1 - exit) * clamp(lp * 2);
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`On repeat in ${m.full}`, 34, 82 + (1 - easeOut3(lp)) * 10);
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText(m.song, 34, 112 + (1 - easeOut3(lp)) * 12);
  ctx.globalAlpha = (1 - exit) * 0.7;
  ctx.font = `800 12px ${FONT}`;
  const ls = ctx as unknown as { letterSpacing?: string };
  if ('letterSpacing' in ctx) ls.letterSpacing = '0.18em';
  ctx.fillText(`MONTH ${String(mi + 1).padStart(2, '0')} / 12`, 34, 172);
  ctx.restore();

  // 12-dot month progress
  ctx.save();
  for (let i = 0; i < 12; i++) {
    ctx.globalAlpha = (1 - exit) * (i <= mi ? 0.95 : 0.3);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(34 + i * 15, 200, i === mi ? 4.2 : 2.6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  drawChrome(!m.dark, 1 - exit * 0.4);
}
