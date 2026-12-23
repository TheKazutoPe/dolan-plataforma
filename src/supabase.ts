import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demo } from './demo'

/** Con ?demo en la dirección se usan datos ficticios en memoria, sin tocar Supabase. */
export const esDemo = new URLSearchParams(location.search).has('demo')

const url = import.meta.env.SUPABASE_URL, clave = import.meta.env.SUPABASE_PUBLISHABLE_KEY
/** La compilación se hizo sin las variables de entorno. */
export const faltaConfiguracion = !esDemo && !(url && clave)

export const supabase: SupabaseClient = esDemo || faltaConfiguracion
  ? demo as unknown as SupabaseClient
  : createClient(url, clave)
