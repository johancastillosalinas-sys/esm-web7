# Puesta en marcha de Supabase (Fase 1: inscripción y matrícula)

## 1. Crear el proyecto
1. Entra a https://supabase.com → **New project**.
2. Nombre: `esm`. Región recomendada: **South America (São Paulo)**. Guarda la contraseña de la base de datos.

## 2. Crear las tablas y la seguridad
1. En el proyecto abre **SQL Editor → New query**.
2. Pega **todo** el contenido de `supabase/01_matricula.sql` y pulsa **Run**.
3. Debe terminar con "Success". Si muestra un error, copia el mensaje completo y envíamelo.

## 3. Crear el primer administrador
1. **Authentication → Users → Add user → Create new user**: tu correo y una contraseña segura. Marca **Auto Confirm User**.
2. En el SQL Editor ejecuta (cambia el correo por el tuyo):
```sql
insert into public.profiles (id, name, email, role)
select id, 'Administrador ESM', email, 'admin' from auth.users where email = 'TU_CORREO@ejemplo.com';
```

## 4. Conectar el sitio web
1. **Project Settings → API**: copia **Project URL** y la clave **anon public**.
2. En la carpeta del proyecto copia `.env.example` como `.env` y pega ambos valores.
3. Ejecuta `npm install` (instala `@supabase/supabase-js`).
> La clave `anon` es pública por diseño. La clave `service_role` **nunca** va en el sitio ni en `.env`.

## 5. Publicar las Edge Functions (crean las cuentas de forma segura)
```
npm install -g supabase
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase functions deploy aceptar-solicitud
supabase functions deploy restablecer-clave
```
El `PROJECT_REF` es el código que aparece en la URL de tu proyecto (`https://TU_PROJECT_REF.supabase.co`).

## 6. Cómo funciona la seguridad
- El público **no lee ninguna tabla**: solo usa funciones controladas (`create_request`, `lookup_request`, etc.).
- Los vouchers van a un almacenamiento **privado**; solo el administrador (y cada alumno, los suyos) pueden abrirlos.
- La contraseña temporal **no se guarda**: se muestra una sola vez al administrador. Si hay que reenviarla, se genera una nueva con `restablecer-clave`.
- Los alumnos inician sesión con su **código de alumno** (por ejemplo `2026-0001`). Internamente se usa un correo técnico `2026-0001@alumnos.esm.invalid`; el correo real queda en el perfil.
  Consecuencia: no existe "recuperar contraseña por correo" para alumnos; el administrador restablece la clave y la envía por WhatsApp.
