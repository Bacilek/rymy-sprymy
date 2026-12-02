import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the app from /rymy-sprymy/
export default defineConfig({
  base: '/rymy-sprymy/',
  plugins: [react()],
});
