import {useEffect} from 'react'
import {Routes,Route,Navigate} from 'react-router-dom'
import {LmsProvider,useLms} from './store/LmsContext'
import CambiarClave from './pages/CambiarClave'
import {hasExpired,expire} from './lib/matricula'
import Shell from './components/Shell'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Cursos from './pages/Cursos'
import Course from './pages/Course'
import Herramientas from './pages/Herramientas'
import Matricula from './pages/Matricula'
import MiMatricula from './pages/MiMatricula'
import {Actividad,CalendarioG,Mensajes,CalifG,Institucion} from './pages/Global'
function Gate(){const {me,db,up}=useLms();useEffect(()=>{if(me?.role==='admin'&&hasExpired(db))up(expire)},[me?.id]);useEffect(()=>{document.title='Aula Virtual | Escuela Superior de Microfinanzas'},[])
if(!me)return <Login/>
if(me.mustChange)return <CambiarClave/>
return <Routes><Route element={<Shell/>}><Route index element={<Navigate to="inicio" replace/>}/><Route path="inicio" element={<Inicio/>}/><Route path="institucion" element={<Institucion/>}/><Route path="actividad" element={<Actividad/>}/><Route path="cursos" element={<Cursos/>}/><Route path="cursos/:id/:tab?" element={<Course/>}/><Route path="calendario" element={<CalendarioG/>}/><Route path="mensajes" element={<Mensajes/>}/><Route path="calificaciones" element={<CalifG/>}/>{me.role==='admin'&&<Route path="herramientas" element={<Herramientas/>}/>}{me.role==='admin'&&<Route path="matricula" element={<Matricula/>}/>}{me.role==='alumno'&&<Route path="mi-matricula" element={<MiMatricula/>}/>}</Route><Route path="*" element={<Navigate to="/aula/inicio" replace/>}/></Routes>}
export default function Aula(){return <LmsProvider><Gate/></LmsProvider>}
