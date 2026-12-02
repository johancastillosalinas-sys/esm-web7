import {useState} from 'react'
import {ShieldCheck,Check} from 'lucide-react'
import {useLms} from '../store/LmsContext'
import {B,IN} from '../components/ui'
export default function CambiarClave(){const {me,up,logout}=useLms();const [a,setA]=useState('');const [b,setB]=useState('');const [err,setErr]=useState('')
const R=[['Al menos 8 caracteres',a.length>=8],['Una letra mayúscula',/[A-Z]/.test(a)],['Un número',/\d/.test(a)]],score=R.filter(r=>r[1]).length
const go=e=>{e.preventDefault();if(a.length<8)return setErr('La contraseña debe tener al menos 8 caracteres.');if(a!==b)return setErr('Las contraseñas no coinciden.')
up(d=>{const u=d.users.find(x=>x.id===me.id);u.pass=a;u.mustChange=false;d.enrollments.filter(x=>x.userId===u.id).forEach(x=>{x.cred=null})})}
return <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-6 font-lms"><form onSubmit={go} className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white p-10 shadow-[0_20px_60px_-30px_rgba(18,35,90,.35)]">
<div className="mb-6 flex items-center gap-3"><img src="/logo-esm.png" alt="" className="h-10 w-10 object-contain"/><b className="text-xs leading-tight text-navy">Aula Virtual<br/><span className="text-brand">ESM</span></b></div>
<span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-brand"><ShieldCheck size={24}/></span><h1 className="text-2xl font-extrabold text-navy">Crea tu contraseña</h1><p className="mb-6 mt-1 text-sm">Por seguridad, reemplaza la contraseña temporal antes de continuar.</p>
<label className="mb-2 block text-sm font-semibold text-navy">Nueva contraseña</label><input required type="password" autoComplete="new-password" className={IN+' mb-3'} value={a} onChange={e=>{setA(e.target.value);setErr('')}}/>
<div className="mb-4 flex gap-1.5">{[0,1,2].map(i=><span key={i} className={`h-1.5 flex-1 rounded-full ${i<score?(score===3?'bg-green-500':score===2?'bg-amber-400':'bg-red-400'):'bg-slate-200'}`}/>)}</div>
<ul className="mb-5 space-y-1 text-xs">{R.map(([t,ok])=><li key={t} className={`flex items-center gap-2 ${ok?'text-green-600':'text-slate-400'}`}><Check size={13}/>{t}</li>)}</ul>
<label className="mb-2 block text-sm font-semibold text-navy">Confirmar contraseña</label><input required type="password" autoComplete="new-password" className={IN} value={b} onChange={e=>{setB(e.target.value);setErr('')}}/>
{err&&<p className="mt-3 text-sm font-semibold text-red-500">{err}</p>}<button className={B+' mt-6 w-full justify-center !py-3.5'}>Guardar y continuar</button><button type="button" onClick={logout} className="mt-4 block w-full text-center text-xs text-slate-400 hover:text-navy">Cerrar sesión</button></form></div>}
