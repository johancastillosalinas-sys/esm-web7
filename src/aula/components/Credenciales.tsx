import {useState} from 'react'
import {MessageCircle,Copy,Printer,CheckCircle2} from 'lucide-react'
import {useLms} from '../store/LmsContext'
import {Modal,B,B2} from './ui'
import {who,whatsappLink,mensajeBienvenida} from '../lib/matricula'
import type {Matricula} from '../../types'
export default function Credenciales({e,onClose}:{e:Matricula;onClose:()=>void}){const {db}=useLms();const [ok,setOk]=useState(false)
const w=who(db,e),c=e.cred,curso=db.courses.find(x=>x.id===e.courseId),url=location.origin+'/aula'
const msg=mensajeBienvenida({nombre:w.name.split(' ')[0],curso:curso?.name||'tu programa',url,cred:c})
const copy=()=>{navigator.clipboard?.writeText(msg).then(()=>{setOk(true);setTimeout(()=>setOk(false),2000)})}
return <Modal title="Cuenta creada y matrícula confirmada" onClose={onClose}>
<div className="mb-5 flex items-center gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-800"><CheckCircle2 size={20} className="shrink-0"/><span><b>{w.name}</b> ya está matriculado(a) en <b>{curso?.name}</b>. Su curso ya aparece en su aula virtual.</span></div>
{c?.pass?<div className="print-area mb-5 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800"><b className="block text-center text-navy">ESCUELA SUPERIOR DE MICROFINANZAS</b><p className="mb-4 mt-1 text-center font-bold">Credenciales del Aula Virtual</p>
<p>Alumno: <b>{w.name}</b></p><p>Matrícula: <b>{e.code}</b></p><p className="mt-3">Código de alumno (usuario): <b className="text-lg">{c.code}</b></p><p>Contraseña temporal: <b className="font-mono text-lg">{c.pass}</b></p><p className="mt-3">Dirección: <b>{url}</b></p><p className="mt-3 text-xs">Por seguridad, el sistema pedirá cambiar esta contraseña en el primer ingreso.</p></div>
:<p className="mb-5 text-sm">{c?.existing?'El alumno ya contaba con una cuenta; se agregó el curso a su aula.':'Las credenciales ya no están disponibles porque el alumno cambió su contraseña.'}</p>}
<div className="rounded-xl bg-sky-50 p-4 text-xs"><b className="text-navy">Mensaje para el alumno{w.phone?` (${w.phone})`:''}</b><p className="mt-2 whitespace-pre-line leading-5">{msg}</p></div>
<div className="mt-5 flex flex-wrap gap-3"><a href={whatsappLink(w.phone,msg)} target="_blank" rel="noreferrer" className={B+' !bg-green-600 hover:!bg-green-700'}><MessageCircle size={16}/>Enviar por WhatsApp</a><button onClick={copy} className={B2}><Copy size={16}/>{ok?'¡Copiado!':'Copiar mensaje'}</button>{c?.pass&&<button onClick={()=>window.print()} className={B2}><Printer size={16}/>Imprimir</button>}</div>
{!w.phone&&<p className="mt-3 text-xs text-amber-600">Este alumno no tiene celular registrado: WhatsApp te dejará elegir el contacto.</p>}</Modal>}
