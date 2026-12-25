
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from '@unplugin-pwa/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      strategies: 'buildSW',

      // Keep manual registration for existing flood push notifications.
      injectRegister: false,

      // Keep the existing service worker URL.
      filename: 'flood-push-sw.js',

      // Build the custom service worker from src.
      buildSW: {
        swSrc: 'src/flood-push-sw.js',
        inlineWorkboxRuntime: true,
      },

      // KWIFT installation information.
      manifest: {
        id: '/',
        name: 'KWIFT - Flood Monitoring',
        short_name: 'KWIFT',
        description: 'Sarawak flood monitoring and community response platform.',
        theme_color: '#1b3461',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],

  // Proxy API requests during Vite Preview.
  preview: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
