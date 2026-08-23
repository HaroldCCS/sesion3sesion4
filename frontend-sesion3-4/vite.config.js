import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // IMPORTANTE: NO se usa proxy a proposito.
    // Un proxy de Vite haria que el navegador viera un unico origen y CORS
    // dejaria de ser necesario, ocultando justamente lo que esta guia pide
    // demostrar. El frontend llama directamente a http://localhost:3000.
    strictPort: true
  }
});
