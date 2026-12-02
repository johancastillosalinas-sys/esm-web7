import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './site/Layout'
import Inicio from './site/pages/Inicio'
import Programas from './site/pages/Programas'
import Nosotros from './site/pages/Nosotros'
import Admisiones from './site/pages/Admisiones'
import Blog from './site/pages/Blog'
import Contacto from './site/pages/Contacto'
import NotFound from './site/pages/NotFound'
import Diagnostico from './site/pages/Diagnostico'
import Inscripcion from './inscripcion/Inscripcion'
import Aula from './aula/Aula'
import './index.css'
createRoot(document.getElementById('root')).render(<ErrorBoundary><BrowserRouter><Routes>
<Route path="/aula/*" element={<Aula/>}/>
<Route path="/inscripcion" element={<Inscripcion/>}/>
<Route path="/diagnostico" element={<Diagnostico/>}/>
<Route element={<Layout/>}><Route index element={<Inicio/>}/><Route path="programas" element={<Programas/>}/><Route path="nosotros" element={<Nosotros/>}/><Route path="admisiones" element={<Admisiones/>}/><Route path="blog" element={<Blog/>}/><Route path="contactanos" element={<Contacto/>}/><Route path="*" element={<NotFound/>}/></Route>
</Routes></BrowserRouter></ErrorBoundary>)
