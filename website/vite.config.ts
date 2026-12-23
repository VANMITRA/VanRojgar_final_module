import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig,loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  /* website/.env holds DEMO_MODE without the VITE_ prefix, so it is read here and handed to
     the app as one literal. Nothing secret belongs in it: everything here reaches the bundle. */
  const env = loadEnv(mode, __dirname, '');
  return {
    define: {
      __DEMO_MODE__: JSON.stringify(env.DEMO_MODE === 'true'),
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
