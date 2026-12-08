import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * A API da Deezer NÃO envia cabeçalhos CORS (Access-Control-Allow-Origin),
 * por isso o browser bloqueia pedidos feitos diretamente de http://localhost:5173.
 *
 * Solução em desenvolvimento: o servidor do Vite funciona como proxy.
 *   Browser  →  http://localhost:5173/api/search?q=...
 *   Vite     →  https://api.deezer.com/search?q=...
 * O pedido passa a ser "same-origin" para o browser e o CORS deixa de ser problema.
 */
const deezerProxy = {
  '/api': {
    target: 'https://api.deezer.com',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: deezerProxy,
  },
  // O mesmo proxy em `npm run preview`, para testar o build de produção localmente.
  preview: {
    port: 4173,
    proxy: deezerProxy,
  },
});
