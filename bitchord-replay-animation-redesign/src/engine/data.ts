/* Story data for BitChord Replay 26 — same narrative as V8, retimed to the soundtrack's beat grid. */

export interface Chapter {
  t: number;
  name: string;
  bg: string;
}

export const DUR = 72.072;

/** 13 chapters. Boundaries sit on the 120 BPM grid / section drops of the embedded score. */
export const CHAPTERS: Chapter[] = [
  { t: 0.0, name: '2026 Mosaic', bg: '#F4EFE2' },
  { t: 5.0, name: '48,213 Minutes', bg: '#F5C419' },
  { t: 10.2, name: '14 August', bg: '#1632E8' },
  { t: 15.7, name: 'Follow the Sun', bg: '#11163A' },
  { t: 21.2, name: 'Genre Spheres', bg: '#F9C8D4' },
  { t: 26.5, name: 'Top 5 Artists', bg: '#24B85B' },
  { t: 32.5, name: '#1 Mara Vale', bg: '#CD1108' },
  { t: 37.9, name: 'Mystery Drop', bg: '#053D3B' },
  { t: 42.9, name: 'Glass Hours', bg: '#0FA890' },
  { t: 48.7, name: 'Top 5 Songs', bg: '#F4EFE2' },
  { t: 54.5, name: '12 Months', bg: '#A80039' },
  { t: 60.7, name: 'Year in Totals', bg: '#06060A' },
  { t: 65.5, name: '2026 Poster', bg: '#06060A' },
];

export interface Artist {
  rank: number;
  name: string;
  bg: string;
  key: string;
  dark: boolean;
  minutes: number;
}

/** Top 5 artists — #5 -> #2 are the flip-card run, #1 gets her own chapter. */
export const ARTISTS: Artist[] = [
  { rank: 5, name: 'Juno Park', bg: '#24B85B', key: 'juno', dark: false, minutes: 1204 },
  { rank: 4, name: 'Aya Sol', bg: '#F5C21B', key: 'aya', dark: true, minutes: 1632 },
  { rank: 3, name: 'The Night Ferries', bg: '#1D2BE3', key: 'ferries', dark: false, minutes: 2418 },
  { rank: 2, name: 'Kofi Lumen', bg: '#12A98F', key: 'kofi', dark: false, minutes: 3976 },
];

export const MARA: Artist = { rank: 1, name: 'Mara Vale', bg: '#CD1108', key: 'mara', dark: false, minutes: 6904 };

export const RUNNERS = [
  { k: 'kofi', lbl: '2  Kofi Lumen' },
  { k: 'ferries', lbl: '3  Night Ferries' },
  { k: 'aya', lbl: '4  Aya Sol' },
  { k: 'juno', lbl: '5  Juno Park' },
];

export interface Song {
  title: string;
  artist: string;
  plays: number;
  cover: number;
  color: string;
  shelfCol: string;
}

export const SONGS: Song[] = [
  { title: 'Glass Hours', artist: 'Kofi Lumen', plays: 212, cover: 0, color: '#14BCA0', shelfCol: '#2FB9A8' },
  { title: 'Neon Tide', artist: 'Mara Vale', plays: 188, cover: 1, color: '#D42052', shelfCol: '#C95A82' },
  { title: 'Monsoon', artist: 'Aya Sol', plays: 171, cover: 2, color: '#1D94E8', shelfCol: '#5B8CE0' },
  { title: 'Ember', artist: 'The Night Ferries', plays: 154, cover: 3, color: '#E8682C', shelfCol: '#E07F52' },
  { title: 'Velvet', artist: 'Juno Park', plays: 139, cover: 4, color: '#7D2248', shelfCol: '#8A5A70' },
];

export interface Month {
  ab: string;
  full: string;
  song: string;
  bg: string;
  ring: string[];
  dark: boolean;
}

export const MONTHS: Month[] = [
  { ab: 'JAN', full: 'January', song: 'Neon Tide', bg: '#B80C38', ring: ['#18C0E0', '#F5C419', '#F26A8D', '#22262E'], dark: false },
  { ab: 'FEB', full: 'February', song: 'Velvet', bg: '#0D9482', ring: ['#F07A2A', '#F4EFE2', '#202A36', '#4AE0C4'], dark: false },
  { ab: 'MAR', full: 'March', song: 'Ember', bg: '#E8601C', ring: ['#402B72', '#F5C419', '#8E1220', '#3EA8F0'], dark: false },
  { ab: 'APR', full: 'April', song: 'Glass Hours', bg: '#2E2380', ring: ['#F5C419', '#3ED4E8', '#E03048', '#F4EFE2'], dark: false },
  { ab: 'MAY', full: 'May', song: 'Velvet', bg: '#168AE0', ring: ['#F4EFE2', '#F5C419', '#1D2BE3', '#40E088'], dark: false },
  { ab: 'JUN', full: 'June', song: 'Neon Tide', bg: '#8C0B42', ring: ['#F28AB0', '#F4EFE2', '#2A9EE8', '#F5C419'], dark: false },
  { ab: 'JUL', full: 'July', song: 'Monsoon', bg: '#1F9E70', ring: ['#F5EFE0', '#F07A2A', '#0B3E34', '#F5C419'], dark: false },
  { ab: 'AUG', full: 'August', song: 'Glass Hours', bg: '#E6DFD0', ring: ['#E03824', '#22262E', '#35D06B', '#7A8088'], dark: true },
  { ab: 'SEP', full: 'September', song: 'Monsoon', bg: '#162888', ring: ['#48D0E8', '#F28AB0', '#F5C419', '#F4EFE2'], dark: false },
  { ab: 'OCT', full: 'October', song: 'Ember', bg: '#1FB818', ring: ['#D8287A', '#F4EFE2', '#1E2428', '#F5C419'], dark: false },
  { ab: 'NOV', full: 'November', song: 'Velvet', bg: '#9E1818', ring: ['#F5C419', '#F4EFE2', '#2A2E38', '#E87A3A'], dark: false },
  { ab: 'DEC', full: 'December', song: 'Glass Hours', bg: '#14151A', ring: ['#888D96', '#E0E4EC', '#484C56', '#F5C419'], dark: false },
];

export const TOTALS = [
  { val: 1284, lbl: 'different songs', col: '#F5C419', delay: 0.15 },
  { val: 356, lbl: 'albums', col: '#FFFFFF', delay: 0.85 },
  { val: 54, lbl: 'days you pressed play', col: '#F2542D', delay: 1.55 },
];

/** Per-chapter poster frames: `hero` is the settled best frame, `win` is when the Save pill lights up. */
export const CARD_SAVES: { hero: number; win: [number, number] }[] = [
  { hero: 3.55, win: [3.2, 4.05] },
  { hero: 8.55, win: [8.2, 9.3] },
  { hero: 13.55, win: [12.8, 14.3] },
  { hero: 20.45, win: [20.0, 20.7] },
  { hero: 24.55, win: [23.8, 25.1] },
  { hero: 31.95, win: [31.5, 32.4] },
  { hero: 36.45, win: [35.9, 37.1] },
  { hero: 41.25, win: [40.7, 41.9] },
  { hero: 46.85, win: [46.2, 47.6] },
  { hero: 52.65, win: [52.0, 53.4] },
  { hero: 60.45, win: [60.0, 60.7] },
  { hero: 64.45, win: [64.0, 64.9] },
  { hero: 71.0, win: [69.4, 72.072] },
];

/** Waypoints for the travelling light mote that stitches the one-take together. */
export const SPARK_ANCHORS: [number, number, number][] = [
  [0, 470, 150],
  [5.0, 270, 470],
  [10.2, 86, 742],
  [15.7, 452, 690],
  [21.2, 270, 300],
  [26.5, 104, 214],
  [32.5, 270, 470],
  [37.9, 452, 252],
  [42.9, 270, 552],
  [48.7, 86, 414],
  [54.5, 452, 782],
  [60.7, 270, 322],
  [65.5, 474, 858],
  [72.072, 270, 884],
];

export function chapterIndex(t: number) {
  let ci = 0;
  for (let i = 0; i < CHAPTERS.length; i++) if (t >= CHAPTERS[i].t) ci = i;
  return ci;
}

export function chapterEnd(ci: number) {
  return ci < CHAPTERS.length - 1 ? CHAPTERS[ci + 1].t : DUR;
}
