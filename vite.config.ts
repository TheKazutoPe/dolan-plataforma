import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // Todo lo que entra aquí queda público. Si por error se configura la clave
  // secreta como publicable, se descarta en vez de publicarla.
  const env = loadEnv(mode, process.cwd(), ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'])
  if (!env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    console.warn('SUPABASE_PUBLISHABLE_KEY falta o no empieza con "sb_publishable_": se ignora.')
    process.env.SUPABASE_PUBLISHABLE_KEY = ''
  }
  return {
    plugins: [react()],
    // Solo estas dos variables llegan al navegador. NUNCA usar el prefijo
    // 'SUPABASE_' a secas: expondría SUPABASE_SECRET_KEY.
    envPrefix: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
    // 3000 es la URL a la que Supabase redirige por defecto al confirmar el correo.
    server: { port: 3000, strictPort: true },
  }
})
