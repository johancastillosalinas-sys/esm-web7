// Edge Function: "Aceptar y crear cuenta".
// Solo el administrador puede invocarla. Crea la cuenta de acceso (con service_role, que nunca llega al navegador),
// y luego registra perfil, matrícula y pagos en una sola transacción (función SQL accept_request).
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

    // 1) ¿Quién llama? Debe tener sesión y ser administrador.
    const caller = createClient(url, anon, {global: {headers: {Authorization: req.headers.get('Authorization') ?? ''}}})
    const {data: u} = await caller.auth.getUser()
    if (!u.user) return json({error: 'No autenticado'}, 401)
    const admin = createClient(url, service)
    const {data: prof} = await admin.from('profiles').select('role').eq('id', u.user.id).single()
    if (prof?.role !== 'admin') return json({error: 'Solo el administrador puede aceptar solicitudes'}, 403)

    // 2) Datos de la solicitud
    const {request_id, course_id, plan = 'Contado', discount = 0} = await req.json()
    const {data: r} = await admin.from('requests').select('*').eq('id', request_id).single()
    if (!r) return json({error: 'Solicitud no encontrada'}, 404)

    // 3) ¿El postulante ya tiene cuenta? Si no, se crea con contraseña temporal aleatoria.
    const {data: existing} = await admin.from('profiles').select('id, role, student_code').eq('email', String(r.email).toLowerCase()).maybeSingle()
    if (existing && existing.role !== 'alumno') return json({error: 'Ese correo pertenece a una cuenta que no es de alumno'}, 400)
    let studentId: string | null = existing?.id ?? null
    let code: string | null = existing?.student_code ?? null
    let tempPassword: string | null = null
    let createdAuthId: string | null = null
    if (!existing) {
      const {data: c} = await admin.rpc('next_student_code')
      code = c as string
      tempPassword = genPass()
      const {data: created, error: e2} = await admin.auth.admin.createUser({
        email: `${code}@alumnos.esm.invalid`, // el alumno inicia sesión con su código de alumno
        password: tempPassword,
        email_confirm: true,
        user_metadata: {name: r.name},
      })
      if (e2 || !created.user) return json({error: e2?.message ?? 'No se pudo crear la cuenta'}, 500)
      studentId = created.user.id
      createdAuthId = studentId
    }

    // 4) Perfil + matrícula + pagos en una transacción. Si falla, se deshace la cuenta creada.
    const {data, error: e3} = await admin.rpc('accept_request', {
      p_request: request_id, p_course: course_id, p_plan: plan, p_discount: discount,
      p_student: studentId, p_student_code: code, p_admin: u.user.id,
    })
    if (e3) {
      if (createdAuthId) await admin.auth.admin.deleteUser(createdAuthId)
      return json({error: e3.message}, 400)
    }
    return json({...data, temp_password: tempPassword, login: code, existing: !!existing})
  } catch (err) {
    return json({error: String(err)}, 500)
  }
})
