/* S1 — "2026 Mosaic" (0.0 -> 5.0s)
 * Beat map: soft intro 0-4s, DROP at 4.0s.
 * Choreography: hero sleeve drops & lands (0.42) -> flips & detonates (0.78) -> 70 sleeves orbit
 * in a vortex -> peel off digit-by-digit into the 2026 bitmap with spring locks -> glint sweep,
 * floating 3D parallax + odometer "Day 02 -> 54" -> 4.0s drop lock-in shockwave -> spiral launch.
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
  easeInOut3,
  easeExpo,
  springEase,
  rng,
  lerpColor,
  envelope,
} from '../math';
import {
  G,
  drawTile3D,
  drawKinetic,
  drawCounter,
  counterWidth,
  drawChrome,
  makeCam,
  project,
  glow,
  ring,
  rrect,
  FONT,
} from '../draw';

const TILE = 36;
const GAP = 5;
const DW = 5 * TILE + 4 * GAP;
const DH = 7 * TILE + 6 * GAP;

const DIGIT_MAP: Record<string, string[]> = {
  '2': ['11111', '00001', '00001', '11111', '10000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
};
const PAL = [
  [1, 8, 12, 11],
  [6, 5, 13],
  [14, 10, 1],
  [7, 8, 9, 15],
];
const CX = [-108, 108, -108, 108];
const CY = [-125, -125, 185, 185];
const CZ = [0, 12, -8, 6];

const T_LAND = 0.42;
const T_BURST = 0.78;
const FLIGHT = 0.5;
const DIGIT_START = [0.98, 1.25, 1.52, 1.79];
const T_DROP = 4.0;
const T_LAUNCH = 4.55;

interface MTile {
  idx: number;
  di: number;
  order: number;
  x: number;
  y: number;
  z: number;
  cover: number;
  ang0: number;
  angSpd: number;
  rad0: number;
  rad1: number;
  zAmp: number;
  z0: number;
  tumX: number;
  tumY: number;
  tumZ: number;
  bobPh: number;
  f0: number;
  lockT: number;
  v0: [number, number, number];
  c1: [number, number, number];
  spin0: number;
}

const TILES: MTile[] = [];
const DIGIT_LOCK = [0, 0, 0, 0];

function vortexPos(tile: MTile, time: number): [number, number, number] {
  const a = tile.ang0 + time * tile.angSpd;
  const r = lerp(tile.rad0, tile.rad1, easeOut3(clamp((time - T_BURST) / 0.55)));
  return [Math.cos(a) * r, Math.sin(a) * r * 0.62, tile.z0 + Math.sin(a * 1.7) * tile.zAmp];
}

(() => {
  const R = rng(2026);
  const chars = ['2', '0', '2', '6'];
  let idx = 0;
  chars.forEach((ch, di) => {
    const m = DIGIT_MAP[ch];
    const pal = PAL[di];
    const cells: { r: number; c: number }[] = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (m[r][c] === '1') cells.push({ r, c });
    cells.forEach((cell, k) => {
      const { r, c } = cell;
      const cover = pal[Math.min(pal.length - 1, Math.floor((r / 7) * pal.length))];
      const tile: MTile = {
        idx,
        di,
        order: k,
        x: CX[di] - DW / 2 + c * (TILE + GAP) + TILE / 2,
        y: CY[di] - DH / 2 + r * (TILE + GAP) + TILE / 2,
        z: CZ[di] + (R() - 0.5) * 5,
        cover: idx === 0 ? 1 : cover,
        ang0: R() * TAU,
        angSpd: 1.15 + R() * 0.55,
        rad0: 46 + R() * 66,
        rad1: 132 + R() * 92,
        zAmp: 38 + R() * 52,
        z0: (R() - 0.5) * 60,
        tumX: (R() - 0.5) * 3.4,
        tumY: (R() - 0.5) * 3.4,
        tumZ: (R() - 0.5) * 2.4,
        bobPh: R() * TAU,
        f0: 0,
        lockT: 0,
        v0: [0, 0, 0],
        c1: [0, 0, 0],
        spin0: 0,
      };
      tile.f0 = DIGIT_START[di] + k * 0.0055;
      tile.lockT = tile.f0 + FLIGHT;
      tile.spin0 = tile.f0 - (T_BURST + idx * 0.0035);
      const v = vortexPos(tile, tile.f0);
      tile.v0 = v;
      const ang = Math.atan2(v[1], v[0]) + 0.95;
      const cr = Math.hypot(v[0], v[1]) * 0.6 + 30;
      tile.c1 = [Math.cos(ang) * cr, Math.sin(ang) * cr, v[2] * 0.5 + 40];
      TILES.push(tile);
      idx++;
    });
  });
  for (let d = 0; d < 4; d++) {
    DIGIT_LOCK[d] = Math.max(...TILES.filter((t) => t.di === d).map((t) => t.lockT));
  }
})();

const SPARKS: { a: number; sp: number; sz: number; col: string }[] = [];
{
  const R = rng(909);
  for (let i = 0; i < 30; i++) {
    SPARKS.push({
      a: (i / 30) * TAU + R() * 0.3,
      sp: 120 + R() * 260,
      sz: 3 + R() * 5,
      col: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#F5C419' : '#FF7847',
    });
  }
}

export function renderS1() {
  const { W, H, lt, beat, mx, my, ctx } = G;

  // Background: cream -> warm gold at the drop -> full gold at launch
  const bgA = lerpColor('#F4EFE2', '#F9E9AE', smooth(invLerp(3.9, 4.32, lt)));
  const bg = lerpColor(bgA, '#F5C419', smooth(invLerp(4.45, 5.0, lt)));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // ambient warm pool
  const pool = ctx.createRadialGradient(W / 2, H * 0.52, 30, W / 2, H * 0.52, 470);
  pool.addColorStop(0, 'rgba(255,255,255,0.52)');
  pool.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);

  // faint dot grid (editorial texture)
  ctx.save();
  ctx.fillStyle = 'rgba(17,17,20,0.055)';
  for (let gy = 24; gy < H; gy += 24) {
    for (let gx = 18; gx < W; gx += 24) ctx.fillRect(gx, gy, 1.6, 1.6);
  }
  ctx.restore();

  const dropPop = envelope(lt, T_DROP, 0.001, 0.55);
  const launch = invLerp(T_LAUNCH, 5.02, lt);
  const cam = makeCam({
    cx: W / 2,
    cy: H / 2 + 30,
    focal: 1050,
    zoom: 1 + beat * 0.012 + dropPop * 0.05 + easeIn3(launch) * 0.1,
    yaw: mx * 0.17 + Math.sin(lt * 0.55) * 0.03,
    pitch: my * 0.11 + Math.sin(lt * 0.45) * 0.015,
  });

  // soft studio floor shadow once assembled
  const asm = smooth(invLerp(1.2, 2.6, lt));
  if (asm > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.12 * asm * (1 - launch);
    ctx.fillStyle = '#5C4430';
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2 + 30 + 278, 196, 26, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------- Phase A: hero sleeve ---------------- */
  if (lt < 0.92) {
    const p = invLerp(0.02, T_LAND, lt);
    const fallP = easeOut5(p);
    const wy = 390 * (1 - fallP);
    const landT = lt - T_LAND;
    const bounce = landT > 0 ? Math.exp(-landT * 11) * Math.sin(landT * 24) * 0.055 : 0;
    const flipP = easeIn3(invLerp(0.56, T_BURST, lt));
    const ry = lerp(1.05, 0, easeOut5(p)) + flipP * Math.PI;
    const rx = lerp(-0.78, 0, easeOut5(p));
    const rz = lerp(-0.55, 0, easeOut5(p)) + Math.sin(lt * 2.4) * 0.035;
    const sc = lerp(0.7, 1, easeOut5(p)) * (1 + flipP * 0.16) * (1 - bounce);
    const alpha = clamp(lt / 0.07) * (1 - smooth(invLerp(0.83, 0.92, lt)));

    // cast shadow
    ctx.save();
    ctx.globalAlpha = clamp(p * 1.2) * (1 - flipP) * 0.2;
    ctx.fillStyle = '#5C4430';
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2 + 30 + 118, 88 * sc * (0.55 + 0.45 * fallP), 15 * sc, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    glow(W / 2, H / 2 + 30 - wy, 200 * sc, 'rgba(245,196,25,0.4)', 0.85 * clamp(p * 1.4));
    drawTile3D(cam, 1, 0, wy, 72, 128 * sc, rx, ry, rz, alpha, {
      gloss: 0.22 + flipP * 0.35,
      rim: 0.28,
      backCover: G.covers[1],
    });
  }

  // landing ripple
  const rip = invLerp(T_LAND, T_LAND + 0.6, lt);
  if (rip > 0 && rip < 1) {
    ring(W / 2, H / 2 + 30 + 6, 54 + 256 * easeOut3(rip), '#F5C419', 3.4 * (1 - rip) + 0.6, (1 - rip) * 0.8);
    ring(W / 2, H / 2 + 30 + 6, 30 + 150 * easeOut3(rip), '#FFFFFF', 2 * (1 - rip) + 0.4, (1 - rip) * 0.7);
  }

  /* ---------------- Phase B: detonation ---------------- */
  const det = invLerp(T_BURST, T_BURST + 0.8, lt);
  if (det > 0 && det < 1) {
    const e = easeOut3(det);
    ring(W / 2, H / 2 + 30, 30 + 340 * e, '#FFFFFF', 5 * (1 - det) + 0.5, (1 - det) * 0.9);
    ring(W / 2, H / 2 + 30, 12 + 220 * e, '#F5C419', 3 * (1 - det) + 0.5, (1 - det) * 0.85);
  }
  const fl = invLerp(T_BURST, T_BURST + 0.28, lt);
  if (fl > 0 && fl < 1) {
    ctx.fillStyle = `rgba(255,252,235,${(1 - fl) * (1 - fl) * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  const spT = lt - T_BURST;
  if (spT > 0 && spT < 0.72) {
    ctx.save();
    for (const s of SPARKS) {
      const r = (1 - Math.exp(-spT * 5)) * s.sp;
      const x = W / 2 + Math.cos(s.a) * r;
      const y = H / 2 + 30 + Math.sin(s.a) * r * 0.9;
      ctx.globalAlpha = (1 - spT / 0.72) * 0.95;
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(x, y, s.sz * (1 - spT * 0.7), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- Phase C/D/E: 70 sleeves ---------------- */
  const g1 = invLerp(2.5, 3.32, lt);
  const g2 = invLerp(3.78, 4.42, lt);
  const sweep1 = g1 > 0 && g1 < 1 ? lerp(-350, 350, easeInOut3(g1)) : 9999;
  const sweep2 = g2 > 0 && g2 < 1 ? lerp(-350, 350, easeInOut3(g2)) : 9999;
  const dropW = envelope(lt, T_DROP, 0.001, 0.95);

  for (const tile of TILES) {
    const spawnT = T_BURST + tile.idx * 0.0035;
    if (lt < spawnT) continue;
    let x: number;
    let y: number;
    let z: number;
    let rx: number;
    let ry: number;
    let rz: number;
    let sc: number;
    let alpha: number;

    if (lt < tile.f0) {
      const v = vortexPos(tile, lt);
      x = v[0];
      y = v[1];
      z = v[2];
      const spin = lt - spawnT;
      rx = tile.tumX * spin * 2.2;
      ry = tile.tumY * spin * 2.2;
      rz = tile.tumZ * spin * 2.2;
      sc = lerp(0.22, 0.8, easeOut5(clamp(spin / 0.3)));
      alpha = clamp(spin * 9);
    } else {
      const fp = invLerp(tile.f0, tile.lockT, lt);
      const e = springEase(fp, 7.5, 8.5);
      const u = 1 - e;
      x = u * u * tile.v0[0] + 2 * u * e * tile.c1[0] + e * e * tile.x;
      y = u * u * tile.v0[1] + 2 * u * e * tile.c1[1] + e * e * tile.y;
      z = u * u * tile.v0[2] + 2 * u * e * tile.c1[2] + e * e * tile.z;
      rx = lerp(tile.tumX * tile.spin0 * 2.2, 0, e);
      ry = lerp(tile.tumY * tile.spin0 * 2.2, 0, e);
      rz = lerp(tile.tumZ * tile.spin0 * 2.2, 0, e);
      sc = lerp(0.8, 1, e);
      alpha = 1;
      if (lt > tile.lockT) {
        const pop = springEase(invLerp(tile.lockT, tile.lockT + 0.5, lt), 6, 11);
        sc *= 1 + 0.16 * (1 - pop);
      }
    }

    // alive float once settled
    const alive = smooth(invLerp(tile.lockT, tile.lockT + 0.5, lt));
    z += Math.sin(lt * 1.7 + tile.bobPh) * 3.2 * alive;
    rz += Math.sin(lt * 1.3 + tile.bobPh) * 0.012 * alive;

    // drop ripple through the mosaic
    if (dropW > 0.01) {
      const wave = Math.sin((tile.x + tile.y) * 0.018 - (lt - T_DROP) * 7);
      z += 34 * wave * dropW;
      sc *= 1 + 0.05 * wave * dropW;
    }

    // diagonal glint sweeps
    const u = tile.x * 0.86 + tile.y * 0.5;
    let gloss = 0.04;
    if (sweep1 < 9000) gloss += Math.exp(-Math.pow((u - sweep1) / 62, 2)) * 0.66;
    if (sweep2 < 9000) gloss += Math.exp(-Math.pow((u - sweep2) / 62, 2)) * 0.66;

    // spiral launch
    if (launch > 0) {
      const ex = launch;
      const ang = ex * ex * 2.8;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const push = easeIn3(ex) * 470;
      const rr = Math.hypot(tile.x, tile.y) || 1;
      const nx = tile.x / rr;
      const ny = tile.y / rr;
      x = tile.x * ca - tile.y * sa + nx * push;
      y = tile.x * sa + tile.y * ca + ny * push;
      z += easeIn3(ex) * 210;
      rz += ang * 1.3;
      rx += ex * 1.9;
      ry += ex * 2.3;
      alpha *= 1 - smooth(invLerp(0.6, 1, ex));
    }

    // per-tile lock ring
    if (lt > tile.lockT && lt < tile.lockT + 0.34) {
      const lp = (lt - tile.lockT) / 0.34;
      const p0 = project(cam, tile.x, tile.y, tile.z + 6);
      ring(p0.x, p0.y, 9 + 26 * easeOut3(lp), '#FFFFFF', 2.4 * (1 - lp) + 0.4, (1 - lp) * 0.55);
    }

    drawTile3D(cam, tile.cover, x, y, z, TILE * sc, rx, ry, rz, alpha, { gloss, rim: 0.08 });
  }

  // per-digit lock rings
  for (let d = 0; d < 4; d++) {
    const p = (lt - DIGIT_LOCK[d]) / 0.58;
    if (p > 0 && p < 1) {
      const c = project(cam, CX[d], CY[d], 24);
      ring(c.x, c.y, 66 + 156 * easeOut3(p), '#F5C419', 4.2 * (1 - p) + 0.6, (1 - p) * 0.88);
      ring(c.x, c.y, 36 + 92 * easeOut3(p), '#FFFFFF', 2.2 * (1 - p) + 0.4, (1 - p) * 0.75);
    }
  }

  /* ---------------- drop lock-in ---------------- */
  const dw = invLerp(T_DROP, T_DROP + 0.85, lt);
  if (dw > 0 && dw < 1) {
    const e = easeOut3(dw);
    ring(W / 2, H / 2 + 30, 60 + 430 * e, '#FFFFFF', 6 * (1 - dw) + 0.5, (1 - dw) * 0.92);
    ring(W / 2, H / 2 + 30, 30 + 300 * e, '#F5C419', 4 * (1 - dw) + 0.5, (1 - dw) * 0.9);
  }
  const fl2 = invLerp(T_DROP, T_DROP + 0.34, lt);
  if (fl2 > 0 && fl2 < 1) {
    ctx.fillStyle = `rgba(255,250,225,${(1 - fl2) * (1 - fl2) * 0.6})`;
    ctx.fillRect(0, 0, W, H);
  }
  // drop sparks
  if (spT > 3.2 - T_BURST && spT < 3.2 - T_BURST + 0.7) {
    const tau = spT - (3.2 - T_BURST);
    ctx.save();
    for (const s of SPARKS) {
      const r = (1 - Math.exp(-tau * 5)) * s.sp * 1.25;
      ctx.globalAlpha = (1 - tau / 0.7) * 0.9;
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(s.a + 0.4) * r, H / 2 + 30 + Math.sin(s.a + 0.4) * r * 0.85, s.sz * (1 - tau * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- typography ---------------- */
  const hOut = smooth(invLerp(4.4, 4.8, lt));
  drawKinetic(['Every day', 'you pressed play.'], 34, 82, {
    size: 44,
    color: '#111114',
    weight: 800,
    p: invLerp(0.06, 0.52, lt),
    stagger: 0.22,
    alpha: 1 - hOut,
  });

  const dayIn = easeOut3(invLerp(0.95, 1.35, lt));
  if (dayIn > 0.01) {
    const dayVal = 2 + 52 * easeExpo(invLerp(2.62, 3.5, lt));
    const y = H - 58 + (1 - dayIn) * 18;
    const a = dayIn * (1 - hOut);
    drawCounter(dayVal, 34, y, {
      size: 46,
      color: '#111114',
      weight: 900,
      align: 'left',
      prefix: 'Day ',
      minDigits: 2,
      prefixWeight: 600,
      alpha: a,
    });
    const w = counterWidth(dayVal, { size: 46, weight: 900, minDigits: 2, prefix: 'Day ' });
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(17,17,20,0.42)';
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('/ 365', 34 + w + 8, y + 8);
    // progress bar
    const barW = 172;
    ctx.fillStyle = 'rgba(17,17,20,0.13)';
    rrect(34, y + 30, barW, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#F5C419';
    const prog = clamp((dayVal - 2) / 52);
    rrect(34, y + 30, Math.max(5, barW * prog), 4, 2);
    ctx.fill();
    ctx.restore();
    // landing pop
    const lp = (lt - 3.5) / 0.45;
    if (lp > 0 && lp < 1) {
      ring(34 + w * 0.62, y - 2, 26 + 46 * easeOut3(lp), '#F5C419', 3 * (1 - lp) + 0.4, (1 - lp) * 0.7);
    }
  }

  drawChrome(false, 1 - hOut * 0.25);
}
