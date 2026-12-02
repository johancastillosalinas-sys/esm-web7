// Edge Function: genera una NUEVA contraseña temporal para un alumno (solo administrador).
// Útil si el alumno la olvidó o si el administrador necesita reenviar sus credenciales por WhatsApp.
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), {status, headers: {...cors, 'Content-Type': 'application/json'}})
const genPass = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  return [...crypto.getRandomValues(new Uint32Array(10))].map((x) => a[x % a.length]).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: cors})
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const caller = createClient(url, anon, {global: {headers: {Authorization: req.headers.get('Authorization') ?? ''}}})
    const {data: u} = await caller.auth.getUser()
    if (!u.user) return json({error: 'No autenticado'}, 401)
    const admin = createClient(url, service)
    const {data: me} = await admin.from('profiles').select('role').eq('id', u.user.id).single()
    if (me?.role !== 'admin') return json({error: 'Solo el administrador puede restablecer contraseñas'}, 403)

    const {student_id} = await req.json()
    const {data: p} = await admin.from('profiles').select('id, role, student_code, name, phone').eq('id', student_id).single()
    if (!p || p.role !== 'alumno') return json({error: 'Alumno no encontrado'}, 404)

    const tempPassword = genPass()
    const {error} = await admin.auth.admin.updateUserById(p.id, {password: tempPassword})
    if (error) return json({error: error.message}, 500)
    await admin.from('profiles').update({must_change: true}).eq('id', p.id)
    return json({temp_password: tempPassword, login: p.student_code, name: p.name, phone: p.phone})
  } catch (err) {
    return json({error: String(err)}, 500)
  }
})
