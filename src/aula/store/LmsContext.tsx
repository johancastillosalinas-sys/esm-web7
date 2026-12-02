import {createContext,useContext,useState,type ReactNode} from 'react'
import {load,save,S} from './db'
import {can,type Accion} from '../lib/lms'
import type {Curso,DB,Usuario} from '../../types'
export interface LmsCtx{db:DB;up:(f:(d:DB)=>void)=>void;me:Usuario;mine:Curso[];login:(e:string,p:string)=>boolean;logout:()=>void;can:(a:Accion)=>boolean}
const Ctx=createContext<LmsCtx>(null as unknown as LmsCtx)
// `me` es no nulo para las pantallas internas: el aula solo las muestra con sesión iniciada (ver Gate en Aula).
export const useLms=():LmsCtx=>useContext(Ctx)
export function LmsProvider({children}:{children?:ReactNode}){
const [db,setDb]=useState<DB>(load);const [sid,setSid]=useState<string|null>(()=>sessionStorage.getItem(S))
const up=(f:(d:DB)=>void)=>setDb(p=>{const n=structuredClone(p);f(n);save(n);return n})
const me=db.users.find(u=>u.id===sid)||null
const mine=me?db.courses.filter(c=>me.role==='admin'||(me.role==='docente'?c.teacherId===me.id:c.students.includes(me.id))):[]
const login=(e:string,p:string):boolean=>{const k=e.trim().toLowerCase(),u=db.users.find(x=>(x.email.toLowerCase()===k||x.studentCode?.toLowerCase()===k)&&x.pass===p);if(!u)return false;sessionStorage.setItem(S,u.id);setSid(u.id);return true}
const logout=()=>{sessionStorage.removeItem(S);setSid(null)}
return <Ctx.Provider value={{db,up,me:me as Usuario,mine,login,logout,can:a=>can(me?.role,a)}}>{children}</Ctx.Provider>}
