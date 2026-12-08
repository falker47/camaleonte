import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative paths keep the same build valid under GitHub Pages (/camaleonte/)
  // and inside the Capacitor WebView.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // An update is applied only at Home (see main.tsx), never in the middle of a game.
      registerType: 'prompt',
      // The install icons are fetched by the browser when installing, online:
      // precaching them only made the first visit download ~650 KiB more.
      includeManifestIcons: false,
      manifest: {
        name: 'Camaleonte — Gioco di Deduzione',
        short_name: 'Camaleonte',
        description: 'Il gioco di deduzione sociale per feste',
        lang: 'it',
        theme_color: '#0f0a1e',
        background_color: '#0f0a1e',
        display: 'standalone',
        orientation: 'portrait',
        scope: './',
        start_url: './',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
        // Link-preview images are only read by social networks, not by the game.
        globIgnores: ['**/node_modules/**/*', 'preview.png', 'camaleonte-3-2-ratio.png', 'camaleonte-square.png', 'icons/**'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        clientsClaim: true,
      },
    }),
  ],
})
