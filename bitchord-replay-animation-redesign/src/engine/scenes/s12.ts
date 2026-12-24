/* S12 — "Year in Totals" (60.7 -> 65.5s): zero-G drift of sleeves + three odometer stats.
 */
import { TAU, clamp, invLerp, smooth, easeOut3, easeExpo, springEase, rng, envelope } from '../math';
import { G, drawTile, drawCounter, drawChrome, ring, FONT } from '../draw';
import { TOTALS } from '../data';

const DRIFT: { x: number; y: number; z: number; vx: number; vy: number; sz: number; cover: number; rot: number; vrot: number; depth: number }[] = [];
(() => {
  const R = rng(888);
  for (let i = 0; i < 44; i++) {
    DRIFT.push({
      x: (R() - 0.5) * 620,
      y: (R() - 0.5) * 1020,
      z: (R() - 0.5) * 760,
      vx: (R() - 0.5) * 2.2,
      vy: (R() - 0.5) * 2.2,
      sz: 18 + R() * 26,
      cover: (R() * 16) | 0,
      rot: R() * TAU,
      vrot: (R() - 0.5) * 2.8,
      depth: 0.35 + R() * 1.25,
    });
  }
})();

export function renderS12() {
  const { W, H, lt, beat, ctx } = G;
  const exit = invLerp(4.3, 4.8, lt);
  ctx.fillStyle = '#06060A';
  ctx.fillRect(0, 0, W, H);

  // zero-G galaxy
  for (const c of DRIFT) {
    const drift = lt * (0.25 + c.depth * 0.45);
    const px = (((c.x + drift * 22 * c.vx + W * 2) % (W + 140)) + W + 140) % (W + 140) - 70;
    const py = (((c.y + drift * 18 * c.vy + H * 2) % (H + 140)) + H + 140) % (H + 140) - 70;
    const sz = c.sz * c.depth * (1 + beat * 0.08);
    // converge on exit
    const ex = easeOut3(exit);
    drawTile(
      c.cover,
      px + (W / 2 - px) * ex * 0.85,
      py + (H / 2 - py) * ex * 0.85,
      sz * (1 - ex * 0.7),
      (0.35 + 0.55 * (c.depth / 1.6)) * (1 - ex * 0.9),
      c.rot + lt * c.vrot * 0.35,
      1,
      0.85,
      0,
    );
  }

  // scrim for numeric contrast
  const sc = ctx.createRadialGradient(W * 0.3, H * 0.5, 40, W * 0.34, H * 0.5, 420);
  sc.addColorStop(0, 'rgba(6,6,10,0.94)');
  sc.addColorStop(0.55, 'rgba(6,6,10,0.74)');
  sc.addColorStop(1, 'rgba(6,6,10,0)');
  ctx.fillStyle = sc;
  ctx.fillRect(0, 0, W, H);

  TOTALS.forEach((st, i) => {
    const y = 232 + i * 212;
    const p = easeOut3(invLerp(st.delay, st.delay + 0.55, lt));
    if (p <= 0) return;
    const v = st.val * easeExpo(invLerp(st.delay, st.delay + 1.2, lt));
    const a = p * (1 - exit);
    const sc2 = 1 + envelope(lt, st.delay + 1.2, 0.001, 0.45) * 0.05;

    // accent bar
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = st.col;
    ctx.fillRect(42, y - 8, 44 * p, 4);
    ctx.restore();

    ctx.save();
    ctx.translate(42, y + 62);
    ctx.scale(sc2, sc2);
    drawCounter(v, 0, 0, { size: 96, color: st.col, weight: 900, align: 'left', alpha: a });
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = a * 0.94;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.lbl, 46, y + 148);
    ctx.restore();

    // landing ring
    const lp = (lt - (st.delay + 1.2)) / 0.5;
    if (lp > 0 && lp < 1) {
      ring(42 + 56, y + 62, 40 + 90 * easeOut3(lp), st.col, 3 * (1 - lp) + 0.4, (1 - lp) * 0.6);
    }
  });

  drawChrome(true, 1 - exit * 0.5);
}
