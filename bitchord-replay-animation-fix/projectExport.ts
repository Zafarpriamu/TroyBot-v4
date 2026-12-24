import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { strToU8, zipSync } from 'fflate'

// An explicit manifest keeps this export limited to the animation. No upload,
// site infrastructure, unrelated files, environment variables or git metadata.
const sources = [
  'README.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'eslint.config.js',
  'projectExport.ts',
  'public/favicon.svg',
  'src/main.tsx',
  'src/index.css',
  'src/App.tsx',
  ...['assets', 'data', 'draw', 'engine', 'export', 'film', 'math'].map((n) => `src/engine/${n}.ts`),
  ...['opening', 'time', 'music', 'finale'].map((n) => `src/engine/scenes/${n}.ts`),
  'src/assets/credits.txt',
  'src/assets/replay26.mp3',
  'src/assets/spectrum.bin',
  ...[
    'aya',
    'ember',
    'ferries',
    'glass',
    'grain',
    'juno',
    'kofi',
    'listener',
    'mara',
    'monsoon',
    'neon',
    'orbit',
    'velvet',
  ].map((n) => `src/assets/art/${n}.webp`),
]
const config = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { projectExport } from './projectExport'

export default defineConfig({ base: './', plugins: [react(), tailwindcss(), projectExport()] })
`

export function projectExport(): Plugin {
  return {
    name: 'replay-project-archive',
    apply: 'build',
    generateBundle() {
      const root = 'bitchord-replay-animation-redesign/'
      const files: Record<string, Uint8Array> = {}
      for (const name of sources) files[root + name] = readFileSync(name)
      const document = readFileSync('index.html', 'utf8').replace(
        /<script\b(?![^>]*\bsrc="\/src\/main\.tsx")[^>]*>[\s\S]*?<\/script>/gi,
        '',
      )
      files[root + 'index.html'] = strToU8(document.trim() + '\n')
      files[root + 'vite.config.ts'] = strToU8(config)
      files[root + '.gitignore'] = strToU8('node_modules\ndist\n.DS_Store\n.vercel\n')
      this.emitFile({
        type: 'asset',
        fileName: 'bitchord-replay-2026-source.zip',
        source: zipSync(files, { level: 2 }),
      })
      this.emitFile({
        type: 'asset',
        fileName: 'credits.txt',
        source: readFileSync('src/assets/credits.txt'),
      })
    },
  }
}
