import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Una pagina HTML vera per stanza: il testo resta leggibile senza 3D (SEO, accessibilità).
export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        esterno: resolve(__dirname, 'index.html'),
        reception: resolve(__dirname, 'reception/index.html'),
        tecnologia: resolve(__dirname, 'tecnologia/index.html'),
        soluzioni: resolve(__dirname, 'soluzioni/index.html'),
        partner: resolve(__dirname, 'partner/index.html'),
        casi: resolve(__dirname, 'casi/index.html'),
      },
    },
  },
});
