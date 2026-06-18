import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '渠道拜访副驾',
        short_name: '拜访副驾',
        description: '券商渠道专员移动工作台',
        theme_color: '#C00000',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            // 同时匹配本地代理 /api/ 与线上后端域名下的 /api/
            urlPattern: /\/api\//i,
            handler: 'NetworkFirst',
            options: { cacheName: 'api-cache', networkTimeoutSeconds: 10 },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,            // 监听 0.0.0.0，局域网 / 隧道可访问
    allowedHosts: true,    // 允许 trycloudflare / loca.lt 等隧道域名
    proxy: {
      // 一个链接同时通前后端：/api 反代到本机后端 3001
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
});
