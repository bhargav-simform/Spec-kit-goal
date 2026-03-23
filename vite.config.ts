import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@workflow': resolve(__dirname, 'src/workflow'),
      '@components': resolve(__dirname, 'src/components'),
      '@canvas': resolve(__dirname, 'src/canvas'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          xstate: ['xstate', '@xstate/react'],
          antd: ['antd', '@ant-design/cssinjs'],
        },
      },
    },
  },
});
