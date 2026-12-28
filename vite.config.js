import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const basePath = process.env.VITE_BASE_PATH || './'
const redirectBase = basePath.startsWith('/') ? basePath : '/'

const siteMetaPlugin = () => ({
  name: 'site-meta',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const raw = fs.readFileSync(
        fileURLToPath(new URL('./src/data/site.json', import.meta.url)),
        'utf-8'
      )
      const { meta } = JSON.parse(raw)
      const ogImage = meta.url ? `${meta.url}${meta.ogImage}` : meta.ogImage
      const replacements = {
        '{{SITE_TITLE}}': escapeHtml(meta.title),
        '{{SITE_DESCRIPTION}}': escapeHtml(meta.description),
        '{{SITE_KEYWORDS}}': escapeHtml(meta.keywords),
        '{{THEME_COLOR}}': escapeHtml(meta.themeColor),
        '{{OG_IMAGE}}': escapeHtml(ogImage)
      }
      let out = html
      for (const [token, val] of Object.entries(replacements)) {
        out = out.split(token).join(val)
      }
      return out
    }
  },
  closeBundle() {
    const file = path.resolve(
      fileURLToPath(new URL('./dist/404.html', import.meta.url))
    )
    if (!fs.existsSync(file)) return
    const content = fs.readFileSync(file, 'utf-8')
    fs.writeFileSync(file, content.split('__BASE_PATH__').join(redirectBase))
  }
})

export default defineConfig({
  base: basePath,
  plugins: [vue(), siteMetaPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
