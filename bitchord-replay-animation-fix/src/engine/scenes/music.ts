import { ARTISTS, SONGS, count } from '../data'
import { Frame, GOLD, INK, PAPER, WHITE } from '../draw'
import { TAU, clamp, elastic, frac, inside, out, rng, seg, step } from '../math'

const random = rng(412)
const rain = Array.from({ length: 34 }, () => ({
  x: random(),
  y: random(),
  r: random(),
  a: random() * TAU,
  spd: random(),
}))

function nameLockup(
  p: Frame,
  lines: string[],
  t: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fg: string,
) {
  lines.forEach((line, i) =>
    p.rise(line, x, y + i * h * 1.12, w, h, fg, t - i * 0.09, 'bold', p.wide ? 'left' : 'center'),
  )
}
export function artists(p: Frame, u: number) {
  const { w, h, wide, c } = p
  const turn = clamp(Math.floor(u / 1.5), 0, 3),
    local = u - turn * 1.5 + (turn === 0 ? 0.24 * (1 - step(u, 0.34, 1.08)) : 0)
  const a = ARTISTS[4 - turn],
    prev = ARTISTS[Math.min(4, 5 - turn)]
  const s = Math.min(h * (wide ? 0.7 : 0.426), w * (wide ? 0.385 : 0.7)),
    x = wide ? w * 0.68 : w * 0.5,
    y = h * (wide ? 0.502 : 0.375)
  p.wash(prev.bg)
  const sweep = out(seg(local, 0, 0.47))
  c.save()
  c.beginPath()
  c.arc(x, y, Math.hypot(w, h) * sweep, 0, TAU)
  c.clip()
  p.wash(a.bg)
  c.restore()
  p.alpha(0.075, () => {
    for (let i = 0; i < 14; i++) p.oval(x, y, s * (0.75 + 0.042 * i), s * (0.75 + 0.042 * i), 0, INK, 2)
  })
  const fg = a.rank === 3 ? WHITE : INK
  const rot = (turn % 2 === 0 ? -0.083 : 0.065) * step(local, 0, 0.36) * (1 - step(local, 1.23, 1.5))
  const inK = elastic(local + 0.01, 12, 0.79),
    exit = inside(seg(local, 1.24, 1.5))
  p.disc(x + s * 0.26, y, s * 0.485, u * 2, GOLD)
  p.at(x, y, rot + 0.015 * Math.sin(u * 3), 1, 1, () => {
    p.at(0, 0, -0.15, 1, 1, () => p.rect(-s * 0.51, -s * 0.51, 1.02 * s, 1.02 * s, INK))
    const pitch = Math.sin(Math.PI * 0.5 * seg(local, 0, 0.25)) * Math.cos(Math.PI * 0.5 * exit)
    p.at(0, 0, 0, Math.max(0.012, pitch), 1, () => {
      p.rect(-s * 0.516, -s * 0.516, s * 1.032, s * 1.032, PAPER)
      p.image(a.key, -s * 0.5, -s * 0.5, s)
      p.glint(-s * 0.5, -s * 0.5, s, s, seg(local, 0.5, 0.92))
    })
  })
  const tx = wide ? w * 0.066 : w * 0.5,
    label = wide ? 'left' : 'center'
  const lineWidth = wide ? w * 0.39 : w * 0.84
  const ty = h * (wide ? 0.305 : 0.667)
  const th = Math.min(h * (wide ? 0.149 : 0.081), s * 0.29)
  p.label('TOP 5 ARTISTS', tx, h * (wide ? 0.184 : 0.068), wide ? 28 : 34, fg, label, 'mono', 0.145)
  const names = a.name === 'The Night Ferries' ? ['The Night', 'Ferries'] : a.name.split(' ')
  p.alpha(1 - exit, () => {
    nameLockup(p, names, local + 0.1, tx, ty, lineWidth, th, fg)
    p.rise(
      `${count(a.minutes * out(seg(local, 0.04, 0.64)))} minutes`,
      tx,
      ty + th * 2.66,
      lineWidth,
      th * 0.36,
      fg,
      local - 0.13,
      'medium',
      label,
    )
  })
  const scale = elastic(local - 0.08, 17, 0.58) * (1 - exit)
  p.at(x + s * 0.415, y - s * 0.389, 0.135, scale, scale, () => {
    p.burst(0, 0, s * 0.201, fg, 0.15 + u * 0.34, 20, 0.832)
    p.label(`#${a.rank}`, 0, 0, s * 0.134, a.bg, 'center', 'bold', -0.035)
  })
  p.marks(x - s * 0.514, y + s * 0.329, s * 0.164 * inK, fg, -2.15)
}

export function mara(p: Frame, u: number) {
  const { c, w, h, wide } = p
  p.wash('#ca211d', '#ff5437', 0.31, 0.33)
  const zoom = 1 + (1 - out(seg(u, -0.2, 1.6))) * 0.31 + 0.041 * step(u, 1.66, 5.14)
  const s = wide ? Math.max(w * 0.575, h) : Math.min(w * 1.08, h * 0.665)
  const area = wide ? w * 0.444 : 0
  const bottom = wide ? h : h * 0.565
  const cut = rng(232)
  const points = Array.from({ length: 123 }, (_, i) => {
    const q = i / 122,
      v = (cut() - 0.5) * 25
    return wide
      ? [area + v + (1 - q) * w * 0.078 + 18 * Math.sin(q * 13), q * h]
      : [q * w, bottom + v + Math.sin(q * 7) * 17]
  })
  for (let n = 0; n < 2; n++) {
    c.save()
    c.beginPath()
    c.moveTo(w, 0)
    if (wide) c.lineTo(w, h)
    else c.lineTo(0, 0)
    if (wide) for (let i = points.length - 1; i >= 0; i--) c.lineTo(points[i][0] - (1 - n) * 11, points[i][1])
    else for (const pt of points) c.lineTo(pt[0], pt[1] + (1 - n) * 10)
    c.closePath()
    c.clip()
    if (!n) p.rect(0, 0, w, h, PAPER)
    else
      p.camera(w * (wide ? 0.74 : 0.54), bottom * 0.41, zoom, 0.013 * Math.sin(u * 0.93), () => {
        p.rect(0, 0, w, h, INK)
        p.image('mara', w - s, -s * 0.045, s)
        p.rect(0, 0, w, h, '#ff271013')
      })
    c.restore()
  }
  const x = wide ? w * 0.068 : w * 0.071,
    y = wide ? h * 0.147 : h * 0.608
  const tw = w * (wide ? 0.355 : 0.667),
    th = h * (wide ? 0.176 : 0.085)
  p.rise('Your top artist', x, y, tw, h * (wide ? 0.062 : 0.035), WHITE, u + 0.02, 'medium')
  p.rise('Mara', x, y + th * 0.6, tw, th, WHITE, u - 0.135, 'bold')
  p.rise('Vale', x, y + th * 1.7, tw, th, WHITE, u - 0.285, 'bold')
  p.underline(x + 14, y + th * 2.8, tw * 0.76, GOLD, seg(u, 0.52, 1.15), wide ? 14 : 10)
  p.rise(
    `${count(6904 * out(seg(u, 0.52, 2.05)))} minutes`,
    x,
    y + 3.18 * th,
    tw * 1.38,
    th * 0.35,
    WHITE,
    u - 0.65,
    'headline',
  )
  const r = wide ? Math.min(h * 0.158, w * 0.092) : Math.min(w * 0.17, h * 0.112)
  const a = elastic(u - 0.4, 11, 0.59)
  p.at(w * (wide ? 0.518 : 0.776), h * (wide ? 0.412 : 0.586), -0.16, a, a, () => {
    p.burst(0, 0, r, GOLD, u * 0.22, 19, 0.83)
    p.label('#1', 0, 0, r * 0.755, INK, 'center', 'black')
  })
  p.star(w * 0.923, bottom * 0.13, 46 + 9 * p.beat, WHITE, -0.13 + u * 0.19)
  p.star(w * 0.883, bottom * 0.208, 21, WHITE, -0.14)
  p.marks(w * 0.83, bottom * 0.674, s * 0.104, GOLD, 1.64 + 0.08 * Math.sin(u * 3))
}

function mysterySleeve(p: Frame, s: number, u: number) {
  p.rect(-s * 0.5, -s * 0.5, s, s, '#172427')
  const c = p.c
  c.save()
  c.beginPath()
  c.rect(-s * 0.5, -s * 0.5, s, s)
  c.clip()
  for (let z = 0; z < 24; z++)
    p.oval(0, 0, s * (0.11 + z * 0.033), s * (0.23 + z * 0.033), u * 0.74, '#47dabc', s * 0.009)
  p.burst(0, 0, s * 0.438, '#54e1bd', -u * 0.2, 19, 0.85)
  p.fit('?', 0, -s * 0.271, s * 0.39, s * 0.568, INK, 'bold', 'center', true)
  p.glint(-s * 0.5, -s * 0.5, s, s, seg(u, 1.53, 2.25))
  c.restore()
}

function vinylPair(p: Frame, u: number, revealed: boolean) {
  const { w, h, wide, t, beat } = p
  const s = Math.min(wide ? w * 0.342 : w * 0.657, h * (wide ? 0.658 : 0.46))
  const x = w * (wide ? 0.668 : 0.433),
    y = h * (wide ? 0.495 : 0.644)
  const flip = step(t, 42.42, 43.1),
    turn = Math.cos(flip * Math.PI)
  const floatY = Math.sin(t * 2.1) * s * 0.022
  const arrive = revealed ? 1 : elastic(u + 0.492, 8, 0.72)
  const pull = revealed ? 0.24 + 0.17 * step(u, 0.25, 1.45) : 0.24 * step(u, 0.735, 1.87)
  const rot = -0.13 + 0.055 * Math.sin(t * 1.42) + flip * 0.13
  const orbit = elastic(u - 0.62, 8, 0.87)
  const direction = u * 1.15
  const rings = (front: boolean) => {
    if (!revealed || orbit <= 0) return
    for (let j = 0; j < 3; j++) {
      const angle = -0.39 + j * 0.283 + 0.09 * Math.cos(direction * 0.85 + j)
      const radius = (0.847 - j * 0.041) * s * orbit,
        ry = (0.175 + j * 0.072) * s * orbit
      p.oval(
        x + s * 0.15,
        y,
        radius,
        ry,
        angle,
        front ? '#fffbe499' : '#faffefb3',
        j === 0 ? 4.3 : 1.8,
        front ? 0 : Math.PI,
        front ? Math.PI : TAU,
      )
      const a = u * (1.64 + j * 0.36) + j * 1.82
      if (Math.sin(a) > 0 === front) {
        const xx = Math.cos(a) * radius,
          yy = Math.sin(a) * ry
        p.star(
          x + s * 0.15 + Math.cos(angle) * xx - Math.sin(angle) * yy,
          y + Math.cos(angle) * yy + Math.sin(angle) * xx,
          s * 0.057 * (1 + beat * 0.26),
          WHITE,
          0.33 * a,
        )
      }
    }
  }
  rings(false)
  p.at(x, y + floatY - (1 - arrive) * s * 1.4, rot + (1 - arrive) * 1.2, arrive, arrive, () => {
    p.disc(pull * s, 0, s * 0.493, t * 1.83, '#60efcb', revealed ? 'glass' : undefined)
    p.at(0, 0, 0, Math.max(0.024, Math.abs(turn)), 1, () => {
      p.rect(-s * 0.482, -s * 0.471, s, s, '#090a0b61')
      if (turn < 0) {
        p.image('glass', -s * 0.5, -s * 0.5, s)
        p.glint(-s * 0.5, -s * 0.5, s, s, seg(u, 0.42, 1.28))
      } else mysterySleeve(p, s, u)
    })
  })
  rings(true)
}

export function mystery(p: Frame, u: number) {
  const { w, h, wide } = p
  p.wash('#032d2c', '#106258', 0.64, 0.49)
  for (const v of rain) {
    const flight = frac(v.y + (u + 0.11) * (0.139 + v.spd * 0.18))
    const fall =
      flight < 0.78
        ? (flight / 0.78) ** 1.67
        : 1 - Math.abs(Math.sin((flight - 0.78) * 29)) * Math.exp(-(flight - 0.78) * 10) * 0.205
    const x = v.x * w,
      y = fall * (h + 72) - 122,
      r = 36 + v.r * 92
    const safe = wide ? x < w * 0.5 && y > h * 0.16 && y < h * 0.79 : y > h * 0.07 && y < h * 0.34
    p.alpha((safe ? 0.115 : 0.78) * step(u, -0.3, 0.64) * (1 - step(flight, 0.93, 1)), () =>
      p.sleeve(p.cover(Math.floor(v.a)), x, y, r, v.a + u * (v.r - 0.62) * 4, Math.cos(v.spd * u * 4)),
    )
  }
  const x = wide ? w * 0.072 : w * 0.5,
    y = h * (wide ? 0.269 : 0.09),
    wid = w * (wide ? 0.365 : 0.81),
    th = h * (wide ? 0.118 : 0.066)
  const align = wide ? 'left' : 'center'
  p.rise('The song', x, y, wid, th, WHITE, u + 0.09, 'headline', align)
  p.rise('you wore', x, y + 1.19 * th, wid, th, WHITE, u - 0.12, 'headline', align)
  p.rise('out?', x, y + 2.36 * th, wid, th * 1.53, '#54e1bd', u - 0.34, 'serif', align)
  vinylPair(p, u, false)
  p.marks(w * (wide ? 0.798 : 0.721), h * (wide ? 0.195 : 0.344), 79 * (1 + p.beat * 0.1), GOLD, 0.73)
}

export function glass(p: Frame, u: number) {
  const { w, h, wide } = p
  p.wash('#24bfa7', '#a3fbe2', 0.33, 0.34)
  for (let i = 0; i < 7; i++)
    p.oval(
      w * 0.782,
      h * 0.501,
      h * (0.48 + 0.052 * i + 0.026 * Math.sin(3 * u)),
      h * (0.48 + 0.052 * i + 0.026 * Math.sin(3 * u)),
      0,
      '#09504b20',
      2,
    )
  const x = wide ? w * 0.068 : w * 0.5,
    y = h * (wide ? 0.198 : 0.058),
    align = wide ? 'left' : 'center'
  const tw = w * (wide ? 0.361 : 0.833),
    th = h * (wide ? 0.146 : 0.081)
  if (wide) nameLockup(p, ['Glass', 'Hours'], u + 0.1, x, y, tw, th, INK)
  else p.rise('Glass Hours', x, y, tw, th, INK, u + 0.11, 'bold', 'center')
  const captionY = wide ? y + th * 2.52 : y + th * 1.37
  p.rise('Kofi Lumen', x, captionY, tw, th * 0.426, INK, u - 0.22, 'medium', align)
  const ty = wide ? captionY + th * 0.786 : captionY + th * 0.727
  p.rise(
    `${Math.round(212 * out(seg(u, 0.64, 2.85)))} plays`,
    x,
    ty,
    tw * 0.88,
    th * 0.86,
    INK,
    u - 0.5,
    'serif',
    align,
  )
  p.underline(wide ? x : w * 0.32, ty + th * 0.91, tw * (wide ? 0.69 : 0.43), WHITE, seg(u, 1.4, 2.17), 10)
  vinylPair(p, u, true)
}

export function songs(p: Frame, u: number) {
  const { w, h, wide } = p
  p.wash('#ede2c9', '#fff9ed', 0.35, 0.3)
  const left = wide ? w * 0.064 : w * 0.072
  if (wide) {
    p.rise('Your top', left, h * 0.119, w * 0.332, h * 0.126, INK, u + 0.11, 'bold')
    p.rise('5 songs', left, h * 0.268, w * 0.352, h * 0.169, '#ea432b', u - 0.014, 'serif')
    p.disc(left + w * 0.115, h * 1.022, Math.min(w * 0.271, h * 0.55), u * 0.832, '#f94e31', 'glass')
    p.star(left + w * 0.227, h * 0.581, 86 * elastic(u - 0.21), GOLD, u * 0.4)
  } else {
    p.rise('Your top 5 songs', left, h * 0.061, w * 0.855, h * 0.073, INK, u + 0.16, 'bold')
    p.underline(left + w * 0.36, h * 0.137, w * 0.459, '#f64825', seg(u, 0.18, 0.78), 10)
  }
  const start = wide ? w * 0.458 : left,
    bw = wide ? w * 0.478 : w - 2 * left
  const row = h * (wide ? 0.165 : 0.151),
    y0 = h * (wide ? 0.09 : 0.19)
  const s = Math.min(row * 0.768, bw * 0.218)
  SONGS.forEach((song, i) => {
    const local = u - 0.175 * i - 0.02,
      a = elastic(local, 10, 0.79)
    if (local <= 0) return
    const y = y0 + row * i
    p.alpha(a, () =>
      p.at(start + bw * (1 - a), y + row * 0.5, 0, 1, 1, () => {
        const rnk = bw * 0.074
        p.label(`${i + 1}`, 0, 0, Math.min(row * 0.342, bw * 0.06), INK, 'left', 'bold')
        p.sleeve(song.cover, rnk + s / 2, 0, s, -(1 - a) * 0.7, 1, true)
        const x = rnk + s + bw * 0.037,
          tw = bw - x
        p.label(
          song.title,
          x,
          -s * 0.277,
          Math.min(row * 0.323, bw * 0.069),
          INK,
          'left',
          'headline',
          -0.025,
          tw * 0.7,
        )
        p.label(
          song.artist,
          x,
          s * 0.085,
          Math.min(row * 0.189, bw * 0.039),
          '#4c4541',
          'left',
          'medium',
          -0.025,
          tw * 0.74,
        )
        const v = out(seg(local, 0.03, 1.68))
        p.label(
          `${Math.round(v * song.plays)}`,
          bw,
          -s * 0.239,
          Math.min(row * 0.294, bw * 0.061),
          INK,
          'right',
          'bold',
          -0.036,
        )
        p.label('PLAYS', bw, s * 0.117, Math.min(row * 0.136, bw * 0.026), '#63594c', 'right', 'mono')
        const width = (tw * song.plays) / 212
        for (let k = 0; k < 64; k++) {
          if (k / 64 > v) break
          const b = width / 64,
            high = s * (0.064 + 0.071 * Math.sin(k * 1.2 + i * 4 + p.t * 4) ** 2)
          p.rect(x + (width * k) / 64, s * 0.433 - high * 0.5, b * 0.704, high, song.color)
        }
      }),
    )
  })
}
