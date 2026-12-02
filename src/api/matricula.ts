// Acceso a datos de inscripción y matrícula en Supabase. Las pantallas llaman a estas funciones;
// ninguna pantalla toca la base de datos directamente.
import {supabase} from '../lib/supabase'
import type {Cuenta,EstadoMatricula,EstadoSolicitud,MedioArchivo,Rol} from '../types'

// ---------- Tipos de lo que devuelve la base de datos ----------
export interface AjustesPublicos{whatsapp_admin:string;plazo_dias:number;cuentas:Cuenta[]}
export interface PeriodoPublico{code:string;name:string;start_date:string|null}
export interface SeccionPublica{id:string;code:string;modalidad:string|null;horario:string|null;precio:number;cupos:number;libres:number}
export interface NuevaSolicitud{name:string;dni:string;email:string;phone:string;dob:string;address:string;source:string;disability:string;comments:string;program:string;period:string;plan:string;pay_medio:string;pay_op:string;pay_date:string;pay_amount:number;voucher_path:string}
export interface PagoReenviado{pay_medio:string;pay_op:string;pay_date:string;pay_amount:number;voucher_path:string}
export interface SolicitudPublica{code:string;status:EstadoSolicitud;program:string;period:string;pay_obs:string|null;has_voucher:boolean;enrollment:{code:string;status:EstadoMatricula}|null}
export interface RegistroDB{d:string;t:string}
export interface SolicitudDB{id:string;code:string;name:string;dni:string;email:string;phone:string;dob:string|null;address:string|null;source:string|null;disability:string|null;comments:string|null;program:string;period:string;plan:string|null;pay_medio:string|null;pay_op:string|null;pay_date:string|null;pay_amount:number|null;voucher_path:string|null;pay_obs:string|null;status:EstadoSolicitud;log:RegistroDB[];created_at:string}
export interface PerfilDB{id:string;name:string;email:string;role:Rol;dni:string|null;phone:string|null;student_code:string|null;must_change:boolean}
export interface ResultadoAceptar{enrollment_code:string;course_name:string;course_code:string;student_code:string|null;name:string;phone:string;temp_password:string|null;login:string|null;existing:boolean}
export interface ResultadoClave{temp_password:string;login:string|null;name:string;phone:string|null}

// ---------- Utilidades ----------
const db=()=>{if(!supabase)throw new Error('Supabase no está configurado: completa el archivo .env');return supabase}
interface Respuesta<T>{data:T|null;error:{message:string}|null}
function ok<T>(r:Respuesta<T>):T{if(r.error)throw new Error(r.error.message);return r.data as T}

// ---------- Público (sin iniciar sesión) ----------
export const ajustesPublicos=async()=>ok<AjustesPublicos>(await db().rpc('public_settings'))
export const periodosAbiertos=async()=>ok<PeriodoPublico[]>(await db().from('periods').select('code,name,start_date').eq('open',true).order('code'))
export const seccionesPara=async(program:string,period:string)=>ok<SeccionPublica[]>(await db().rpc('sections_for',{p_program:program,p_period:period}))

/** Sube el comprobante (data URL ya comprimido en el navegador) al almacenamiento privado y devuelve su ruta. */
export async function subirVoucher(dataUrl:string,kind:MedioArchivo,carpeta:string='requests'):Promise<string>{
  const blob=await (await fetch(dataUrl)).blob(),ext=kind==='pdf'?'pdf':'jpg'
  const path=`${carpeta}/${crypto.randomUUID()}.${ext}`
  const {error}=await db().storage.from('vouchers').upload(path,blob,{contentType:kind==='pdf'?'application/pdf':'image/jpeg',upsert:false})
  if(error)throw new Error(error.message)
  return path
}
export const crearSolicitud=async(p:NuevaSolicitud)=>ok<{code:string}>(await db().rpc('create_request',{p}))
export const consultarSolicitud=async(code:string,dni:string)=>ok<SolicitudPublica|null>(await db().rpc('lookup_request',{p_code:code,p_dni:dni}))
export const reenviarVoucher=async(code:string,dni:string,p:PagoReenviado)=>ok<boolean>(await db().rpc('resubmit_voucher',{p_code:code,p_dni:dni,p}))

// ---------- Administrador ----------
export const listarSolicitudes=async()=>ok<SolicitudDB[]>(await db().from('requests').select('*').order('created_at',{ascending:false}))
export async function urlVoucher(path:string):Promise<string>{
  const {data,error}=await db().storage.from('vouchers').createSignedUrl(path,3600)
  if(error||!data)throw new Error(error?.message??'No se pudo abrir el comprobante')
  return data.signedUrl
}
/** Cambia el estado de una solicitud y deja constancia en su historial (observar, rechazar, en evaluación). */
export async function eventoSolicitud(id:string,status:EstadoSolicitud|null,obs:string|null,nota:string):Promise<void>{
  ok(await db().rpc('request_event',{p_id:id,p_status:status,p_obs:obs,p_note:nota}))
}
async function invocar<T>(nombre:string,body:object):Promise<T>{
  const r=await db().functions.invoke(nombre,{body})
  if(r.error){
    let msg=r.error.message
    try{const j=await (r.error as unknown as {context:Response}).context.json();if(j?.error)msg=j.error}catch{/* sin detalle */}
    throw new Error(msg)
  }
  return r.data as T
}
/** "Aceptar y crear cuenta": crea la cuenta del alumno, la matrícula, los pagos y lo inscribe en su sección. */
export const aceptarSolicitud=(a:{request_id:string;course_id:string;plan:string;discount:number})=>invocar<ResultadoAceptar>('aceptar-solicitud',a)
export const restablecerClave=(student_id:string)=>invocar<ResultadoClave>('restablecer-clave',{student_id})
export const validarPago=async(id:string)=>{ok(await db().rpc('validate_payment',{p_payment:id}))}
export const rechazarPago=async(id:string,motivo:string)=>{ok(await db().rpc('reject_payment',{p_payment:id,p_reason:motivo}))}

// ---------- Sesión ----------
/** Los alumnos entran con su código (2026-0001); el resto, con su correo. */
export const correoDeLogin=(identificador:string):string=>{const v=identificador.trim();return v.includes('@')?v.toLowerCase():`${v}@alumnos.esm.invalid`}
export async function iniciarSesion(identificador:string,clave:string):Promise<PerfilDB>{
  const {error}=await db().auth.signInWithPassword({email:correoDeLogin(identificador),password:clave})
  if(error)throw new Error('El usuario o la contraseña son incorrectos.')
  const p=await perfilActual()
  if(!p)throw new Error('Tu cuenta no tiene perfil. Contacta a la administración.')
  return p
}
export const cerrarSesion=async()=>{await db().auth.signOut()}
export async function perfilActual():Promise<PerfilDB|null>{
  const {data}=await db().auth.getUser()
  if(!data.user)return null
  return ok<PerfilDB|null>(await db().from('profiles').select('*').eq('id',data.user.id).maybeSingle())
}
export async function cambiarClave(nueva:string):Promise<void>{
  const {error}=await db().auth.updateUser({password:nueva})
  if(error)throw new Error(error.message)
  ok(await db().rpc('mark_password_changed'))
}
