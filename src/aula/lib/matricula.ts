// Reglas de negocio de admisión, órdenes de pago, validación y activación de cuentas (independientes de la interfaz).
import {uid,iso} from '../store/db'
import type {Credencial,Curso,DatosSolicitud,DatosVoucher,DB,EstadoMatricula,EstadoPago,EstadoSolicitud,Matricula,Pago,PagoSolicitud,Registro,Solicitud,Usuario} from '../../types'
const now=()=>iso(0,new Date().getHours(),new Date().getMinutes())
const today=()=>iso(0).slice(0,10)
export const log=(o:{log?:Registro[]},t:string):void=>{o.log=[...(o.log||[]),{d:now(),t}]}
export const ST_SOL:EstadoSolicitud[]=['Nueva','En evaluación','Admitida','Rechazada']
export const ST_PAGO:EstadoPago[]=['Emitida','Voucher recibido','Validada','Rechazada','Vencida']
const ACT:EstadoMatricula[]=['Matriculado','Pendiente de pago','Pago en validación']
export const plazo=(d:DB):number=>d.settings?.plazoDias||5
export const libres=(db:DB,c:Curso):number=>(c.cupos??30)-db.enrollments.filter(e=>e.courseId===c.id&&ACT.includes(e.status)).length
export const who=(db:DB,e:Matricula)=>{const r=db.requests.find(x=>x.id===e.reqId),u=db.users.find(x=>x.id===e.userId);return {name:r?.name||u?.name||'—',dni:r?.dni||u?.dni||'—',email:r?.email||u?.email||'',phone:r?.phone||''}}
export const first=(db:DB,e:Matricula):Pago|undefined=>db.payments.find(p=>p.enrId===e.id)
export const genPass=():string=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';return [...crypto.getRandomValues(new Uint32Array(10))].map(x=>a[x%a.length]).join('')}
export function newRequest(d:DB,f:DatosSolicitud):Solicitud{const r:Solicitud={id:uid(),code:'SOL-'+String(d.requests.length+1).padStart(4,'0'),...f,status:'Nueva',date:now(),log:[]};log(r,'Solicitud registrada');d.requests.push(r);return r}
export function matricular(d:DB,r:Solicitud,c:Curso,plan:string,disc:number|string):Matricula{const total=Math.round((c.precio||0)*(1-(+disc||0)/100)),n=plan==='Contado'?1:parseInt(plan)
const e:Matricula={id:uid(),code:`MAT-${new Date().getFullYear()}-${String(d.enrollments.length+1).padStart(4,'0')}`,reqId:r.id,userId:null,courseId:c.id,plan,disc:+disc||0,total,status:'Pendiente de pago',date:now(),log:[]}
log(e,'Matrícula generada: cupo reservado');d.enrollments.push(e)
for(let i=0;i<n;i++){const p:Pago={id:uid(),enrId:e.id,code:`OP-${new Date().getFullYear()}-${String(d.payments.length+1).padStart(4,'0')}`,concept:n===1?'Pago único':`Cuota ${i+1}`,amount:i===n-1?total-Math.round(total/n)*(n-1):Math.round(total/n),vence:iso(plazo(d)+i*30).slice(0,10),status:'Emitida',log:[]};log(p,'Orden de pago emitida');d.payments.push(p)}
log(r,'Orden de pago emitida: '+e.code);return e}
function activate(d:DB,e:Matricula):void{const r=d.requests.find(x=>x.id===e.reqId);if(!r)return
let u:Usuario|undefined=d.users.find(x=>x.email.toLowerCase()===r.email.toLowerCase())
if(u)e.cred={existing:true}
else{const code=`${new Date().getFullYear()}-${String(d.users.filter(x=>x.studentCode).length+1).padStart(4,'0')}`;u={id:uid(),name:r.name,email:r.email,studentCode:code,pass:genPass(),mustChange:true,dni:r.dni,role:'alumno'};d.users.push(u);e.cred={code,email:r.email,pass:u.pass}}
e.userId=u.id;const c=d.courses.find(x=>x.id===e.courseId);if(c&&!c.students.includes(u.id))c.students.push(u.id);log(e,'Pago validado: cuenta creada y matrícula activa en el aula virtual')}
export function recompute(d:DB,e:Matricula):void{if((['Retirado','Reserva','Vencida'] as EstadoMatricula[]).includes(e.status))return
const ps=d.payments.filter(p=>p.enrId===e.id),v=ps.some(p=>p.status==='Validada'),w=ps.some(p=>p.status==='Voucher recibido')
e.status=v?'Matriculado':w?'Pago en validación':'Pendiente de pago';if(v&&!e.userId)activate(d,e)}
const get=(d:DB,id:string):[Pago,Matricula]=>{const p=d.payments.find(x=>x.id===id)!;return [p,d.enrollments.find(x=>x.id===p.enrId)!]}
export function attachVoucher(d:DB,id:string,v:DatosVoucher,by='Postulante'):void{const [p,e]=get(d,id);Object.assign(p,{...v,reason:'',status:'Voucher recibido'});log(p,'Voucher registrado por '+by);log(e,p.concept+': voucher recibido');recompute(d,e)}
export function validar(d:DB,id:string,by:string):void{const [p,e]=get(d,id);Object.assign(p,{status:'Validada',validatedBy:by,validatedAt:now()});log(p,'Validado por '+by);recompute(d,e)}
export function rechazar(d:DB,id:string,reason:string,by:string):void{const [p,e]=get(d,id);Object.assign(p,{status:'Rechazada',reason});log(p,`Rechazado por ${by}: ${reason}`);recompute(d,e)}
export function reactivar(d:DB,id:string):void{const [p,e]=get(d,id);p.status='Emitida';p.vence=iso(plazo(d)).slice(0,10);e.status='Pendiente de pago';log(p,'Orden reactivada');log(e,'Matrícula reactivada')}
export const vencida=(p:Pago,e:Matricula):boolean=>!e.userId&&(['Emitida','Rechazada'] as EstadoPago[]).includes(p.status)&&p.vence<today()
export const hasExpired=(db:DB):boolean=>db.enrollments.some(e=>{const p=e.status==='Pendiente de pago'?first(db,e):undefined;return !!p&&vencida(p,e)})
export function expire(d:DB):void{d.enrollments.forEach(e=>{const p=e.status==='Pendiente de pago'?first(d,e):undefined;if(p&&vencida(p,e)){p.status='Vencida';e.status='Vencida';log(p,'Orden vencida');log(e,'Matrícula vencida por falta de pago: cupo liberado')}})}
export function matricularConPago(d:DB,r:Solicitud,c:Curso,plan:string,disc:number|string,by:string):Matricula{const e=matricular(d,r,c,plan,disc);const p=first(d,e)!,g=r.pago as PagoSolicitud
attachVoucher(d,p.id,{medio:g.medio,op:g.op,paidDate:g.paidDate,paidAmount:g.paidAmount,img:g.img,imgName:g.imgName,kind:g.kind},'Postulante');validar(d,p.id,by)
r.status='Admitida';log(r,`Pago validado y matrícula ${e.code} generada por ${by}`);return e}
export function observarPago(d:DB,id:string,reason:string,by:string):void{const r=d.requests.find(x=>x.id===id)!;r.pago={...(r.pago as PagoSolicitud),obs:reason};r.status='En evaluación';log(r,`Comprobante observado por ${by}: ${reason}`)}
export function reenviarPago(d:DB,id:string,v:DatosVoucher):void{const r=d.requests.find(x=>x.id===id)!;r.pago={...(r.pago as PagoSolicitud),...v,obs:''};r.status='En evaluación';log(r,'Nuevo comprobante enviado por el postulante')}

// ---------- Automatización del flujo "revisar y aceptar" ----------
/** Sección sugerida para una solicitud: misma carrera y período, priorizando la que tenga cupos libres. */
export const sugerirSeccion=(db:DB,r:Solicitud):Curso|undefined=>{const m=db.courses.filter(c=>c.name===r.program&&c.period===r.period);return m.find(c=>libres(db,c)>0)||m[0]}
export interface Evaluacion{total:number;primero:number;monto:boolean;op:boolean;fecha:boolean;ok:boolean}
/** Verificación automática del comprobante: monto vs primer pago, N° de operación no repetido y fecha válida. */
export function evaluarPago(db:DB,r:Solicitud,c:Curso|undefined,plan:string,disc:number|string):Evaluacion{const pg=r.pago
const total=Math.round((c?.precio||0)*(1-(+disc||0)/100)),n=plan==='Contado'?1:parseInt(plan),primero=Math.round(total/n)
if(!pg)return {total,primero,monto:false,op:false,fecha:false,ok:false}
const monto=!!c&&+pg.paidAmount===primero
const op=!(db.payments.some(x=>!!x.op&&x.op===pg.op&&x.status!=='Rechazada')||db.requests.some(x=>x.id!==r.id&&x.pago?.op===pg.op&&x.status!=='Rechazada'))
const fecha=!!pg.paidDate&&pg.paidDate<=today()
return {total,primero,monto,op,fecha,ok:!!c&&monto&&op&&fecha}}
/** Solicitudes por atender + vouchers por revisar (para los avisos del administrador). */
export const pendientes=(db:DB):number=>db.requests.filter(r=>(r.status==='Nueva'||r.status==='En evaluación')&&!db.enrollments.some(e=>e.reqId===r.id)).length+db.payments.filter(p=>p.status==='Voucher recibido').length
/** Enlace de WhatsApp con el mensaje listo para enviar. Un celular de 9 dígitos se asume de Perú (+51). */
export const whatsappLink=(phone:string,text:string):string=>{const d=(phone||'').replace(/\D/g,''),n=d.length===9?'51'+d:d;return `https://wa.me/${n}?text=${encodeURIComponent(text)}`}
export function mensajeBienvenida(a:{nombre:string;curso:string;url:string;cred?:Credencial|null}):string{const c=a.cred
if(c?.pass)return `Hola ${a.nombre}, ¡bienvenido(a) a la Escuela Superior de Microfinanzas! 🎓\n\nTu matrícula en *${a.curso}* fue confirmada y tu acceso al Aula Virtual ya está creado.\n\n👤 Usuario (código de alumno): ${c.code}\n🔑 Contraseña temporal: ${c.pass}\n🌐 Ingresa aquí: ${a.url}\n\nAl ingresar por primera vez, el sistema te pedirá crear tu propia contraseña. Por seguridad, no compartas estos datos.`
return `Hola ${a.nombre}, ¡tu matrícula en *${a.curso}* fue confirmada! 🎓\n\nYa tienes el curso disponible en tu Aula Virtual con tu cuenta actual: ${a.url}`}

/** Número de WhatsApp de Admisiones que recibe el aviso de cada nueva inscripción (editable en Matrícula → Configuración). */
export const WHATSAPP_ADMIN='903087821'
export function mensajeNuevaInscripcion(r:Solicitud,url:string):string{const g=r.pago
return `🔔 *Nueva inscripción en ESM*\n\nCódigo: ${r.code}\nPostulante: ${r.name}\nCelular: ${r.phone}\nPrograma: ${r.program} (período ${r.period})\nPlan de pago: ${r.plan||'—'}\n`+(g?`Pago: S/ ${g.paidAmount} · ${g.medio} · Op. ${g.op}\n`:'Sin comprobante adjunto\n')+`\nRevisa y acepta la solicitud en el aula virtual (Matrícula → Solicitudes):\n${url}`}
