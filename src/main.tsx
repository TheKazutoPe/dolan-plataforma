import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { faltaConfiguracion } from './supabase'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-400.css'
import '@fontsource/barlow-semi-condensed/latin-500.css'
import '@fontsource/barlow-semi-condensed/latin-600.css'
import './estilos.css'

createRoot(document.getElementById('root')!).render(<StrictMode>
  {faltaConfiguracion
    ? <div className="centro tarjeta"><h2>Falta configurar la conexión</h2>
        <p>Agrega SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en las variables de entorno y vuelve a compilar.</p>
        <a href="?demo">Ver demostración con datos ficticios</a></div>
    : <App />}
</StrictMode>)
