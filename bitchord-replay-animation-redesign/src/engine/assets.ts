/* Embedded artwork: 6 studio renders + 17 procedural sleeve textures (incl. the mystery sleeve). */
import { TAU } from './math';

export const IMG_SRC: Record<string, string> = {
  mara: '/img/mara.webp',
  kofi: '/img/kofi.webp',
  ferries: '/img/ferries.webp',
  aya: '/img/aya.webp',
  juno: '/img/juno.webp',
  glass: '/img/glass.webp',
};

export type ImgMap = Record<string, HTMLImageElement>;

export function loadImages(): ImgMap {
  const imgs: ImgMap = {};
  for (const [k, src] of Object.entries(IMG_SRC)) {
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    imgs[k] = im;
  }
  return imgs;
}

export const COVER_SIZE = 160;
export const MYSTERY = 16;

function makeCover(drawFn: (g: CanvasRenderingContext2D, S: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = COVER_SIZE;
  const g = c.getContext('2d')!;
  drawFn(g, COVER_SIZE);
  // jewel-case inner rim + diagonal studio sheen
  g.save();
  const gr = g.createLinearGradient(0, 0, COVER_SIZE, COVER_SIZE);
  gr.addColorStop(0, 'rgba(255,255,255,0.22)');
  gr.addColorStop(0.28, 'rgba(255,255,255,0.03)');
  gr.addColorStop(0.75, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = gr;
  g.fillRect(0, 0, COVER_SIZE, COVER_SIZE);
  g.strokeStyle = 'rgba(255,255,255,0.26)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, COVER_SIZE - 2, COVER_SIZE - 2);
  g.restore();
  return c;
}

function imageCover(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = COVER_SIZE;
  const g = c.getContext('2d')!;
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, COVER_SIZE, COVER_SIZE);
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, COVER_SIZE - 2, COVER_SIZE - 2);
  return c;
}

export function buildCovers(imgs: ImgMap): HTMLCanvasElement[] {
  const covers: HTMLCanvasElement[] = [];

  // 0: Glass Hours (webp hourglass once loaded, procedural fallback meanwhile)
  const fallback = makeCover((g, S) => {
    const bg = g.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#18C4A8');
    bg.addColorStop(1, '#0A7464');
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,.88)';
    g.beginPath();
    g.moveTo(S * 0.28, S * 0.18);
    g.lineTo(S * 0.72, S * 0.18);
    g.lineTo(S * 0.5, S * 0.5);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(180,255,244,.82)';
    g.beginPath();
    g.moveTo(S * 0.5, S * 0.5);
    g.lineTo(S * 0.28, S * 0.82);
    g.lineTo(S * 0.72, S * 0.82);
    g.closePath();
    g.fill();
  });
  covers.push(fallback);
  const glass = imgs.glass;
  if (glass) {
    const swap = () => {
      covers[0] = imageCover(glass);
    };
    if (glass.complete && glass.naturalWidth > 0) swap();
    else glass.addEventListener('load', swap);
  }

  // 1: Neon Tide — sculptural pink wave on crimson
  covers.push(
    makeCover((g, S) => {
      const bg = g.createLinearGradient(0, 0, 0, S);
      bg.addColorStop(0, '#E01E44');
      bg.addColorStop(1, '#9E0B24');
      g.fillStyle = bg;
      g.fillRect(0, 0, S, S);
      const wv = g.createRadialGradient(S * 0.58, S * 0.55, S * 0.05, S * 0.5, S * 0.7, S * 0.65);
      wv.addColorStop(0, '#FF8AD4');
      wv.addColorStop(0.5, '#E82E8A');
      wv.addColorStop(1, '#8C0E40');
      g.fillStyle = wv;
      g.beginPath();
      g.moveTo(0, S);
      g.lineTo(0, S * 0.72);
      g.bezierCurveTo(S * 0.24, S * 0.68, S * 0.36, S * 0.22, S * 0.68, S * 0.28);
      g.bezierCurveTo(S * 0.82, S * 0.31, S * 0.78, S * 0.48, S * 0.66, S * 0.46);
      g.bezierCurveTo(S * 0.55, S * 0.44, S * 0.58, S * 0.62, S * 0.76, S * 0.64);
      g.lineTo(S, S * 0.62);
      g.lineTo(S, S);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,230,248,0.9)';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(S * 0.32, S * 0.54);
      g.bezierCurveTo(S * 0.44, S * 0.28, S * 0.66, S * 0.24, S * 0.74, S * 0.36);
      g.stroke();
      for (let i = 0; i < 14; i++) {
        const px = S * (0.24 + ((i * 0.053) % 0.6));
        const py = S * (0.18 + ((i * 37) % 34) / 100);
        g.fillStyle = `rgba(255,220,245,${0.4 + (i % 3) * 0.2})`;
        g.beginPath();
        g.arc(px, py, 2 + (i % 3) * 1.2, 0, TAU);
        g.fill();
      }
    }),
  );

  // 2: Monsoon — faceted origami cobalt umbrella
  covers.push(
    makeCover((g, S) => {
      const bg = g.createLinearGradient(0, 0, S, S);
      bg.addColorStop(0, '#44C8F8');
      bg.addColorStop(1, '#1278DC');
      g.fillStyle = bg;
      g.fillRect(0, 0, S, S);
      g.save();
      g.translate(S * 0.5, S * 0.5);
      g.rotate(-0.32);
      g.fillStyle = 'rgba(10,30,90,0.22)';
      g.beginPath();
      g.ellipse(6, 22, 48, 44, 0, 0, TAU);
      g.fill();
      const cols = ['#1B58D8', '#2870F0', '#0E42B4', '#3A8CFF', '#1450CA', '#2E7DF8', '#0B3596', '#4A9EFF'];
      for (let i = 0; i < 8; i++) {
        const a0 = (i * TAU) / 8;
        const a1 = ((i + 1) * TAU) / 8;
        g.fillStyle = cols[i];
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a0) * 54, Math.sin(a0) * 54);
        g.lineTo(Math.cos(a1) * 54, Math.sin(a1) * 54);
        g.closePath();
        g.fill();
      }
      g.fillStyle = '#E8F6FF';
      g.beginPath();
      g.arc(0, 0, 5, 0, TAU);
      g.fill();
      g.restore();
    }),
  );

  // 3: Ember — incandescent matchstick flame
  covers.push(
    makeCover((g, S) => {
      const bg = g.createLinearGradient(0, 0, 0, S);
      bg.addColorStop(0, '#FF8A44');
      bg.addColorStop(1, '#C43E18');
      g.fillStyle = bg;
      g.fillRect(0, 0, S, S);
      const glow = g.createRadialGradient(S * 0.5, S * 0.42, 4, S * 0.5, S * 0.42, S * 0.45);
      glow.addColorStop(0, 'rgba(255,244,180,0.95)');
      glow.addColorStop(0.45, 'rgba(255,140,20,0.45)');
      glow.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, S, S);
      g.fillStyle = '#6A3A20';
      g.fillRect(S * 0.465, S * 0.48, S * 0.07, S * 0.48);
      g.fillStyle = '#241410';
      g.beginPath();
      g.ellipse(S * 0.5, S * 0.5, 9, 12, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#FFAE18';
      g.beginPath();
      g.moveTo(S * 0.5, S * 0.16);
      g.bezierCurveTo(S * 0.64, S * 0.34, S * 0.61, S * 0.5, S * 0.5, S * 0.52);
      g.bezierCurveTo(S * 0.39, S * 0.5, S * 0.36, S * 0.34, S * 0.5, S * 0.16);
      g.fill();
      g.fillStyle = '#FFFCE0';
      g.beginPath();
      g.moveTo(S * 0.5, S * 0.28);
      g.bezierCurveTo(S * 0.57, S * 0.38, S * 0.56, S * 0.48, S * 0.5, S * 0.49);
      g.bezierCurveTo(S * 0.44, S * 0.48, S * 0.43, S * 0.38, S * 0.5, S * 0.28);
      g.fill();
    }),
  );

  // 4: Velvet — sculpted plum-crimson silk folds
  covers.push(
    makeCover((g, S) => {
      const bg = g.createLinearGradient(0, 0, S, S);
      bg.addColorStop(0, '#4A0F28');
      bg.addColorStop(1, '#240514');
      g.fillStyle = bg;
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 6; i++) {
        const gr = g.createLinearGradient(0, i * 28, S, i * 24 + 40);
        gr.addColorStop(0, '#2A0614');
        gr.addColorStop(0.45, i % 2 ? '#B83064' : '#8A1C46');
        gr.addColorStop(0.65, '#E472A0');
        gr.addColorStop(1, '#3A081E');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(-10, S * (0.08 + i * 0.16));
        g.bezierCurveTo(S * 0.3, S * (0.02 + i * 0.15 + (i % 2 ? 0.12 : -0.08)), S * 0.7, S * (0.24 + i * 0.14 - (i % 2 ? 0.1 : 0)), S + 10, S * (0.1 + i * 0.16));
        g.lineTo(S + 10, S);
        g.lineTo(-10, S);
        g.closePath();
        g.fill();
      }
    }),
  );

  // 5–15: designer catalog tiles used across the mosaic, skyline, clock & poster frame
  const palSpecs: [string, string, string, string][] = [
    ['#F5C419', '#E0940C', '#FFF2A0', 'disc'],
    ['#7A3EE0', '#421B98', '#D2B4FF', 'prism'],
    ['#32CE68', '#128840', '#A8FFC8', 'leaf'],
    ['#F28AB0', '#C83C74', '#FFE4EE', 'dots'],
    ['#22262E', '#0B0D12', '#687282', 'vinyl'],
    ['#F5EFE2', '#D8CCB4', '#FFFFFF', 'arch'],
    ['#F07428', '#B6380A', '#FFD498', 'sun'],
    ['#26C8DC', '#0B7E9A', '#C6FAFF', 'ripple'],
    ['#7A1424', '#440812', '#E24864', 'stripes'],
    ['#2868EC', '#1034A4', '#9CC4FF', 'orbit'],
    ['#888C94', '#545860', '#DCE0E6', 'grid'],
  ];
  palSpecs.forEach(([c1, c2, c3, kind]) => {
    covers.push(
      makeCover((g, S) => {
        const bg = g.createLinearGradient(0, 0, S, S);
        bg.addColorStop(0, c1);
        bg.addColorStop(1, c2);
        g.fillStyle = bg;
        g.fillRect(0, 0, S, S);
        g.fillStyle = c3;
        if (kind === 'disc') {
          g.beginPath();
          g.arc(S / 2, S / 2, S * 0.3, 0, TAU);
          g.fill();
          g.fillStyle = c2;
          g.beginPath();
          g.arc(S / 2, S / 2, S * 0.1, 0, TAU);
          g.fill();
        } else if (kind === 'prism') {
          g.globalAlpha = 0.85;
          g.beginPath();
          g.moveTo(S / 2, S * 0.18);
          g.lineTo(S * 0.82, S * 0.78);
          g.lineTo(S * 0.18, S * 0.78);
          g.closePath();
          g.fill();
          g.globalAlpha = 0.45;
          g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(S / 2, S * 0.18);
          g.lineTo(S * 0.5, S * 0.78);
          g.lineTo(S * 0.18, S * 0.78);
          g.closePath();
          g.fill();
        } else if (kind === 'leaf') {
          g.beginPath();
          g.ellipse(S / 2, S / 2, S * 0.24, S * 0.38, 0.45, 0, TAU);
          g.fill();
          g.strokeStyle = c2;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(S * 0.34, S * 0.76);
          g.lineTo(S * 0.66, S * 0.24);
          g.stroke();
        } else if (kind === 'dots') {
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              g.beginPath();
              g.arc(S * (0.26 + c * 0.24), S * (0.26 + r * 0.24), S * 0.085, 0, TAU);
              g.fill();
            }
          }
        } else if (kind === 'vinyl') {
          for (let r = 0.42; r > 0.14; r -= 0.06) {
            g.strokeStyle = 'rgba(255,255,255,0.16)';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(S / 2, S / 2, S * r, 0, TAU);
            g.stroke();
          }
          g.fillStyle = '#F5C419';
          g.beginPath();
          g.arc(S / 2, S / 2, S * 0.11, 0, TAU);
          g.fill();
        } else if (kind === 'arch') {
          g.strokeStyle = c2;
          g.lineWidth = 10;
          g.beginPath();
          g.arc(S / 2, S * 0.82, S * 0.28, Math.PI, 0);
          g.stroke();
          g.beginPath();
          g.arc(S / 2, S * 0.82, S * 0.44, Math.PI, 0);
          g.stroke();
        } else if (kind === 'sun') {
          g.beginPath();
          g.arc(S / 2, S * 0.56, S * 0.28, Math.PI, 0);
          g.fill();
          g.fillRect(0, S * 0.6, S, 6);
          g.fillRect(0, S * 0.71, S, 5);
          g.fillRect(0, S * 0.81, S, 4);
        } else if (kind === 'ripple') {
          g.strokeStyle = c3;
          g.lineWidth = 6;
          [0.14, 0.27, 0.4].forEach((r) => {
            g.beginPath();
            g.arc(S / 2, S / 2, S * r, 0, TAU);
            g.stroke();
          });
        } else if (kind === 'stripes') {
          for (let i = 0; i < 4; i++) g.fillRect(S * 0.18, S * (0.2 + i * 0.18), S * 0.64, S * 0.08);
        } else if (kind === 'orbit') {
          g.strokeStyle = c3;
          g.lineWidth = 6;
          g.beginPath();
          g.ellipse(S / 2, S / 2, S * 0.36, S * 0.17, -0.5, 0, TAU);
          g.stroke();
          g.beginPath();
          g.arc(S / 2, S / 2, S * 0.13, 0, TAU);
          g.fill();
        } else {
          g.fillRect(S * 0.22, S * 0.22, S * 0.24, S * 0.24);
          g.fillRect(S * 0.54, S * 0.54, S * 0.24, S * 0.24);
        }
      }),
    );
  });

  // 16: Mystery sleeve "?"
  covers.push(
    makeCover((g, S) => {
      const bg = g.createLinearGradient(0, 0, 0, S);
      bg.addColorStop(0, '#0F3B37');
      bg.addColorStop(1, '#06201E');
      g.fillStyle = bg;
      g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(180,255,244,0.5)';
      g.lineWidth = 5;
      g.strokeRect(S * 0.08, S * 0.08, S * 0.84, S * 0.84);
      g.fillStyle = '#FFFFFF';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 104px "Inter Tight",Arial,sans-serif';
      g.fillText('?', S * 0.5, S * 0.53);
    }),
  );

  return covers;
}

/** Pre-rendered grooved vinyl disc (256px sprite, drawn at 2x). */
export function buildVinyl(): HTMLCanvasElement {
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
  return c;
}
