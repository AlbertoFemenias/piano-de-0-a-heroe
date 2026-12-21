import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base relativa: la misma compilación sirve en GitHub Pages, en un dominio propio o en una subcarpeta.
export default defineConfig({
  base: './',
  plugins: [preact()],
  define: { __VERSION__: JSON.stringify(process.env.npm_package_version || '2') },
  build: { target: 'es2021', assetsInlineLimit: 0, modulePreload: false }
});
