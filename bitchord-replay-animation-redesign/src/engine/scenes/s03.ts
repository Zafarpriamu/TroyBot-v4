/* S3 — "14 August" (10.2 -> 15.7s)
 * A 3D skyline grows block by block (spring overshoot); the ivory monolith rises into the 12.0s drop.
 */
import {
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
  hexToRgb,
  lerpColor,
  envelope,
} from '../math';
import {
  G,
  drawBox3D,
  drawKinetic,
  drawCounter,
  drawChrome,
  drawPill,
  makeCam,
  project,
  glow,
  ring,
  FONT,
} from '../draw';

const PEAK_H = 300;

interface Block {
  gx: number;
  gz: number;
  w: number;
  h: number;
  peak: boolean;
  col: string;
  top: string;
  side: string;
  delay: number;
  dist: number;
}

const BLOCKS: Block[] = [];
(() => {
  const R = rng(1408);
  const cols = ['#5B4AE6', '#7B64EE', '#4034C2', '#E05AA4', '#399CE8', '#8E4AE0', '#2A46D0', '#B68AE8'];
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 11; col++) {
      const gx = (col - 5) * 62;
      const gz = (row - 5) * 62;
      const dist = Math.hypot(gx, gz);
      if (dist > 400) continue;
      const isPeak = row === 5 && col === 5;
      const colr = cols[(R() * cols.length) | 0];
      const rgb = hexToRgb(colr);
      BLOCKS.push({
        gx,
        gz,
        w: 46,
        h: isPeak ? PEAK_H : 22 + Math.pow(R(), 1.5) * 96,
        peak: isPeak,
        col: colr,
        top: `rgb(${Math.min(255, rgb[0] + 34)},${Math.min(255, rgb[1] + 34)},${Math.min(255, rgb[2] + 34)})`,
        side: `rgb(${Math.max(0, rgb[0] - 38)},${Math.max(0, rgb[1] - 38)},${Math.max(0, rgb[2] - 38)})`,
        delay: dist * 0.0022 + R() * 0.1,
        dist,
      });
    }
  }
})();

const DUST: { x: number; y: number; sp: number; sz: number; ph: number }[] = [];
{
  const R = rng(1414);
  for (let i = 0; i < 34; i++) DUST.push({ x: R() * 540, y: R() * 960, sp: 12 + R() * 26, sz: 1.4 + R() * 2.4, ph: R() * 6.28 });
}

interface PB {
  b: Block;
  h: number;
  d: number;
  collapse: number;
  grow: number;
}
const LIST: PB[] = [];

export function renderS3() {
  const { W, H, lt, beat, mx, my, ctx } = G;
  const exit = invLerp(4.9, 5.5, lt);
  ctx.fillStyle = lerpColor('#1632E8', '#090D2A', smooth(exit));
  ctx.fillRect(0, 0, W, H);

  // cobalt atmospheric horizon
  const hz = ctx.createRadialGradient(W / 2, H * 0.44, 40, W / 2, H * 0.44, 500);
  hz.addColorStop(0, 'rgba(96,136,255,0.5)');
  hz.addColorStop(1, 'rgba(22,50,232,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, 0, W, H);

  // drifting dust motes
  ctx.save();
  ctx.fillStyle = '#BFD0FF';
  for (const d of DUST) {
    const y = ((d.y - lt * d.sp) % H + H) % H;
    ctx.globalAlpha = 0.22 + 0.2 * Math.sin(lt * 1.6 + d.ph);
    ctx.fillRect(d.x + Math.sin(lt * 0.7 + d.ph) * 10, y, d.sz, d.sz);
  }
  ctx.restore();

  const camP = easeInOut3(invLerp(0.2, 3.3, lt));
  const cam = makeCam({
    cx: W / 2,
    cy: H * 0.645,
    focal: 900,
    zoom: lerp(0.86, 1.06, camP) * (1 + exit * 0.14) * (1 + beat * 0.008),
    pitch: lerp(0.46, 0.6, camP) + my * 0.04,
    yaw: lerp(-0.66, 0.12, camP) + mx * 0.08 + Math.sin(lt * 0.7) * 0.025,
  });

  LIST.length = 0;
  for (const b of BLOCKS) {
    const grow = springEase(invLerp(b.delay, b.delay + 0.9, lt), 6, 8);
    const collapse = easeIn3(clamp((exit - b.dist * 0.0012) / 0.6));
    const peakRise = b.peak ? lerp(0.32, 1, easeExpo(invLerp(1.55, 2.75, lt))) : 1;
    const h = b.h * grow * peakRise * (1 - collapse) * (1 + beat * (b.peak ? 0.03 : 0.012));
    const pr = project(cam, b.gx, 0, b.gz);
    LIST.push({ b, h, d: pr.d, collapse, grow });
  }
  LIST.sort((a, b) => b.d - a.d);

  for (const pb of LIST) {
    if (pb.h < 1) continue;
    const b = pb.b;
    if (b.peak) {
      const topP = project(cam, b.gx, pb.h, b.gz);
      glow(topP.x, topP.y + 20, 190, 'rgba(255,250,235,0.55)', (1 - pb.collapse) * (0.55 + 0.25 * Math.sin(lt * 2.2)) * clamp(pb.grow));
      drawBox3D(cam, b.gx, b.gz, b.w, pb.h, b.w, '#FFFFFF', '#F3EDE0', '#CFC6B1', 1 - pb.collapse * 0.9);
      // groove sheen lines on the monolith front
      ctx.save();
      ctx.globalAlpha = 0.16 * (1 - pb.collapse) * clamp(pb.grow);
      ctx.strokeStyle = '#8B806C';
      ctx.lineWidth = 1.4;
      for (let yy = 10; yy < pb.h - 8; yy += 11) {
        const a = project(cam, b.gx - b.w / 2, yy, b.gz);
        const c = project(cam, b.gx + b.w / 2, yy, b.gz);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      }
      ctx.restore();
      // floating data pill
      const pillP = springEase(invLerp(2.5, 2.95, lt), 7, 9);
      if (pillP > 0.01) {
        const y = topP.y - 34 - (1 - pillP) * 18;
        ctx.save();
        ctx.globalAlpha = clamp(pillP * 1.5) * (1 - exit);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(topP.x, y + 12);
        ctx.lineTo(topP.x, topP.y + 6);
        ctx.stroke();
        ctx.restore();
        drawPill('612 MIN · BIGGEST DAY', topP.x, y, {
          size: 12.5,
          bg: '#FFFFFF',
          fg: '#1632E8',
          align: 'center',
          alpha: clamp(pillP * 1.5) * (1 - exit),
        });
      }
    } else {
      drawBox3D(cam, b.gx, b.gz, b.w, pb.h, b.w, b.top, b.col, b.side, clamp(pb.grow * 1.4) * (1 - pb.collapse));
    }
  }

  // headline swap
  const swapOut = smooth(invLerp(1.7, 2.02, lt));
  const swap = invLerp(1.92, 2.35, lt);
  drawKinetic(['And one day got', 'completely out of hand.'], 34, 82, {
    size: 40,
    color: '#FFFFFF',
    weight: 800,
    p: invLerp(0.05, 0.5, lt),
    stagger: 0.22,
    alpha: (1 - swapOut) * (1 - exit),
  });
  if (swap > 0.001) {
    drawKinetic(['14 August'], 34, 82, {
      size: 78,
      color: '#FFFFFF',
      weight: 900,
      p: swap,
      alpha: (1 - exit),
    });
    const subP = easeOut3(invLerp(2.15, 2.6, lt));
    const minVal = Math.round(420 + 192 * easeExpo(invLerp(2.1, 3.15, lt)));
    drawCounter(minVal, 36, 196, {
      size: 24,
      color: '#FFFFFF',
      weight: 800,
      align: 'left',
      suffix: ' minutes.',
      alpha: subP * (1 - exit),
      suffixWeight: 700,
    });
    ctx.save();
    ctx.globalAlpha = subP * 0.9 * (1 - exit);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Your average is 132.', 36, 226);
    ctx.restore();
  }

  // 12.0s drop flash on the monolith
  const fl = envelope(lt, 1.8, 0.001, 0.35);
  if (fl > 0.01) {
    const p = project(cam, 0, 30, 0);
    ring(p.x, p.y, 80 + 320 * (1 - fl), '#FFFFFF', 4 * fl + 0.5, fl * 0.8);
  }

  drawChrome(true, 1 - exit * 0.3);
}
