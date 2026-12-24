import { urls } from './assets'
import credits from '../assets/credits.txt?raw'

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}
async function dataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url
  const response = await fetch(url)
  if (!response.ok) throw new Error('Asset not available')
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
async function embedCss(link: HTMLLinkElement) {
  const css = await fetch(link.href).then((r) => r.text())
  const paths = Array.from(css.matchAll(/url\(\s*["']?([^\s)"']+)["']?\s*\)/g), (m) => m[1]).filter(
    (p) => !p.startsWith('data:') && !p.startsWith('#'),
  )
  let body = css
  for (const path of new Set(paths))
    body = body.replaceAll(path, await dataUrl(new URL(path, link.href).href))
  return body
}
// Repackage only the compiled app, fonts and licensed media. The host's preview
// instrumentation is not part of the downloaded, double-clickable player.
export async function downloadHtml() {
  const embedded = document.getElementById('replay-module')
  const code = embedded?.textContent || (await fetch(import.meta.url).then((r) => r.text()))
  if (!code) throw new Error('Animation is unavailable')
  const css =
    document.getElementById('replay-style')?.textContent ||
    (
      await Promise.all(
        [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(embedCss),
      )
    ).join('\n')
  const files = Object.fromEntries(
    await Promise.all(Object.entries(urls).map(async ([name, url]) => [name, await dataUrl(url)])),
  )
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>BitChord — Replay 2026</title><style id="replay-style">${css}</style></head><body><div id="root"></div><script>window.__REPLAY_MEDIA__=${JSON.stringify(files)};</script><script id="replay-module" type="module">${code.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
  downloadBlob(
    new Blob([html, '\n<!--\n', credits.replaceAll('--', '—'), '\n-->\n'], {
      type: 'text/html;charset=utf-8',
    }),
    'bitchord-replay-2026.html',
  )
}

export async function downloadSource() {
  const name = 'bitchord-replay-2026-source.zip'
  const response = await fetch(new URL(name, document.baseURI))
  if (!response.ok) throw new Error('Source archive is unavailable')
  downloadBlob(await response.blob(), name)
}
