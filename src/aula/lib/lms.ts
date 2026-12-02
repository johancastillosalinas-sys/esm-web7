import type {Contenido,Curso,DB,Entrega,Rol} from '../../types'
export type Accion='content.edit'|'task.create'|'notice.post'|'grade'|'users.manage'|'course.create'|'enroll'|'submit'
export const ROLE:Record<Rol,string>={admin:'Administrador',docente:'Docente',alumno:'Alumno'}
const P:Record<Rol,Accion[]>={admin:['content.edit','task.create','notice.post','grade','users.manage','course.create','enroll'],docente:['task.create','notice.post','grade'],alumno:['submit']}
export const can=(r:Rol|undefined,a:Accion):boolean=>!!r&&P[r].includes(a)
export const initials=(n:string):string=>n.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase()
export const fmt=(i?:string):string=>i?new Date(i).toLocaleString('es-PE',{weekday:'short',day:'numeric',month:'numeric',year:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).replace(',',' ·'):''
export type GrupoEntrega='vencida'|'old'|'hoy'|'pronto'
export const group=(i:string):GrupoEntrega=>{const t=new Date(i),n=new Date(),s=new Date(n.getFullYear(),n.getMonth(),n.getDate()),e=new Date(s.getTime()+864e5);return t<s?(t.getTime()>=s.getTime()-7*864e5?'vencida':'old'):t<e?'hoy':'pronto'}
export const flat=(c:Curso):Contenido[]=>c.content.flatMap(i=>i.type==='carpeta'?(i.children??[]):[i])
export const tasks=(c:Curso):Contenido[]=>flat(c).filter(i=>i.type==='tarea')
export const sub=(db:DB,t:string,u:string):Entrega=>db.subs[t+':'+u]||{}
export const done=(db:DB,u:string,i:Contenido):boolean=>i.type==='tarea'?!!sub(db,i.id,u).text:!!db.progress[u+':'+i.id]
export const pct=(db:DB,u:string,c:Curso):number=>{const a=flat(c);return a.length?Math.round(a.filter(i=>done(db,u,i)).length/a.length*100):0}
export const grades=(db:DB,u:string,c:Curso):(string|number)[]=>tasks(c).map(t=>sub(db,t.id,u).grade).filter((g):g is string|number=>g!==undefined&&g!=='')
export const avg=(db:DB,u:string,c:Curso):string=>{const g=grades(db,u,c);return g.length?(g.reduce<number>((a,b)=>a+ +b,0)/g.length).toFixed(1):'—'}
export const toGrade=(db:DB,c:Curso):number=>tasks(c).reduce((a,t)=>a+c.students.filter(s=>sub(db,t.id,s).text&&(sub(db,t.id,s).grade??'')==='').length,0)
