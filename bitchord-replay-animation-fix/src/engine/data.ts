// Original Replay 26 beat sheet, in seconds. The chapter in-points and stats are
// shared by playback, the scene picker, the recorded score and PNG exports.
export const DUR = 72.072
export const YEAR = '2026'
export const MINUTES = 48213
export const DAYS = 54
export interface Chapter {
  t: number
  name: string
  hero: number
  description: string
}
export const CHAPTERS: Chapter[] = [
  {
    t: 0,
    name: '2026 Mosaic',
    hero: 3.55,
    description: 'Album covers assemble into 2026. You pressed play on 54 days.',
  },
  {
    t: 5,
    name: '48,213 Minutes',
    hero: 8.55,
    description: '48,213 minutes, or 33 and a half days of music.',
  },
  {
    t: 10.2,
    name: '14 August',
    hero: 13.55,
    description: 'Your biggest day: 612 minutes, compared with an average of 132.',
  },
  { t: 15.7, name: 'Follow the Sun', hero: 20.25, description: 'Your listening peaked at 11 PM.' },
  {
    t: 21.2,
    name: 'Genre Spheres',
    hero: 24.55,
    description: 'Indie Pop, Afrobeats, Electronic, R&B and Amapiano.',
  },
  {
    t: 26.5,
    name: 'Top 5 Artists',
    hero: 31.7,
    description: 'Juno Park, Aya Sol, The Night Ferries and Kofi Lumen count down to your number one.',
  },
  {
    t: 32.5,
    name: '#1 Mara Vale',
    hero: 36.45,
    description: 'Mara Vale, your top artist with 6,904 minutes.',
  },
  {
    t: 37.9,
    name: 'Mystery Drop',
    hero: 41.25,
    description: 'The mystery sleeve spins to reveal your most-played song.',
  },
  { t: 42.9, name: 'Glass Hours', hero: 46.85, description: 'Glass Hours by Kofi Lumen, played 212 times.' },
  {
    t: 48.7,
    name: 'Top 5 Songs',
    hero: 52.65,
    description: 'Glass Hours, Neon Tide, Monsoon, Ember and Velvet.',
  },
  {
    t: 54.5,
    name: '12 Months',
    hero: 60,
    description: 'Your most played songs from January through December.',
  },
  {
    t: 60.7,
    name: 'Year in Totals',
    hero: 64.45,
    description: '1,284 songs. 356 albums. 54 days you pressed play.',
  },
  {
    t: 65.5,
    name: '2026 Poster',
    hero: 71,
    description: 'Your 2026 in sound. Save a poster of your top artists, songs and listening stats.',
  },
]
export const ARTISTS = [
  { rank: 1, name: 'Mara Vale', bg: '#fa492c', key: 'mara', minutes: 6904 },
  { rank: 2, name: 'Kofi Lumen', bg: '#33d0aa', key: 'kofi', minutes: 3976 },
  { rank: 3, name: 'The Night Ferries', bg: '#333add', key: 'ferries', minutes: 2418 },
  { rank: 4, name: 'Aya Sol', bg: '#ffd635', key: 'aya', minutes: 1632 },
  { rank: 5, name: 'Juno Park', bg: '#51cc76', key: 'juno', minutes: 1204 },
]
export const SONGS = [
  { title: 'Glass Hours', artist: 'Kofi Lumen', plays: 212, cover: 'glass', color: '#24b79e' },
  { title: 'Neon Tide', artist: 'Mara Vale', plays: 188, cover: 'neon', color: '#ed4981' },
  { title: 'Monsoon', artist: 'Aya Sol', plays: 171, cover: 'monsoon', color: '#4b70f3' },
  { title: 'Ember', artist: 'The Night Ferries', plays: 154, cover: 'ember', color: '#f85f2c' },
  { title: 'Velvet', artist: 'Juno Park', plays: 139, cover: 'velvet', color: '#9577d0' },
]
export const GENRES = [
  { name: 'Indie Pop', pct: 34, color: '#ff392c' },
  { name: 'Afrobeats', pct: 24, color: '#3e48fb' },
  { name: 'Electronic', pct: 18, color: '#ffce1e' },
  { name: 'R&B', pct: 14, color: '#18b67f' },
  { name: 'Amapiano', pct: 10, color: '#35294c' },
]
export const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
export const ON_REPEAT = [1, 4, 3, 0, 4, 1, 2, 0, 2, 3, 4, 0]
export const TOTALS = [
  { val: 1284, label: 'different songs' },
  { val: 356, label: 'albums' },
  { val: DAYS, label: 'days you pressed play' },
]
export const COVERS = ['glass', 'neon', 'monsoon', 'ember', 'velvet', 'orbit']
export function chapterIndex(t: number) {
  let i = 0
  while (i + 1 < CHAPTERS.length && CHAPTERS[i + 1].t <= t) i++
  return i
}
export const pad = (n: number) => String(n).padStart(2, '0')
export const clock = (t: number) => `${Math.floor(t / 60)}:${pad(Math.floor(t) % 60)}`
export const count = (n: number) => Math.round(n).toLocaleString('en-US')
