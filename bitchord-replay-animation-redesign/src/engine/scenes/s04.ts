/* S4 — "Follow the Sun" (15.7 -> 21.2s)
 * A 24-hour sky clock: the sun/moon arcs across a shifting sky while 24 stacked sleeve towers
 * ring the dial in true 3D. The hour rolls like an odometer; 11 PM ignites into "night owl".
 */
import {
  TAU,
  clamp,
  lerp,
  invLerp,
  smooth,
  easeOut3,
  easeInOut3,
  springEase,
  rng,
  lerpColor,
  lerpColorStops,
  envelope,
} from '../math';
import {
  G,
  drawQuad3D,
  drawKinetic,
  drawChrome,
  makeCam,
  project,
  glow,
  FONT,
} from '../draw';

const HEIGHTS = [12, 9, 7, 5, 4, 3, 4, 6, 8, 10, 9, 11, 10, 12, 13, 11, 10, 13, 15, 17, 19, 21, 23, 28];

interface Tower {
  i: number;
  a: number;
  h: number;
  layers: { cover: number }[];
}
const TOWERS: Tower[] = [];
(() => {
  const R = rng(2311);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU - Math.PI / 2;
    const layers: { cover: number }[] = [];
    for (let k = 0; k < HEIGHTS[i]; k++) layers.push({ cover: 1 + ((R() * 15) | 0) });
    TOWERS.push({ i, a, h: HEIGHTS[i], layers });
  }
})();

const STARS: { x: number; y: number; sz: number; ph: number }[] = [];
{
  const R = rng(4451);
  for (let i = 0; i < 64; i++) STARS.push({ x: R() * 540, y: R() * 960 * 0.62, sz: 1.4 + R() * 2.2, ph: R() * TAU });
}
const CLOUDS: { bx: number; by: number; s: number; sp: number; a: number }[] = [];
{
  const R = rng(991);
  for (let i = 0; i < 5; i++) CLOUDS.push({ bx: R() * 840, by: 235 + R() * 130, s: 55 + R() * 70, sp: 0.7 + R() * 0.9, a: 0.5 + R() * 0.5 });
}

interface PT {
  st: Tower;
  px: number;
  pz: number;
  d: number;
}
const LIST: PT[] = [];

export function renderS4() {
  const { W, H, lt, beat, mx, my, ctx } = G;
  const exit = invLerp(5.0, 5.5, lt);
  const cycleT = easeInOut3(invLerp(0.35, 4.75, lt));
  const hourVal = lerp(1, 23, cycleT);

  const skyBg = lerpColorStops(
    [
      [0.0, '#070B26'],
      [0.14, '#2A2356'],
      [0.28, '#F08A5C'],
      [0.42, '#F7C873'],
      [0.5, '#FCE9B8'],
      [0.64, '#F9D976'],
      [0.78, '#7A4A8C'],
      [0.9, '#141038'],
      [1.0, '#070B26'],
    ],
    cycleT,
  );
  ctx.fillStyle = lerpColor(skyBg, '#F9C8D4', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  const isLightSky = cycleT > 0.24 && cycleT < 0.68 && exit < 0.4;
  const fg = isLightSky ? '#111114' : '#FFFFFF';

  // sun / moon arc
  const arcA = Math.PI * (1 - cycleT);
  const discX = W / 2 + Math.cos(arcA) * 205;
  const discY = H * 0.52 - Math.sin(arcA) * 215;
  const sunGlow = ctx.createRadialGradient(discX, discY, 12, discX, discY, 260);
  sunGlow.addColorStop(0, isLightSky ? 'rgba(255,244,170,0.7)' : 'rgba(245,196,25,0.3)');
  sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // stars
  const nightness = clamp(1 - cycleT / 0.16) + clamp((cycleT - 0.84) / 0.16);
  const starA = clamp(nightness);
  if (starA > 0.02) {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    for (const s of STARS) {
      ctx.globalAlpha = starA * (0.35 + 0.65 * Math.abs(Math.sin(lt * 1.8 + s.ph))) * (1 - exit);
      ctx.fillRect(s.x, s.y, s.sz, s.sz);
    }
    ctx.restore();
  }

  const dayness = Math.sin(Math.PI * clamp(cycleT));

  // layered horizon hills
  for (let hi = 0; hi < 2; hi++) {
    const baseY = hi === 0 ? H * 0.84 : H * 0.905;
    const amp = hi === 0 ? 15 : 22;
    const seed = hi === 0 ? 1.7 : 4.1;
    const par = hi === 0 ? mx * 6 : mx * 12;
    ctx.fillStyle = `rgba(13,16,44,${(hi === 0 ? 0.38 : 0.58) - dayness * (hi === 0 ? 0.2 : 0.3)})`;
    ctx.beginPath();
    ctx.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 18) {
      ctx.lineTo(x, baseY + Math.sin((x + par) * 0.015 + seed) * amp + Math.sin((x + par) * 0.043 + seed * 2.3) * amp * 0.42);
    }
    ctx.lineTo(W + 20, H + 20);
    ctx.closePath();
    ctx.fill();
  }

  // sun / moon disc
  const discCol = lerpColorStops(
    [
      [0, '#E9EDF7'],
      [0.18, '#FFB066'],
      [0.42, '#FFDF6B'],
      [0.58, '#FFD76B'],
      [0.74, '#FF8A52'],
      [0.88, '#E9EDF7'],
      [1, '#E9EDF7'],
    ],
    cycleT,
  );
  const discR = 30 + Math.sin(lt * 2.1) * 1.6 + beat * 2.2;
  ctx.save();
  ctx.fillStyle = discCol;
  ctx.globalAlpha = 0.2 * (1 - exit);
  ctx.beginPath();
  ctx.arc(discX, discY, discR * 1.85, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1 - exit;
  ctx.beginPath();
  ctx.arc(discX, discY, discR, 0, TAU);
  ctx.fill();
  if (nightness > 0.45) {
    ctx.fillStyle = 'rgba(130,142,175,0.4)';
    ctx.beginPath();
    ctx.arc(discX - discR * 0.32, discY - discR * 0.18, discR * 0.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(discX + discR * 0.28, discY + discR * 0.3, discR * 0.15, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(discX + discR * 0.08, discY - discR * 0.42, discR * 0.12, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // clouds
  const cloudA = 0.2 * dayness * (1 - exit);
  ctx.save();
  ctx.fillStyle = cycleT < 0.34 || cycleT > 0.66 ? '#FFD3A8' : '#FFFFFF';
  for (const cl of CLOUDS) {
    const cxp = ((cl.bx + lt * cl.sp * 6) % (W + 320)) - 160;
    const cr = cl.s * 0.34;
    ctx.globalAlpha = cloudA * cl.a;
    ctx.beginPath();
    ctx.arc(cxp, cl.by, cr, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cxp - cr * 1.5, cl.by + cr * 0.35, cr * 0.68, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cxp + cr * 1.5, cl.by + cr * 0.3, cr * 0.74, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // 3D ring of 24 stacked sleeve towers
  const cam = makeCam({
    cx: W / 2,
    cy: H * 0.55,
    focal: 900,
    zoom: 1.0 + beat * 0.008,
    pitch: 0.94 + my * 0.04,
    yaw: mx * 0.09,
    ty: 20,
  });

  LIST.length = 0;
  for (const st of TOWERS) {
    const px = Math.cos(st.a) * 186;
    const pz = Math.sin(st.a) * 186;
    LIST.push({ st, px, pz, d: project(cam, px, 0, pz).d });
  }
  LIST.sort((a, b) => b.d - a.d);

  const nightReveal = smooth(invLerp(4.25, 4.65, lt));

  for (const item of LIST) {
    const { st, px, pz } = item;
    const appear = springEase(invLerp(st.i * 0.02, st.i * 0.02 + 0.5, lt), 6, 8);
    const lit = Math.max(0, 1 - Math.abs(hourVal - (st.i + 1)) * 0.48);
    const burst = invLerp(5.0, 5.5, lt);
    const bst = clamp((burst - (st.i % 6) * 0.04) / 0.8);
    const activeGlow = st.i === 23 && nightReveal > 0.01 ? nightReveal : lit * 0.55;
    const sa = Math.sin(st.a);
    const ca = Math.cos(st.a);
    const topY = 5 + st.h * 5.4;
    if (activeGlow > 0.18) {
      const tp = project(cam, px, topY, pz);
      glow(tp.x, tp.y, 70, 'rgba(245,196,25,0.75)', activeGlow * 0.75 * (1 - burst));
    }
    const maxK = Math.min(st.h, Math.ceil(st.h * clamp(appear, 0, 1)));
    for (let k = 0; k < maxK; k++) {
      const l = st.layers[k];
      const y = 5 + k * 5.4 + bst * (150 + k * 14);
      const sc = (1 + (lit > 0.5 ? 0.05 : 0) + (st.i === 23 ? nightReveal * 0.1 : 0)) * (1 + bst * 0.3);
      const hw = 17 * sc;
      const ax: [number, number, number] = [ca * hw, 0, sa * hw];
      const ay: [number, number, number] = [-sa * hw, 0, ca * hw];
      const shade = 0.86 + 0.24 * (k / Math.max(1, st.h - 1)) + (st.i === 23 ? nightReveal * 0.16 : lit * 0.1);
      const alpha = clamp(appear * 1.6) * (1 - bst * 0.9) * (1 - exit * 0.95);
      drawQuad3D(cam, px * (1 + bst * 0.6), y, pz * (1 + bst * 0.6), ax, ay, G.covers[l.cover], alpha, {
        shade,
        gloss: st.i === 23 ? nightReveal * 0.3 : lit * 0.16,
        rim: 0.05,
      });
    }
  }

  // rolling hour readout (number rolls, AM/PM stays put)
  const hrFloor = Math.floor(hourVal);
  const frac = hourVal - hrFloor;
  const h12 = ((hrFloor - 1) % 12) + 1;
  const h12next = (h12 % 12) + 1;
  const ampm = hrFloor >= 12 ? 'PM' : 'AM';
  const cellH = 78;
  ctx.save();
  ctx.globalAlpha = 1 - exit;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = nightReveal > 0.4 ? '#F5C419' : fg;
  const sc = 1 + beat * 0.04;
  ctx.translate(W / 2, 506);
  ctx.scale(sc, sc);
  ctx.font = `900 72px ${FONT}`;
  const numW = Math.max(86, ctx.measureText('11').width + 4);
  ctx.font = `800 26px ${FONT}`;
  const apW = ctx.measureText('PM').width;
  const totalW = numW + 8 + apW;
  const x0 = -totalW / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, -cellH * 0.62, numW, cellH * 1.24);
  ctx.clip();
  ctx.font = `900 72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(h12), x0 + numW / 2, frac * cellH);
  if (frac > 0.002) ctx.fillText(String(h12next), x0 + numW / 2, -(1 - frac) * cellH);
  ctx.restore();
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(ampm, x0 + numW + 8, 14);
  ctx.restore();

  // phase word
  const phase = cycleT < 0.16 ? 'NIGHT' : cycleT < 0.38 ? 'MORNING' : cycleT < 0.62 ? 'MIDDAY' : cycleT < 0.84 ? 'DUSK' : 'NIGHT';
  ctx.save();
  ctx.globalAlpha = 0.85 * (1 - exit);
  ctx.fillStyle = fg;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText(phase.split('').join('  '), W - 34, 178);
  ctx.restore();

  // headlines
  const swapOut = smooth(invLerp(4.2, 4.5, lt));
  drawKinetic(['Follow the sun', 'around your day.'], 34, 82, {
    size: 42,
    color: fg,
    weight: 800,
    p: invLerp(0.06, 0.52, lt),
    stagger: 0.22,
    alpha: (1 - swapOut) * (1 - exit),
  });
  drawKinetic(['You are a', 'night owl.'], 34, 82, {
    size: 46,
    color: '#F5C419',
    weight: 800,
    p: invLerp(4.25, 4.7, lt),
    stagger: 0.22,
    alpha: 1 - exit,
  });

  drawChrome(!isLightSky, 1 - exit * 0.3);
}
