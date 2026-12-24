/* S10 — "Top 5 Songs" (48.7 -> 54.5s): proportional sleeve-spine shelves with spring build + wave.
 */
import {
  clamp,
  lerp,
  invLerp,
  smooth,
  easeIn3,
  easeExpo,
  springEase,
  hexToRgb,
  lerpColor,
} from '../math';
import { G, drawTile, drawKinetic, drawChrome, rrect, FONT } from '../draw';
import { SONGS } from '../data';

export function renderS10() {
  const { W, H, lt, beat, ctx } = G;
  const exit = invLerp(5.2, 5.8, lt);
  ctx.fillStyle = lerpColor('#F4EFE2', '#B80C38', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // warm pool
  const pool = ctx.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, 460);
  pool.addColorStop(0, 'rgba(255,255,255,0.5)');
  pool.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);

  drawKinetic(['The songs you', 'kept closest.'], 34, 78, {
    size: 42,
    color: '#111114',
    weight: 800,
    p: invLerp(0.05, 0.5, lt),
    stagger: 0.22,
    alpha: 1 - exit,
  });

  const maxPlays = 212;
  const maxBarW = 310;
  SONGS.forEach((s, i) => {
    const start = 0.16 + i * 0.16;
    const p = springEase(invLerp(start, start + 0.95, lt), 6, 8);
    const out = easeIn3(clamp((exit - i * 0.04) / 0.8));
    const y = 200 + i * 142;
    const shelfY = y + 76;
    const a = clamp(p * 1.4) * (1 - out);

    // shelf
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    rrect(32, shelfY + 6, W - 64, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    rrect(32, shelfY, W - 64, 9, 3);
    ctx.fill();
    ctx.restore();

    // cover
    drawTile(s.cover, 68 - out * 90, y + 36, 70, a, -out * 0.25, 1, 1, 0.25, 0.05);

    // proportional sleeve spines
    const targetW = (s.plays / maxPlays) * maxBarW;
    const curW = targetW * clamp(p, 0, 1.03);
    const sliceW = 6.2;
    const count = Math.max(0, Math.floor(curW / sliceW));
    const rgb = hexToRgb(s.shelfCol);
    for (let k = 0; k < count; k++) {
      const sx = 122 + k * sliceW;
      const bounce = k === count - 1 && p < 0.98 ? -6 : 0;
      const wave = Math.sin(k * 0.35 + lt * 5 + i) * 14 + beat * 6;
      ctx.fillStyle = `rgb(${clamp(rgb[0] + wave, 0, 255) | 0},${clamp(rgb[1] + wave, 0, 255) | 0},${clamp(rgb[2] + wave, 0, 255) | 0})`;
      ctx.globalAlpha = clamp(1 - out);
      ctx.fillRect(sx, y + 2 + bounce - out * (k % 5) * 12, sliceW - 1.4, 72);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(sx, y + 2 + bounce - out * (k % 5) * 12, 1.5, 72);
    }
    ctx.globalAlpha = 1;

    // label row
    const num = Math.round(s.plays * easeExpo(invLerp(start, start + 0.95, lt)));
    ctx.save();
    ctx.globalAlpha = clamp(p * 1.2) * (1 - out);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#C29200';
    ctx.font = `900 18px ${FONT}`;
    ctx.fillText(`#${i + 1}`, 34, shelfY + 21);
    ctx.fillStyle = '#111114';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText(s.title, 68, shelfY + 18);
    const tw = ctx.measureText(s.title).width;
    ctx.fillStyle = '#55524B';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(s.artist, 68 + tw + 10, shelfY + 23);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#111114';
    ctx.font = `900 28px ${FONT}`;
    ctx.fillText(String(num), W - 34, y + 24);
    ctx.fillStyle = 'rgba(17,17,20,0.45)';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText('PLAYS', W - 34, y + 56);
    ctx.restore();
  });

  drawChrome(false, 1 - exit * 0.4);
}
