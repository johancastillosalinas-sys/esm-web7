// Modelo de datos del sistema (web + aula virtual). Cuando se conecte la base de datos, estas interfaces
// se corresponden con las tablas.
export type Rol='admin'|'docente'|'alumno'
export interface Registro{d:string;t:string}

export interface Usuario{id:string;name:string;email:string;pass:string;role:Rol;dni?:string;studentCode?:string;mustChange?:boolean}

export type TipoContenido='documento'|'enlace'|'video'|'carpeta'|'tarea'
export interface Contenido{id:string;type:TipoContenido;title:string;desc?:string;url?:string;children?:Contenido[];due?:string;points?:number}
export interface Anuncio{id:string;text:string;date:string}
export interface Curso{id:string;code:string;name:string;period:string;color:string;teacherId:string;students:string[];desc:string;content:Contenido[];notices:Anuncio[];cupos?:number;precio?:number;modalidad?:string;horario?:string}
export interface Entrega{text?:string;date?:string;grade?:string|number;feedback?:string}

export interface Post{id:string;authorId:string;text:string;date:string}
export interface Hilo{id:string;courseId:string;title:string;authorId:string;date:string;posts:Post[]}
export interface Mensaje{id:string;from:string;to:string;subject:string;text:string;date:string;read:boolean}

export interface Periodo{id:string;code:string;name:string;open:boolean;inicio?:string}
export interface Cuenta{medio:string;detalle:string}
export interface Ajustes{plazoDias:number;cuentas:Cuenta[];whatsappAdmin?:string}

export type EstadoSolicitud='Nueva'|'En evaluación'|'Admitida'|'Rechazada'
export type MedioArchivo='img'|'pdf'
export interface DatosVoucher{medio:string;op:string;paidDate:string;paidAmount:number;img:string;imgName:string;kind:MedioArchivo}
export interface PagoSolicitud extends DatosVoucher{plan:string;size?:number;obs?:string}
export interface Solicitud{id:string;code:string;name:string;dni:string;email:string;phone:string;dob?:string;address?:string;source?:string;disability?:string;comments?:string;msg?:string;program:string;period:string;plan?:string;pago?:PagoSolicitud;status:EstadoSolicitud;date:string;log:Registro[]}
export type DatosSolicitud=Omit<Solicitud,'id'|'code'|'status'|'date'|'log'>

export type EstadoMatricula='Pendiente de pago'|'Pago en validación'|'Matriculado'|'Retirado'|'Reserva'|'Vencida'
export interface Credencial{code?:string;email?:string;pass?:string;existing?:boolean}
export interface Matricula{id:string;code:string;reqId:string|null;userId:string|null;courseId:string;plan:string;disc:number;total:number;status:EstadoMatricula;date:string;log:Registro[];cred?:Credencial|null}

export type EstadoPago='Emitida'|'Voucher recibido'|'Validada'|'Rechazada'|'Vencida'
export interface Pago{id:string;enrId:string;code:string;concept:string;amount:number;vence:string;status:EstadoPago;medio?:string;op?:string;paidDate?:string;paidAmount?:number;img?:string;imgName?:string;kind?:MedioArchivo;reason?:string;validatedBy?:string;validatedAt?:string;log:Registro[]}

export interface DB{users:Usuario[];courses:Curso[];progress:Record<string,boolean>;subs:Record<string,Entrega>;fav:Record<string,boolean>;periods:Periodo[];requests:Solicitud[];enrollments:Matricula[];payments:Pago[];settings:Ajustes;threads:Hilo[];messages:Mensaje[]}
