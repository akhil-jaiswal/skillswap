import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

declare const process: { env?: Record<string, string | undefined> } | undefined;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const dataMode = process?.env?.VITE_DATA_MODE ?? env.VITE_DATA_MODE;
  const basePath = process?.env?.VITE_BASE_PATH ?? env.VITE_BASE_PATH;
  const isStaticMode = dataMode === 'static' || mode === 'pages';

  return {
    base: basePath || (isStaticMode ? '/skillswap/' : '/'),
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:4000',
          changeOrigin: true
        }
      }
    }
  };
});
