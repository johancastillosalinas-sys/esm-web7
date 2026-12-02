import {Link,useParams,Navigate} from 'react-router-dom'
import {ChevronRight,Mail,Users,FileCheck2,Clock,Monitor,CalendarDays} from 'lucide-react'
import {useLms} from '../store/LmsContext'
import {pct,initials} from '../lib/lms'
import {Box,Ring} from '../components/ui'
import Contenido from '../course/Contenido'
import {CalTab,Anuncios,Debates,Libro,Logros,Participantes} from '../course/Tabs'
export default function Course(){const {id,tab='contenido'}=useParams();const {db,me,mine}=useLms();const c=mine.find(x=>x.id===id)
if(!c)return <Navigate to="/aula/cursos" replace/>
const alu=me.role==='alumno',tabs=[['contenido','Contenido'],['calendario','Calendario'],['anuncios','Anuncios'],['debates','Foro'],['calificaciones','Calificaciones'],...(alu?[['logros','Logros']]:[]),['participantes','Participantes']]
const V={contenido:Contenido,calendario:CalTab,anuncios:Anuncios,debates:Debates,calificaciones:Libro,logros:Logros,participantes:Participantes}[tab]||Contenido
const t=db.users.find(u=>u.id===c.teacherId),L=k=>`/aula/cursos/${c.id}/${k}`
return <div className="space-y-6 p-8">
<nav className="flex items-center gap-2 text-xs"><Link to="/aula/cursos" className="font-semibold text-brand">Mis cursos</Link><ChevronRight size={12}/><span className="truncate">{c.name}</span></nav>
<div className="relative overflow-hidden rounded-3xl p-8 text-white md:p-10" style={{background:`radial-gradient(circle at 85% 15%,rgba(255,255,255,.2),transparent 45%),linear-gradient(120deg,${c.color},#12235a 80%)`}}>
<div className="relative flex flex-wrap items-center justify-between gap-6"><div className="min-w-0"><div className="mb-3 flex flex-wrap gap-2 text-[11px] font-bold"><span className="rounded-full bg-white/20 px-3 py-1">{c.code}</span><span className="rounded-full bg-emerald-400/90 px-3 py-1 text-emerald-950">Activo</span></div><h1 className="text-3xl font-extrabold uppercase leading-tight md:text-4xl">{c.name}</h1>
<div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85"><span className="inline-flex items-center gap-2"><Users size={15}/>{c.students.length} estudiantes</span>{c.modalidad&&<span className="inline-flex items-center gap-2"><Monitor size={15}/>{c.modalidad}</span>}{c.horario&&<span className="inline-flex items-center gap-2"><Clock size={15}/>{c.horario}</span>}<span className="inline-flex items-center gap-2"><CalendarDays size={15}/>Período {c.period}</span></div></div>
{alu&&<div className="text-center text-white"><Ring v={pct(db,me.id,c)}/><span className="mt-1 block text-[11px] font-semibold">Tu avance</span></div>}</div></div>
<div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/70 bg-white p-1.5 shadow-sm">{tabs.map(([k,l])=><Link key={k} to={L(k)} className={`whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold transition ${tab===k?'bg-navy text-white shadow':'text-slate-500 hover:bg-slate-50 hover:text-navy'}`}>{l}</Link>)}</div>
<div className="grid gap-8 xl:grid-cols-[1fr_320px]"><section className="min-w-0"><V c={c}/></section>
<aside className="h-fit space-y-6"><Box className="p-6"><h2 className="mb-4 text-base font-bold text-navy">Equipo docente</h2>{t?<div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{initials(t.name)}</span><div className="min-w-0 flex-1"><b className="block truncate text-sm text-navy">{t.name}</b><span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-brand">Docente</span></div><Link to="/aula/mensajes" aria-label="Enviar mensaje" className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-brand"><Mail size={17}/></Link></div>:<p className="text-sm">Sin docente asignado.</p>}</Box>
<Box className="space-y-2 p-6"><h2 className="mb-3 text-base font-bold text-navy">Accesos rápidos</h2><Link to={L('participantes')} className="flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand"><Users size={17}/>Ver participantes</Link><Link to={L('calificaciones')} className="flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand"><FileCheck2 size={17}/>Ver calificaciones</Link></Box></aside></div></div>}
