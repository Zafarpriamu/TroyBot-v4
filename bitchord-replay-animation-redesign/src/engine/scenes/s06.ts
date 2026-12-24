/* S6 — "Top 5 Artists" (#5 -> #2, 26.5 -> 32.5s): 4 flip-cards x 1.5s with shatter transitions.
 * S7 — "#1 Mara Vale" (32.5 -> 37.9s): the crimson slam, minutes counter, runner-up strip, gold seal.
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
  rng,
  lerpColor,
  envelope,
} from '../math';
import {
  G,
  drawKinetic,
  drawCounter,
  drawChrome,
  drawShatter,
  drawGridLines,
  drawPortrait,
  rrect,
  ring,
  glow,
  FONT,
} from '../draw';
import { ARTISTS, MARA, RUNNERS } from '../data';

/* ------------------------------ S6 ------------------------------ */

export function renderS6() {
  const { W, H, lt, beat, ctx } = G;
  const SLOT = 1.5;
  const ai = Math.min(3, Math.floor(lt / SLOT));
  const cur = ARTISTS[ai];
  const prev = ai > 0 ? ARTISTS[ai - 1] : null;
  const local = lt - ai * SLOT;
  const wipeP = prev ? easeInOut3(clamp(local / 0.55)) : 1;

  // diagonal colour wipe
  if (prev && wipeP < 1) {
    ctx.fillStyle = prev.bg;
    ctx.fillRect(0, 0, W, H);
    const edge = lerp(-340, W + 340, wipeP);
    ctx.fillStyle = cur.bg;
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(edge - 280, H);
    ctx.closePath();
    ctx.fill();
    // bright leading edge
    ctx.save();
    ctx.globalAlpha = 0.55 * Math.sin(Math.PI * wipeP);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.lineTo(edge - 280, H);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = cur.bg;
    ctx.fillRect(0, 0, W, H);
  }

  // spotlight
  const spot = ctx.createRadialGradient(W / 2, 420, 40, W / 2, 420, 380);
  spot.addColorStop(0, 'rgba(255,255,255,0.17)');
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  const fg = cur.dark && wipeP > 0.5 ? '#111114' : '#FFFFFF';
  const sz = 400;
  const px = (W - sz) / 2;
  const py = 206;
  const transP = prev ? wipeP : clamp(local / 0.85);
  const punchIn = lerp(1.16, 1, easeOut3(transP));
  const zoom = (1 + beat * 0.012) * punchIn;
  const shakeAmp = (prev || local < 0.85) && transP > 0.5 ? (1 - transP) * 5 : 0;
  const shakeX = Math.sin(local * 62) * shakeAmp;
  const shakeY = Math.cos(local * 54) * shakeAmp * 0.7;
  const tiltZ = (prev || local < 0.85) ? (1 - easeOut3(transP)) * -0.035 : 0;

  // layered studio shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  ctx.beginPath();
  ctx.ellipse(W / 2, py + sz + 13, sz * 0.42, 17, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  ctx.beginPath();
  ctx.ellipse(W / 2, py + sz + 11, sz * 0.34, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.09)';
  ctx.beginPath();
  ctx.ellipse(W / 2, py + sz + 9, sz * 0.26, 10, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // portrait frame
  ctx.save();
  ctx.translate(W / 2 + shakeX, py + sz / 2 + shakeY);
  ctx.rotate(tiltZ);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -(py + sz / 2));
  rrect(px, py, sz, sz, 14);
  ctx.clip();
  if (prev && wipeP < 1) {
    drawShatter(G.imgs[prev.key], px, py, sz, wipeP, 'out');
    drawShatter(G.imgs[cur.key], px, py, sz, clamp((wipeP - 0.04) / 0.96), 'in');
  } else if (!prev && local < 0.85) {
    drawShatter(G.imgs[cur.key], px, py, sz, clamp(local / 0.85), 'in');
  } else {
    drawPortrait(G.imgs[cur.key], px, py, sz, cur.bg);
  }
  if (((prev && wipeP >= 1) || (!prev && local >= 0.85))) drawGridLines(px, py, sz, 0.14);
  ctx.restore();

  // impact ring
  if (prev && wipeP < 1 && wipeP > 0.08) {
    const rp = clamp((wipeP - 0.08) / 0.6);
    ctx.save();
    ctx.globalAlpha = (1 - rp) * 0.85;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * (1 - rp) + 0.5;
    const inset = -rp * 30;
    rrect(px + inset, py + inset, sz - inset * 2, sz - inset * 2, 16);
    ctx.stroke();
    ctx.restore();
  }

  // headline
  drawKinetic(['Who was in', 'your ears the most?'], 34, 82, {
    size: 42,
    color: fg,
    weight: 800,
    p: ai === 0 ? invLerp(0.05, 0.5, local) : 1,
    stagger: 0.22,
  });

  // rank slam
  const ta = easeOut3(invLerp(0.16, 0.5, local));
  const slam = springEase(invLerp(0.24, 0.64, local), 7, 10);
  ctx.save();
  ctx.globalAlpha = clamp(ta * 1.4);
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.translate(34, H - 106);
  ctx.rotate((1 - clamp(slam)) * -0.1);
  ctx.scale(lerp(1.26, 1, clamp(slam)), lerp(0.62, 1, clamp(slam)));
  ctx.font = `900 104px ${FONT}`;
  ctx.fillText(`#${cur.rank}`, 0, 0);
  ctx.restore();

  // minutes counter (right, on the rank line)
  const minA = easeOut3(invLerp(0.3, 0.62, local));
  if (minA > 0.01) {
    const mins = cur.minutes * easeExpo(invLerp(0.42, 1.3, local));
    drawCounter(mins, W - 34, H - 108, { size: 38, weight: 900, align: 'right', color: fg, alpha: minA });
    ctx.save();
    ctx.globalAlpha = minA * 0.8;
    ctx.fillStyle = fg;
    ctx.font = `800 10.5px ${FONT}`;
    const ls = ctx as unknown as { letterSpacing?: string };
    if ('letterSpacing' in ctx) ls.letterSpacing = '0.16em';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('MINUTES LISTENED', W - 34, H - 78);
    ctx.restore();
  }

  // name letters stagger in (auto-fit so it never collides with the minutes block)
  ctx.save();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = `800 33px ${FONT}`;
  let nameW = 0;
  for (const ch of cur.name) nameW += ctx.measureText(ch).width;
  const nfs = 33 * Math.min(1, 336 / Math.max(1, nameW));
  ctx.font = `800 ${nfs}px ${FONT}`;
  let nx = 38;
  for (let ci = 0; ci < cur.name.length; ci++) {
    const ch = cur.name[ci];
    const cw = ctx.measureText(ch).width;
    const cp = springEase(invLerp(0.36 + ci * 0.03, 0.6 + ci * 0.03, local), 7, 10);
    ctx.globalAlpha = clamp(cp * 1.3);
    ctx.save();
    ctx.translate(nx + cw / 2, H - 58);
    ctx.rotate((1 - clamp(cp)) * -0.18);
    ctx.fillText(ch, -cw / 2, (1 - clamp(cp)) * 18);
    ctx.restore();
    nx += cw;
  }
  ctx.restore();

  drawChrome(!(cur.dark && wipeP > 0.5));
}

/* ------------------------------ S7 ------------------------------ */

const BURST: { a: number; sp: number; sz: number; col: string; rot: number }[] = [];
{
  const R = rng(6904);
  for (let i = 0; i < 44; i++) {
    BURST.push({
      a: -Math.PI / 2 + (R() - 0.5) * 2.4,
      sp: 160 + R() * 320,
      sz: 6 + R() * 10,
      col: ['#F5C419', '#FFFFFF', '#FF8A6A', '#111114'][i % 4],
      rot: R() * TAU,
    });
  }
}

export function renderS7() {
  const { W, H, lt, beat, ctx } = G;
  const exit = invLerp(4.7, 5.4, lt);
  ctx.fillStyle = lerpColor('#CD1108', '#053D3B', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  const spot = ctx.createRadialGradient(W / 2, 420, 30, W / 2, 420, 420);
  spot.addColorStop(0, 'rgba(255,120,90,0.4)');
  spot.addColorStop(1, 'rgba(205,17,8,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  const sz = 404;
  const px = (W - sz) / 2;
  const py = 196;
  const inP = invLerp(0.02, 0.9, lt);
  const zoom = (1 + clamp(lt / 4.7) * 0.045 + beat * 0.015) * lerp(1.14, 1, easeOut3(inP));
  const shakeAmp = inP > 0.55 && inP < 1 ? (1 - inP) * 5 : 0;
  const shakeX = Math.sin(lt * 62) * shakeAmp;
  const shakeY = Math.cos(lt * 54) * shakeAmp * 0.7;
  const tiltZ = inP < 1 ? (1 - easeOut3(inP)) * -0.035 : 0;

  // shadow
  ctx.save();
  ctx.globalAlpha = 1 - exit;
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  ctx.beginPath();
  ctx.ellipse(W / 2, py + sz + 12, sz * 0.4, 16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  ctx.beginPath();
  ctx.ellipse(W / 2, py + sz + 9, sz * 0.28, 11, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // portrait
  ctx.save();
  ctx.translate(W / 2 + shakeX, py + sz / 2 + shakeY);
  ctx.rotate(tiltZ);
  ctx.scale(zoom * (1 - exit * 0.12), zoom * (1 - exit * 0.12));
  ctx.translate(-W / 2, -(py + sz / 2));
  rrect(px, py, sz, sz, 14);
  ctx.clip();
  if (inP < 1) {
    drawShatter(G.imgs[MARA.key], px, py, sz, inP, 'in');
  } else if (exit > 0.01) {
    drawShatter(G.imgs[MARA.key], px, py, sz, exit * 0.78, 'out');
  } else {
    drawPortrait(G.imgs[MARA.key], px, py, sz, MARA.bg);
  }
  if (inP >= 1 && exit <= 0.01) drawGridLines(px, py, sz, 0.14);
  ctx.restore();

  // impact ring
  if (inP > 0.08 && inP < 0.68) {
    const rp = (inP - 0.08) / 0.6;
    ctx.save();
    ctx.globalAlpha = (1 - rp) * 0.85;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * (1 - rp) + 0.5;
    const inset = -rp * 30;
    rrect(px + inset, py + inset, sz - inset * 2, sz - inset * 2, 16);
    ctx.stroke();
    ctx.restore();
  }

  // headline
  drawKinetic(['Your number one'], 34, 82, {
    size: 40,
    color: '#FFFFFF',
    weight: 800,
    p: invLerp(0.08, 0.5, lt),
    alpha: 1 - exit,
  });

  // name slam
  const ta = easeOut3(invLerp(0.42, 0.72, lt));
  const mSlam = springEase(invLerp(0.5, 0.98, lt), 7, 10);
  ctx.save();
  ctx.globalAlpha = ta * (1 - exit);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.translate(W / 2, 640);
  ctx.scale(lerp(1.3, 1, clamp(mSlam)), lerp(0.78, 1, clamp(mSlam)));
  ctx.translate(-W / 2, -640);
  ctx.font = `900 78px ${FONT}`;
  ctx.fillText('Mara Vale', W / 2, 618 + (1 - ta) * 18);
  ctx.restore();

  // confetti burst on the slam
  const tau = lt - 0.62;
  if (tau > 0 && tau < 0.95) {
    ctx.save();
    for (const b of BURST) {
      const r = (1 - Math.exp(-tau * 4.5)) * b.sp;
      const x = W / 2 + Math.cos(b.a) * r;
      const y = 652 + Math.sin(b.a) * r + tau * tau * 190;
      ctx.globalAlpha = (1 - tau / 0.95) * 0.95;
      ctx.fillStyle = b.col;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.rot + tau * 5);
      ctx.fillRect(-b.sz / 2, -b.sz / 4, b.sz, b.sz / 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // minutes together
  const minA = easeOut3(invLerp(0.6, 0.95, lt)) * (1 - exit);
  const mins = MARA.minutes * easeExpo(invLerp(0.6, 2.0, lt));
  drawCounter(mins, W / 2, 716, {
    size: 24,
    color: '#FFFFFF',
    weight: 800,
    align: 'center',
    suffix: ' minutes together',
    alpha: minA,
    suffixWeight: 700,
  });

  // gold NO.1 seal
  const sealP = springEase(invLerp(0.85, 1.25, lt), 6, 9) * (1 - exit);
  if (sealP > 0.01) {
    ctx.save();
    ctx.translate(px + sz - 20, py + 32);
    ctx.rotate(-0.22 + Math.sin(lt * 1.8) * 0.05);
    ctx.scale(sealP, sealP);
    ctx.fillStyle = '#F5C419';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(17,17,20,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#111114';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText('NO.1', 0, -4);
    ctx.font = `800 9px ${FONT}`;
    ctx.fillText('ARTIST', 0, 15);
    ctx.restore();
  }

  // runner-up strip
  RUNNERS.forEach((it, idx) => {
    const sa = springEase(invLerp(0.82 + idx * 0.09, 1.32 + idx * 0.09, lt), 6, 9) * (1 - exit);
    if (sa <= 0.01) return;
    const cw = 96;
    const gap = 16;
    const sx = (W - (cw * 4 + gap * 3)) / 2 + idx * (cw + gap);
    const sy = 774 + (1 - sa) * 46;
    ctx.save();
    ctx.globalAlpha = clamp(sa);
    ctx.shadowColor = 'rgba(60,0,5,0.4)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    rrect(sx, sy, cw, cw, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = clamp(sa);
    rrect(sx, sy, cw, cw, 10);
    ctx.clip();
    const im = G.imgs[it.k];
    if (im && im.complete && im.naturalWidth > 0) {
      const s = Math.min(im.naturalWidth, im.naturalHeight);
      ctx.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, sx, sy, cw, cw);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = clamp(sa);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(it.lbl, sx + cw / 2, sy + cw + 16);
    ctx.restore();
  });

  // slam shockwave
  const sw = envelope(lt, 0.66, 0.001, 0.5);
  if (sw > 0.01) {
    const p = (lt - 0.66) / 0.5;
    ring(W / 2, 660, 80 + 300 * easeOut3(p), '#FFFFFF', 4 * (1 - p) + 0.5, (1 - p) * 0.8);
    glow(W / 2, 660, 260, 'rgba(255,220,150,0.5)', sw * 0.5);
  }

  drawChrome(true, (1 - exit) * 0.95);
}
