import type {LucideIcon} from 'lucide-react'
import {Landmark,Briefcase,GraduationCap,Handshake,Trophy,Users,Rocket,Leaf} from 'lucide-react'
export interface Programa{t:string;I:LucideIcon;cat:'Diplomado'|'Curso'|'Certificación';mod:'Online'|'Presencial';lvl:'Básico'|'Intermedio'|'Avanzado';dur:string;d:string}
export interface Articulo{t:string;c:string;f:string;r:string;e:string}
export const programs:Programa[]=[
{t:'Finanzas y Banca',I:Landmark,cat:'Diplomado',mod:'Online',lvl:'Intermedio',dur:'3 meses',d:'Desarrolla competencias para comprender, gestionar y tomar decisiones estratégicas en el sector financiero.'},
{t:'Gestión Empresarial',I:Briefcase,cat:'Diplomado',mod:'Online',lvl:'Intermedio',dur:'3 meses',d:'Fortalece tus capacidades para liderar organizaciones eficientes, competitivas y sostenibles.'},
{t:'Educación Financiera',I:GraduationCap,cat:'Curso',mod:'Online',lvl:'Básico',dur:'6 semanas',d:'Adquiere herramientas para promover una cultura financiera responsable en personas y comunidades.'},
{t:'Coaching de Negocios',I:Handshake,cat:'Certificación',mod:'Presencial',lvl:'Avanzado',dur:'2 meses',d:'Impulsa el crecimiento de emprendedores y empresas mediante acompañamiento y desarrollo.'},
{t:'Liderazgo Personal',I:Trophy,cat:'Curso',mod:'Online',lvl:'Básico',dur:'4 semanas',d:'Desarrolla habilidades de liderazgo, comunicación y gestión personal para generar resultados de alto impacto.'},
{t:'Cooperativismo',I:Users,cat:'Certificación',mod:'Online',lvl:'Intermedio',dur:'2 meses',d:'Conoce modelos cooperativos y fortalece las capacidades necesarias para generar desarrollo colectivo.'},
{t:'Emprendimiento',I:Rocket,cat:'Curso',mod:'Presencial',lvl:'Básico',dur:'6 semanas',d:'Transforma ideas en oportunidades mediante herramientas prácticas para crear y hacer crecer negocios.'},
{t:'Sostenibilidad e Impacto Social',I:Leaf,cat:'Diplomado',mod:'Online',lvl:'Avanzado',dur:'3 meses',d:'Integra criterios económicos, sociales y ambientales para construir organizaciones con impacto sostenible.'}]
export const faqs:[string,string][]=[['¿Qué requisitos necesito para postular?','Documento de identidad, ficha de inscripción y, según el programa, CV o sustento de estudios previos.'],['¿Cuáles son las formas de pago?','Contamos con pago único y fraccionado. El detalle se confirma con el equipo de admisiones.'],['¿Recibiré un certificado?','Sí. Al aprobar el programa recibirás un certificado emitido por la institución.'],['¿Puedo estudiar mientras trabajo?','Nuestros programas están pensados para profesionales, con horarios y modalidades flexibles.']]
export const posts:Articulo[]=[
{t:'Por qué la educación financiera importa hoy',c:'Finanzas',f:'28 Oct 2026',r:'4 min',e:'Claves para construir una cultura financiera sólida en personas y comunidades.'},
{t:'Cooperativas: el poder de lo colectivo',c:'Cooperativismo',f:'15 Oct 2026',r:'5 min',e:'Cómo los modelos cooperativos generan desarrollo económico sostenible.'},
{t:'De la idea al negocio: primeros pasos',c:'Emprendimiento',f:'02 Oct 2026',r:'3 min',e:'Herramientas prácticas para validar y lanzar tu emprendimiento.'}]
