/* S13 — "2026 Poster" (65.5 -> 72.072s): collector poster + converging double mosaic frame.
 * The 66.0s drop triggers the frame lock, confetti and the first glint sweep.
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  easeInOut3,
  easeExpo,
  springEase,
  rng,
  envelope,
} from '../math';
import { G, drawTile, drawCounter, drawChrome, rrect, glow, FONT, SERIF } from '../draw';

const FRAME_TILES: { x: number; y: number; s: number; cover: number; fromX: number; fromY: number; fromRot: number; delay: number }[] = [];
(() => {
  const R = rng(2626);
  const ts = 21;
  const gap = 2;
  const step = ts + gap;
  const pts: { x: number; y: number }[] = [];
  for (let row = 0; row < 2; row++) {
    const yT = 4 + row * step;
    const yB = 960 - 4 - ts - row * step;
    for (let x = 4; x <= 540 - 4 - ts; x += step) {
      pts.push({ x, y: yT });
      pts.push({ x, y: yB });
    }
  }
  for (let col = 0; col < 2; col++) {
    const xL = 4 + col * step;
    const xR = 540 - 4 - ts - col * step;
    for (let y = 4 + step * 2; y <= 960 - 4 - ts - step * 2; y += step) {
      pts.push({ x: xL, y });
      pts.push({ x: xR, y });
    }
  }
  pts.forEach((pt, i) => {
    const ang = Math.atan2(pt.y - 480, pt.x - 270);
    FRAME_TILES.push({
      x: pt.x,
      y: pt.y,
      s: ts,
      cover: (R() * 16) | 0,
      fromX: pt.x + Math.cos(ang) * (240 + R() * 340),
      fromY: pt.y + Math.sin(ang) * (240 + R() * 340),
      fromRot: (R() - 0.5) * 5,
      delay: 0.05 + (i % 45) * 0.015 + R() * 0.25,
    });
  });
})();

const CONFETTI: { a: number; sp: number; sz: number; col: string; rot: number; vrot: number }[] = [];
{
  const R = rng(2626);
  for (let i = 0; i < 46; i++) {
    CONFETTI.push({
      a: R() * TAU,
      sp: 120 + R() * 360,
      sz: 6 + R() * 12,
      col: ['#F5C419', '#FFFFFF', '#D62828', '#24B85B', '#1D2BE3'][i % 5],
      rot: R() * TAU,
      vrot: (R() - 0.5) * 8,
    });
  }
}

export function renderS13() {
  const { W, H, lt, beat, mx, my, ctx } = G;
  ctx.fillStyle = '#07070B';
  ctx.fillRect(0, 0, W, H);

  // ambient glow behind poster
  glow(W / 2, H * 0.5, 460, 'rgba(245,196,25,0.14)', 0.9);

  const tiltAmt = smooth(invLerp(1.6, 2.6, lt));
  const cardIn = springEase(invLerp(0.08, 0.95, lt), 6, 8);
  const mxo = mx * 9 * tiltAmt;
  const myo = my * 7 * tiltAmt;
  const px = 50 + mxo * 0.6;
  const py = 50 + myo * 0.6;
  const pw = W - 100;
  const ph = H - 100;

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(lerp(0.84, 1, cardIn), lerp(0.84, 1, cardIn));
  ctx.translate(-W / 2, -H / 2);

  // poster shadow + sheet
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  rrect(px + 3, py + 20, pw, ph, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  rrect(px + 1, py + 12, pw, ph, 7);
  ctx.fill();
  rrect(px, py, pw, ph, 6);
  ctx.fillStyle = '#F7F2E6';
  ctx.fill();
  ctx.restore();

  // inner editorial typography
  const tx = px + 30;
  const ta = easeOut3(invLerp(0.32, 0.95, lt));
  ctx.save();
  ctx.globalAlpha = ta;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#111114';
  ctx.font = `900 66px ${FONT}`;
  ctx.fillText('My 2026', tx, py + 30);
  ctx.fillStyle = '#D62828';
  ctx.font = `italic 400 48px ${SERIF}`;
  ctx.fillText('in sound', tx, py + 92);

  // divider
  ctx.fillStyle = '#111114';
  ctx.fillRect(tx, py + 158, pw - 60, 2.5);

  // minutes hero
  ctx.fillStyle = '#6A655A';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('Minutes', tx, py + 178);
  ctx.textAlign = 'right';
  ctx.fillText('33⅓ days straight', px + pw - 30, py + 178);
  ctx.textAlign = 'left';
  const pmin = 48213 * easeExpo(invLerp(0.45, 2.15, lt));
  drawCounter(pmin, tx, py + 240, { size: 76, color: '#111114', weight: 900, align: 'left' });

  // top artists & songs
  const la = easeOut3(invLerp(0.75, 1.35, lt));
  ctx.globalAlpha = ta * la;
  const ly = py + 304;
  ctx.fillStyle = '#6A655A';
  ctx.font = `700 14.5px ${FONT}`;
  ctx.fillText('Top artists', tx, ly);
  ctx.fillText('Top songs', tx + 196, ly);

  const topA = ['Mara Vale', 'Kofi Lumen', 'Night Ferries', 'Aya Sol', 'Juno Park'];
  const topS = ['Glass Hours', 'Neon Tide', 'Monsoon', 'Ember', 'Velvet'];
  for (let i = 0; i < 5; i++) {
    const ry = ly + 28 + i * 29;
    ctx.fillStyle = '#D62828';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillText(String(i + 1), tx, ry);
    ctx.fillText(String(i + 1), tx + 196, ry);
    ctx.fillStyle = '#111114';
    ctx.font = `600 17.5px ${FONT}`;
    ctx.fillText(topA[i], tx + 20, ry);
    ctx.fillText(topS[i], tx + 216, ry);
  }

  // 2x2 meta grid
  const ga = easeOut3(invLerp(1.05, 1.6, lt));
  ctx.globalAlpha = ta * ga;
  const gy = py + 498;
  const cells: [string, string, number, number][] = [
    ['Top genre', 'Indie Pop', 0, 0],
    ['Biggest day', '14 August', 196, 0],
    ['Peak hour', '11 PM', 0, 74],
    ['Top album', 'Low Orbit', 196, 74],
  ];
  cells.forEach(([k, v, ox, oy]) => {
    ctx.fillStyle = '#6A655A';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(k, tx + ox, gy + oy);
    ctx.fillStyle = '#111114';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(v, tx + ox, gy + oy + 22);
  });

  // live waveform
  const wa = easeOut3(invLerp(1.25, 1.85, lt));
  ctx.globalAlpha = ta * wa;
  const wy = py + 762;
  const bars = 88;
  const bw = (pw - 60) / bars;
  const R = rng(4242);
  for (let i = 0; i < bars; i++) {
    const base = i === 44 ? 64 : 6 + R() * 28;
    const live = G.live && G.freq ? (G.freq[(i * 2) % G.freq.length] / 255) * 28 : Math.abs(Math.sin(G.t * 7 + i * 0.35)) * 12;
    const bh = (base + live * 0.55) * wa * (1 + beat * 0.12);
    ctx.fillStyle = i === 44 ? '#D62828' : '#7D786E';
    ctx.fillRect(tx + i * bw, wy - bh, Math.max(1.8, bw - 1.5), bh);
  }
  ctx.fillStyle = '#D62828';
  ctx.fillRect(tx, wy + 1, pw - 60, 1.5);

  // footer
  ctx.fillStyle = '#111114';
  ctx.textAlign = 'left';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText('Night owl', tx, py + ph - 48);
  ctx.fillStyle = '#6A655A';
  ctx.textAlign = 'right';
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('BitChord Replay 26', px + pw - 30, py + ph - 48);
  ctx.restore();

  // glint sweeps across the sheet (first one lands on the 66.0s drop)
  const glint = (t0: number, t1: number) => {
    const p = invLerp(t0, t1, lt);
    if (p <= 0 || p >= 1) return;
    ctx.save();
    rrect(px, py, pw, ph, 6);
    ctx.clip();
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.rotate(-0.38);
    const bx = lerp(-560, 560, easeInOut3(p));
    const g = ctx.createLinearGradient(bx - 85, 0, bx + 85, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.62)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(bx - 85, -720, 170, 1440);
    ctx.restore();
  };
  glint(0.42, 1.12);
  glint(3.3, 3.95);

  ctx.restore();

  // converging double-layer mosaic frame
  for (const ft of FRAME_TILES) {
    const fp = springEase(invLerp(ft.delay, ft.delay + 0.72, lt), 6, 8);
    if (fp <= 0.01) continue;
    const x = lerp(ft.fromX, ft.x + ft.s / 2, fp) + mxo * 0.25;
    const y = lerp(ft.fromY, ft.y + ft.s / 2, fp) + myo * 0.25;
    const rot = lerp(ft.fromRot, 0, fp);
    drawTile(ft.cover, x, y, ft.s, clamp(fp * 1.4), rot, 1, 1, 0);
  }

  // 66.0s drop: flash + confetti from the poster edges
  const fl = envelope(lt, 0.5, 0.001, 0.4);
  if (fl > 0.01) {
    ctx.fillStyle = `rgba(255,246,220,${fl * 0.3})`;
    ctx.fillRect(0, 0, W, H);
  }
  const tau = lt - 0.5;
  if (tau > 0 && tau < 1.5) {
    ctx.save();
    for (const c of CONFETTI) {
      const r = (1 - Math.exp(-tau * 3.6)) * c.sp;
      const x = W / 2 + Math.cos(c.a) * r * 1.1;
      const y = H * 0.5 + Math.sin(c.a) * r + tau * tau * 130;
      ctx.globalAlpha = clamp(1 - tau / 1.5) * 0.95;
      ctx.fillStyle = c.col;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rot + tau * c.vrot);
      ctx.fillRect(-c.sz / 2, -c.sz / 4, c.sz, c.sz / 2);
      ctx.restore();
    }
    ctx.restore();
  }

  drawChrome(true, 0.0);
}
