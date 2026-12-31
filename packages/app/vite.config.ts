import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { attachPhoneCamera } from './server/phone-camera.js';

const appPath = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig(({ command, mode }) => {
  const { CPTIMER_PHONE_ORIGIN } = loadEnv(mode, process.cwd(), 'CPTIMER_');
  const phoneUrl = CPTIMER_PHONE_ORIGIN ? new URL(CPTIMER_PHONE_ORIGIN) : undefined;
  if (phoneUrl && (phoneUrl.protocol !== 'https:' || phoneUrl.href !== `${phoneUrl.origin}/`)) {
    throw new Error('CPTIMER_PHONE_ORIGIN must be an HTTPS origin without a path.');
  }
  const visionProxy={ '/api/cptimer-vision': { target:`http://127.0.0.1:${process.env.CPTIMER_VISION_PORT||8770}`,changeOrigin:false } };
  return {
    define: {
      __PHONE_CAMERA_ORIGIN__: JSON.stringify(phoneUrl?.origin ?? ''),
      'process.env.BASE_URI': JSON.stringify(''),
      'process.env.ENV': JSON.stringify(command === 'serve' ? 'development' : 'production'),
      'process.env.RESOURCES_BASE_URI': JSON.stringify('/cubedesk'),
    },
    resolve: {
      alias: [
        { find: '@cptimer', replacement: appPath('./src') },
        { find: 'cubejs', replacement: appPath('./cubedesk/vendor/cubejs/cube.js') },
        { find: '@/client/shared', replacement: appPath('./cubedesk/client/shared') },
        { find: '@/shared', replacement: appPath('./cubedesk/shared') },
        { find: '@/types', replacement: appPath('./cubedesk/types') },
        { find: '@', replacement: appPath('./cubedesk/client') },
      ],
    },
    plugins: [
      {
        name: 'cubedesk-legacy-css-layer',
        enforce: 'pre',
        transform(source, id) {
          const file = id.split('?')[0];
          if (file?.startsWith(appPath('./cubedesk/client/')) &&
              file.endsWith('.css') && file !== appPath('./cubedesk/client/styles/index.css')) {
            return `@layer theme, base, components, utilities;\n@layer components {\n${source}\n}`;
          }
        },
      },
      tailwindcss(),
      react(),

      {
        name: 'phone-camera-signaling',
        configureServer({ httpServer }) {
          if (httpServer) attachPhoneCamera(httpServer, phoneUrl?.origin);
        },
        configurePreviewServer({ httpServer }) {
          attachPhoneCamera(httpServer, phoneUrl?.origin);
        },
      },
      // Installable and fully offline: the service worker precaches the app,
      // fonts and cubing.js (scramble workers and the 3D preview included).
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon3.svg'],
        manifest: {
          name: 'ScrambleCam',
          short_name: 'ScrambleCam',
          description: 'A local speedcubing timer with WCA scrambles, session statistics and video reconstruction.',
          theme_color: '#0b0d12',
          background_color: '#0b0d12',
          display: 'standalone',
          icons: [
            { src: 'icon3.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
          ],
        },
        workbox: {
          // Include the local ORT WebGPU runtime as well as the app shell so
          // reconstruction can run after a reload with no network connection.
          globPatterns: ['**/*.{js,mjs,css,html,svg,woff2,wasm,txt,json}'],
          maximumFileSizeToCacheInBytes: 32 * 1024 * 1024,
        },
      }),
    ],
    // cubing.js starts its scramble search in module workers.
    worker: { format: 'es' },
    // Keep the third-party scramble worker's shared dependencies out of the
    // browser entry chunk, which mounts React and requires document.
    build: {
      rolldownOptions: {
        input: [appPath('./index.html'), appPath('./cptimer.html')],
        output: {
          codeSplitting: {
            groups: [{ name: 'cubing', test: /[/\\]node_modules[/\\]cubing[/\\]/ }],
          },
        },
      },
    },
    server: { port: 5173, strictPort: true, allowedHosts: phoneUrl ? [phoneUrl.hostname] : [],proxy:visionProxy },
    preview: { allowedHosts: phoneUrl ? [phoneUrl.hostname] : [],proxy:visionProxy },
  };
});
