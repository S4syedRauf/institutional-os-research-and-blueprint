/**
 * Vite configuration
 * ------------------
 * - `@` is an alias for `/src` so imports stay short and stable:
 *     import { ParentCard } from '@/components/shared';
 * - `solarSubsetPlugin` keeps src/icons/solar/solar-subset.json in sync with
 *   the "solar:…" icon names used in the code (see scripts/build-solar-subset.mjs).
 * - Change `server.port` if 5173 is already used on your machine.
 * - `optimizeDeps.include` pre-bundles the heavy libraries up-front so the dev
 *   server never has to re-optimise (and reload) when a page first imports them.
 * - Parallel dev servers (e.g. several verification agents at once):
 *     VITE_CACHE_DIR=node_modules/.vite-5201 VITE_NO_SOLAR_SYNC=1 npx vite --port 5201 --strictPort
 *   gives each instance its own dependency cache and leaves the Solar subset
 *   sync to the main server only (prevents concurrent writes of the JSON).
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
// @ts-expect-error — plain ESM helper script without type declarations
import { solarSubsetPlugin } from './scripts/build-solar-subset.mjs';

export default defineConfig({
  plugins: [react(), ...(process.env.VITE_NO_SOLAR_SYNC ? [] : [solarSubsetPlugin()])],
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: { port: 5173, host: true, allowedHosts: true },
  optimizeDeps: {
    include: [
      'apexcharts',
      'react-apexcharts',
      '@mui/x-charts',
      '@mui/x-tree-view',
      '@mui/x-date-pickers',
      '@mui/x-date-pickers/AdapterDayjs',
      '@mui/lab',
      'dayjs',
      '@tanstack/react-table',
      'react-big-calendar',
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      '@dnd-kit/utilities',
      'formik',
      'yup',
      'jsvectormap',
      'simplebar-react',
    ],
  },
  build: {
    chunkSizeWarningLimit: 2500,
  },
});
