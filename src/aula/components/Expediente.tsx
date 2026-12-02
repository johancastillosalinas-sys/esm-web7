import {useState} from 'react'
import {CheckCircle2,AlertTriangle} from 'lucide-react'
import {Modal,St,IN,B,B2,Empty} from './ui'
import {useLms} from '../store/LmsContext'
import {libres,matricular,matricularConPago,observarPago,evaluarPago,sugerirSeccion,log} from '../lib/matricula'
import {fmt} from '../lib/lms'
import type {Solicitud} from '../../types'
const S=(n?:number|string)=>'S/ '+Number(n||0).toLocaleString('es-PE')
const MOT=['Monto no coincide','N° de operación inválido o duplicado','Voucher ilegible','Cuenta de destino incorrecta','Otro']
const Row=({a,b}:{a:string;b?:string})=><div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm"><span className="text-slate-500">{a}</span><b className="text-right text-slate-800">{b||'—'}</b></div>
const Chk=({ok,t}:{ok:boolean;t:string})=><li className={`flex items-start gap-2 ${ok?'text-green-700':'text-amber-600'}`}>{ok?<CheckCircle2 size={16} className="mt-0.5 shrink-0"/>:<AlertTriangle size={16} className="mt-0.5 shrink-0"/>}<span>{t}</span></li>
export default function Expediente({r,onClose,onCred}:{r:Solicitud;onClose:()=>void;onCred:(reqId:string)=>void}){const {db,up,me}=useLms()
const e=db.enrollments.find(x=>x.reqId===r.id),secs=db.courses.filter(c=>c.name===r.program&&c.period===r.period),pg=r.pago
const [id,setId]=useState(sugerirSeccion(db,r)?.id||'');const [plan,setPlan]=useState(r.plan||'Contado');const [dc,setDc]=useState('0');const [mot,setMot]=useState(MOT[0]);const [adv,setAdv]=useState(false)
const c=secs.find(x=>x.id===id),ev=evaluarPago(db,r,c,plan,dc),cupo=!!c&&libres(db,c)>0
const aceptar=()=>{if(!c||!cupo)return
if(!ev.ok&&!confirm('La verificación automática encontró diferencias con el comprobante. ¿Aceptar de todos modos?'))return
up(d=>{const rr=d.requests.find(x=>x.id===r.id),cc=d.courses.find(x=>x.id===c.id);if(rr&&cc)matricularConPago(d,rr,cc,plan,dc,me.name)});onClose();onCred(r.id)}
const generar=()=>{if(!c||!cupo)return;up(d=>{const rr=d.requests.find(x=>x.id===r.id),cc=d.courses.find(x=>x.id===c.id);if(rr&&cc)matricular(d,rr,cc,plan,dc)});onClose()}
const rechazar=()=>{if(!confirm('¿Rechazar esta solicitud?'))return;up(d=>{const x=d.requests.find(y=>y.id===r.id);if(x){x.status='Rechazada';log(x,'Solicitud rechazada por '+me.name)}});onClose()}
const Vw=()=>pg?.img?(pg.kind==='pdf'?<iframe title="comprobante" src={pg.img} className="h-80 w-full rounded border"/>:<img src={pg.img} alt="Comprobante" className="max-h-80 w-full rounded border object-contain"/>):<Empty>Sin comprobante adjunto.</Empty>
const Seccion=()=>!secs.length?<Empty>No hay secciones para este programa y período. Créala en “Períodos y secciones”.</Empty>:<div className="grid grid-cols-1 gap-3"><div><label className="mb-1 block text-xs font-semibold text-navy">Sección</label><select className={IN} value={id} onChange={ev2=>setId(ev2.target.value)}>{secs.map(s=><option key={s.id} value={s.id}>{s.code} · cupos libres: {libres(db,s)}</option>)}</select></div>
{c&&!cupo&&<p className="text-xs font-semibold text-red-500">Esta sección no tiene cupos libres.</p>}
<button type="button" onClick={()=>setAdv(!adv)} className="text-left text-xs font-bold text-brand">{adv?'Ocultar opciones avanzadas':'Opciones avanzadas (plan de pago y beca)'}</button>
{adv&&<div className="grid grid-cols-3 gap-3"><div className="col-span-2"><label className="mb-1 block text-xs font-semibold text-navy">Plan de pago</label><select className={IN} value={plan} onChange={ev2=>setPlan(ev2.target.value)}>{['Contado','2 cuotas','3 cuotas'].map(x=><option key={x}>{x}</option>)}</select></div><div><label className="mb-1 block text-xs font-semibold text-navy">Desc. %</label><input type="number" min="0" max="100" className={IN} value={dc} onChange={ev2=>setDc(ev2.target.value)}/></div></div>}</div>
return <Modal wide title={`Solicitud ${r.code} · ${r.name}`} onClose={onClose}><div className="grid gap-8 lg:grid-cols-2">
<div><h4 className="mb-2 font-bold text-navy">Datos del postulante</h4><Row a="Documento" b={r.dni}/><Row a="Correo" b={r.email}/><Row a="Celular" b={r.phone}/><Row a="Nacimiento" b={r.dob}/><Row a="Dirección" b={r.address}/><Row a="Programa" b={r.program}/><Row a="Período" b={r.period}/><Row a="Plan elegido" b={r.plan}/><Row a="Nos conoció por" b={r.source}/><Row a="Discapacidad" b={r.disability}/><Row a="Comentarios" b={r.comments}/>
<h4 className="mb-2 mt-6 font-bold text-navy">Historial</h4><ul className="space-y-1 text-xs">{(r.log||[]).slice().reverse().map((l,i)=><li key={i}><b>{fmt(l.d)}</b> · {l.t}</li>)}</ul></div>
<div className="space-y-5"><h4 className="font-bold text-navy">Pago y matrícula</h4>
{e?<div className="rounded-xl bg-green-50 p-5 text-sm text-green-800"><b>Matrícula {e.code}</b> <St s={e.status}/>{e.cred&&<button onClick={()=>onCred(r.id)} className={B+' mt-4'}>Enviar credenciales</button>}</div>:pg?<>
<Vw/><div className="text-sm"><Row a="Medio" b={pg.medio}/><Row a="N° de operación" b={pg.op}/><Row a="Fecha de pago" b={pg.paidDate}/><Row a="Monto pagado" b={S(pg.paidAmount)}/>{pg.obs&&<p className="mt-2 text-xs font-semibold text-red-500">Observado: {pg.obs}</p>}</div>
<div className="rounded-xl border border-slate-200 p-4"><b className="mb-3 block text-sm text-navy">Verificación automática</b><ul className="space-y-2 text-sm"><Chk ok={ev.monto} t={ev.monto?`El monto pagado (${S(pg.paidAmount)}) coincide con el primer pago`:`Monto pagado ${S(pg.paidAmount)} ≠ primer pago esperado ${S(ev.primero)}`}/><Chk ok={ev.op} t={ev.op?`N° de operación ${pg.op} no está repetido`:`N° de operación ${pg.op} ya fue usado en otro pago`}/><Chk ok={ev.fecha} t={ev.fecha?'La fecha de pago es válida':'La fecha de pago no es válida'}/></ul></div>
<Seccion/>
<div className="rounded-xl bg-sky-50 p-4 text-xs leading-5"><b className="text-navy">Al aceptar se creará automáticamente:</b><br/>• Código de alumno y contraseña temporal<br/>• Matrícula en {c?c.name+' ('+c.code+')':'la sección elegida'} · {plan} · Total {S(ev.total)}<br/>• El curso ya visible en su aula virtual</div>
<button disabled={!c||!cupo} onClick={aceptar} className={B+' w-full justify-center !py-3.5 text-base disabled:opacity-40'}>Aceptar y crear cuenta</button>
<div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"><select className={IN+' !w-auto'} value={mot} onChange={ev2=>setMot(ev2.target.value)}>{MOT.map(m=><option key={m}>{m}</option>)}</select><button className={B2} onClick={()=>{up(d=>observarPago(d,r.id,mot,me.name));onClose()}}>Observar comprobante</button><button className={B2} onClick={rechazar}>Rechazar solicitud</button></div></>
:<><Empty>El postulante no adjuntó comprobante. Puedes generar una orden de pago.</Empty><Seccion/><div className="flex gap-3"><button disabled={!c||!cupo} onClick={generar} className={B+' disabled:opacity-40'}>Generar orden de pago</button><button className={B2} onClick={rechazar}>Rechazar solicitud</button></div></>}</div></div></Modal>}
