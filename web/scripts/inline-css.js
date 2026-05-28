import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const dir = dirname(fileURLToPath(import.meta.url))
const dist = join(dir, '..', 'dist')

const html = readFileSync(join(dist, 'index.html'), 'utf-8')

const assetDir = join(dist, 'assets')
let cssContent = ''
for (const f of readdirSync(assetDir)) {
  if (f.endsWith('.css')) {
    cssContent = readFileSync(join(assetDir, f), 'utf-8')
  }
}

const result = html.replace(
  /<link rel="stylesheet"[^>]*href="[^"]*\.css"[^>]*\/?>/,
  `<style>${cssContent}</style>`,
)

writeFileSync(join(dist, 'index.html'), result)
