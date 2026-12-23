import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Solo estas dos variables llegan al navegador. NUNCA usar el prefijo
  // 'SUPABASE_' a secas: expondría SUPABASE_SECRET_KEY.
  envPrefix: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
  // 3000 es la URL a la que Supabase redirige por defecto al confirmar el correo.
  server: { port: 3000, strictPort: true },
})
