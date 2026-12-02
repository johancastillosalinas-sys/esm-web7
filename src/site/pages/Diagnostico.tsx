import {useEffect,useState} from 'react'
import {usaSupabase} from '../../lib/supabase'
import {ajustesPublicos,periodosAbiertos,perfilActual} from '../../api/matricula'

interface Chequeo{ok:boolean;texto:string}

/** Página técnica (/diagnostico) para comprobar que el sitio está bien conectado a Supabase. */
export default function Diagnostico(){
  const [r,setR]=useState<Chequeo[]|null>(null)
  useEffect(()=>{
    let vivo=true
    const msg=(e:unknown)=>e instanceof Error?e.message:String(e)
    ;(async()=>{
      const out:Chequeo[]=[]
      out.push({ok:usaSupabase,texto:usaSupabase?'Variables del archivo .env detectadas.':'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env. Complétalas y reinicia con "npm run dev".'})
      if(usaSupabase){
        try{const a=await ajustesPublicos();out.push({ok:true,texto:`Conexión correcta con la base de datos. WhatsApp de Admisiones: ${a.whatsapp_admin} · ${a.cuentas.length} medios de pago.`})}
        catch(e){out.push({ok:false,texto:'No se pudo leer la configuración: '+msg(e)})}
        try{const p=await periodosAbiertos();out.push({ok:p.length>0,texto:`Períodos abiertos: ${p.map(x=>x.code).join(', ')||'ninguno'}.`})}
        catch(e){out.push({ok:false,texto:'No se pudieron leer los períodos: '+msg(e)})}
        try{const u=await perfilActual();out.push({ok:true,texto:u?`Sesión iniciada como ${u.email} (${u.role}).`:'Sin sesión iniciada (es lo normal en el sitio público).'})}
        catch(e){out.push({ok:false,texto:'No se pudo leer la sesión: '+msg(e)})}
      }
      if(vivo)setR(out)
    })()
    return()=>{vivo=false}
  },[])
  return <div className="mx-auto max-w-2xl px-6 py-16 font-sans">
    <h1 className="mb-2 text-3xl font-extrabold text-navy">Diagnóstico de conexión</h1>
    <p className="mb-8 text-sm">Comprueba que el sitio de ESM está conectado a Supabase.</p>
    {!r?<p>Comprobando…</p>:<ul className="space-y-3">{r.map((c,i)=><li key={i} className={`flex gap-3 rounded-xl border p-4 text-sm ${c.ok?'border-green-200 bg-green-50 text-green-800':'border-red-200 bg-red-50 text-red-700'}`}><b>{c.ok?'✔':'✖'}</b><span>{c.texto}</span></li>)}</ul>}
    <a href="/" className="mt-10 inline-block text-sm font-semibold text-brand">← Volver al inicio</a>
  </div>
}
