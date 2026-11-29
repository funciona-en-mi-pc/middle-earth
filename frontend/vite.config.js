import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/* =========================================================
   vite.config.js
   ---------------------------------------------------------
   EL PROXY (etapa 3)
   El frontend pide la API en /api/v1/... (ver services/http.js).
   En desarrollo (npm run dev), Vite reenvia esas peticiones al
   backend de Spring Boot en el puerto 8080. Para el navegador
   todo sale del mismo origen (localhost:5173), asi que no hace
   falta configurar CORS en el backend.

   En Docker hace lo mismo Nginx (ver nginx.conf).

   BACKEND_URL permite apuntar a otro backend sin tocar el
   archivo: BACKEND_URL=http://otra-maquina:8080 npm run dev
   ========================================================= */
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': process.env.BACKEND_URL ?? 'http://localhost:8080',
    },
  },
})
