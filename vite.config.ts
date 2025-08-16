import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Optional PWA plugin to handle service workers and precaching
    VitePWA({
      registerType: 'autoUpdate', // ensures old service worker is updated
      includeAssets: [
        'favicon.ico',
        'robots.txt',
        'apple-touch-icon.png',
        'android-chrome-192x192.png',
        'android-chrome-512x512.png'
      ],
      manifest: {
        name: 'RoboJust Ecommerce',
        short_name: 'RoboJust',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ff474d',
        icons: [
          {
            src: 'android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist', // Vercel expects this folder
    minify: 'esbuild', // faster and compatible
  },
  base: './', // ensures assets load correctly on Vercel
});
