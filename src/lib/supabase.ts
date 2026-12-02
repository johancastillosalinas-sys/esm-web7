import {createClient,type SupabaseClient} from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Cliente de Supabase. Es null si faltan las variables del archivo .env (el sistema sigue en modo demostración local). */
export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, {auth: {persistSession: true, autoRefreshToken: true}})
  : null

export const usaSupabase = supabase !== null
