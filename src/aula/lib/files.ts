// Lectura de vouchers: imágenes (se comprimen) o PDF liviano. Con backend real se subirán a un almacenamiento de archivos.
import type {MedioArchivo} from '../../types'
export interface ArchivoLeido{data:string;name:string;kind:MedioArchivo}
export const fileToData=(file:File|null|undefined):Promise<ArchivoLeido>=>new Promise<ArchivoLeido>((res,rej)=>{
if(!file){rej(new Error('Adjunta la imagen o PDF del voucher.'));return}
if(file.type==='application/pdf'){if(file.size>900*1024){rej(new Error('El PDF supera 900 KB. Sube una imagen o un PDF más liviano.'));return}const r=new FileReader();r.onload=()=>res({data:String(r.result),name:file.name,kind:'pdf'});r.onerror=()=>rej(new Error('No se pudo leer el archivo.'));r.readAsDataURL(file);return}
if(!file.type.startsWith('image/')){rej(new Error('Formato no válido. Sube una imagen (JPG o PNG) o un PDF.'));return}
if(file.size>5*1024*1024){rej(new Error('La imagen supera 5 MB.'));return}
const img=new Image(),u=URL.createObjectURL(file)
img.onload=()=>{const k=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res({data:c.toDataURL('image/jpeg',0.7),name:file.name,kind:'img'})}
img.onerror=()=>rej(new Error('No se pudo leer la imagen.'));img.src=u})
