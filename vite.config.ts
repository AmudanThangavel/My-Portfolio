import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base so the static bundle runs cleanly on both:
// - GitHub Pages project subpath (https://amudanthangavel.github.io/My-Portfolio/)
// - Custom domain root (https://amudan.in/)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
          'motion-vendor': ['framer-motion', 'gsap'],
        },
      },
    },
  },
});
