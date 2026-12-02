import {useState} from 'react'
import {Link} from 'react-router-dom'
import {Search,Star,BookOpen,Users,CalendarClock} from 'lucide-react'
import {useLms} from '../store/LmsContext'
import {Title,Box,Bar,IN} from '../components/ui'
import {tasks,done,group,fmt,pct,toGrade} from '../lib/lms'

export function Agenda(){const {db,me,mine}=useLms();const st=me.role==='alumno'
const rows=st?mine.flatMap(c=>tasks(c).filter(t=>!done(db,me.id,t)).map(t=>({c,t,g:group(t.due)}))):[]
const secs=[['vencida','Atrasadas','text-red-500','Sin entregas atrasadas.'],['hoy','Para hoy','text-amber-600','Nada para hoy.'],['pronto','Próximas','text-brand','No hay entregas próximas.']]
const pend=!st?mine.filter(c=>toGrade(db,c)):[]
return <Box className="p-6"><h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-navy"><CalendarClock size={18} className="text-brand"/>{st?'Agenda de entregas':'Por calificar'}</h2>
{st?secs.map(([k,t,col,e])=>{const r=rows.filter(x=>x.g===k);return <div key={k} className="mb-5 last:mb-0"><h3 className={`mb-2 text-xs font-bold uppercase tracking-widest ${col}`}>{t}</h3>{r.length?r.map(({c,t})=>{const d=new Date(t.due);return <Link key={t.id} to={`/aula/cursos/${c.id}/contenido`} className="flex gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"><div className="w-12 shrink-0 rounded-xl bg-sky-50 py-1.5 text-center"><div className="text-[10px] font-bold uppercase text-brand">{d.toLocaleDateString('es-PE',{month:'short'})}</div><div className="text-lg font-extrabold leading-none text-navy">{d.getDate()}</div></div><div className="min-w-0 text-sm"><b className="block truncate text-navy">{t.title}</b><span className="block truncate text-xs">{c.name}</span><span className="text-xs">{fmt(t.due)}</span></div></Link>}):<p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-400">{e}</p>}</div>}):
(pend.length?pend.map(c=><Link key={c.id} to={`/aula/cursos/${c.id}/calificaciones`} className="mb-2 flex justify-between rounded-xl bg-slate-50 p-3 text-sm"><b className="text-navy">{c.name}</b><span>{toGrade(db,c)} entregas</span></Link>):<p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-400">No hay entregas pendientes de calificar.</p>)}</Box>}

export default function Cursos(){const {db,me,mine,up}=useLms();const [q,setQ]=useState('');const [fav,setFav]=useState(false);const [per,setPer]=useState('')
const list=mine.filter(c=>(c.name+c.code).toLowerCase().includes(q.toLowerCase())&&(!fav||db.fav[me.id+':'+c.id])&&(!per||c.period===per))
const periods=[...new Set(mine.map(c=>c.period))]
return <div><Title sub={`${mine.length} ${mine.length===1?'curso':'cursos'} en total`}>Mis cursos</Title><div className="grid gap-8 p-8 xl:grid-cols-[1fr_360px]"><div>
<div className="mb-6 flex flex-wrap gap-3"><div className="relative min-w-[16rem] flex-1"><Search size={16} className="absolute left-4 top-3.5 text-slate-400"/><input className={IN+' pl-10'} placeholder="Buscar por nombre o código" value={q} onChange={e=>setQ(e.target.value)}/></div>
<select className={IN+' !w-auto'} value={per} onChange={e=>setPer(e.target.value)}><option value="">Todos los períodos</option>{periods.map(p=><option key={p}>{p}</option>)}</select>
<button onClick={()=>setFav(!fav)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${fav?'border-yellow-300 bg-yellow-50 text-yellow-700':'border-slate-200 bg-white text-slate-500'}`}><Star size={15} fill={fav?'currentColor':'none'}/>Favoritos</button></div>
<div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">{list.map(c=>{const f=db.fav[me.id+':'+c.id],t=db.users.find(u=>u.id===c.teacherId)
return <Link key={c.id} to={`/aula/cursos/${c.id}/contenido`} className="group overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_8px_30px_-20px_rgba(18,35,90,.3)] transition hover:-translate-y-1 hover:shadow-xl">
<div className="relative h-28 p-5 text-white" style={{background:`linear-gradient(135deg,${c.color},#12235a)`}}><span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">{c.period}</span><BookOpen size={64} className="absolute -bottom-2 right-3 opacity-20"/>
<button aria-label="Favorito" onClick={e=>{e.preventDefault();e.stopPropagation();up(d=>{d.fav[me.id+':'+c.id]=!d.fav[me.id+':'+c.id]})}} className="absolute right-4 top-4"><Star size={20} fill={f?'#facc15':'none'} className={f?'text-yellow-400':'text-white/80'}/></button></div>
<div className="p-5"><span className="text-xs">{c.code}</span><h3 className="mb-1 text-base font-bold uppercase leading-snug text-navy group-hover:text-brand">{c.name}</h3><p className="mb-3 text-xs">{t?.name||'Sin docente asignado'}</p><p className="mb-4 line-clamp-2 text-xs leading-5">{c.desc}</p>
{me.role==='alumno'?<><Bar v={pct(db,me.id,c)}/><span className="mt-2 block text-xs font-bold text-navy">{pct(db,me.id,c)}% completado</span></>:<span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy"><Users size={14} className="text-brand"/>{c.students.length} estudiantes</span>}</div></Link>})}</div>
{!list.length&&<p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">No se encontraron cursos.</p>}</div><Agenda/></div></div>}
