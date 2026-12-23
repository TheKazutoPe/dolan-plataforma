import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demo } from './demo'

/** Con ?demo en la dirección se usan datos ficticios en memoria, sin tocar Supabase. */
export const esDemo = new URLSearchParams(location.search).has('demo')

// Ambos valores son públicos por diseño: los datos se protegen con las políticas RLS.
// Las variables de entorno permiten apuntar a otro proyecto. Aquí nunca va una clave sb_secret_.
const url = import.meta.env.SUPABASE_URL || 'https://woszclcwkifgbcslceou.supabase.co'
const clave = import.meta.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_eHU-L4XzzgqRQ1C18DZfHw_7rtKMmgB'

export const supabase: SupabaseClient = esDemo ? demo as unknown as SupabaseClient : createClient(url, clave)
