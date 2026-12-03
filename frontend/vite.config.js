import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  root: '.',
  publicDir: 'public',
  // sockjs-client (used for the live-proctoring WebSocket) references Node's
  // `global` object and `process.env.NODE_ENV`, neither of which Vite polyfills
  // by default (unlike Webpack/CRA). Without these, the whole app crashes at
  // import time with "Uncaught ReferenceError: global is not defined" (or,
  // next, "process is not defined") — a blank white page, since
  // main.jsx -> App.jsx -> AuthContext.jsx -> wsClient.js -> sockjs-client
  // all get evaluated before React ever renders anything.
  define: {
    global: 'globalThis',
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
  },
  server: {
    port: 3000,
    open: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
  },
});
