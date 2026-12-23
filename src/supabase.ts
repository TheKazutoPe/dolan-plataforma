import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demo } from './demo'

/** Con ?demo en la dirección se usan datos ficticios en memoria, sin tocar Supabase. */
export const esDemo = new URLSearchParams(location.search).has('demo')

export const supabase: SupabaseClient = esDemo
  ? demo as unknown as SupabaseClient
  : createClient(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_PUBLISHABLE_KEY)
