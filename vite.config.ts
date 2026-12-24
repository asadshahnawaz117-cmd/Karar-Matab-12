import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Actively unregisters any previously stuck Workbox service worker and clears
        // stale caches on returning browsers so published links always serve fresh HTML/CSS/JS.
        selfDestroying: true,
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon-16x16.png',
          'favicon-32x32.png',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Karar Matab — Pure Hikmat',
          short_name: 'Karar Matab',
          description:
            'Pure Unani herbal formulations, custom herbal baskets, bulk herbs, and Hakeem consultations by Asad Web Developer.',
          theme_color: '#064E2B',
          background_color: '#FFFFFF',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Inlines the compiled CSS directly into dist/index.html (and removes crossorigin
      // from stylesheet tags) so production/published links render 100% styled on the very
      // first byte — even behind proxies or auth-gated URLs that could block external CSS.
      {
        name: 'inline-production-css',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }
          let html = fs.readFileSync(indexPath, 'utf8');
          const linkRegex = /<link\s+rel="stylesheet"[^>]*href="\/?(assets\/[^"]+\.css)"[^>]*>/gi;
          html = html.replace(linkRegex, (match, relCssPath: string) => {
            const fullCssPath = path.join(distDir, relCssPath);
            if (fs.existsSync(fullCssPath)) {
              const cssContent = fs.readFileSync(fullCssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
              return `<style id="karar-inlined-css">${cssContent}</style>`;
            }
            return match.replace(/\s+crossorigin(="[^"]*")?/gi, '');
          });
          fs.writeFileSync(indexPath, html, 'utf8');
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Also removes unreferenced chat attachment folder from dist/.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const distChatAttachments = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distChatAttachments)) {
            fs.rmSync(distChatAttachments, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      cssCodeSplit: false,
      chunkSizeWarningLimit: 750,
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@supabase')) {
              return 'supabase-vendor';
            }
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'firebase-vendor';
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
