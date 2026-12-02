-- =====================================================================
-- ESM · Fase 1: base de datos de inscripción y matrícula
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Es seguro volver a ejecutarlo.
-- =====================================================================
create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('admin','docente','alumno');
exception when duplicate_object then null; end $$;

create sequence if not exists public.request_seq;
create sequence if not exists public.enrollment_seq;
create sequence if not exists public.payment_seq;
create sequence if not exists public.student_seq;

-- ---------------------------------------------------------------------
-- Perfiles (1:1 con auth.users). El correo real vive aquí; el inicio de
-- sesión de los alumnos usa su código (ver README).
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role public.user_role not null default 'alumno',
  dni text,
  phone text,
  student_code text unique,
  must_change boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists profiles_email_idx on public.profiles (lower(email));

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------
-- Períodos, secciones (cursos) y matrícula en el curso
-- ---------------------------------------------------------------------
create table if not exists public.periods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  open boolean not null default true,
  start_date date
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  period_code text not null references public.periods(code) on update cascade,
  color text not null default '#0ea5e0',
  teacher_id uuid references public.profiles(id) on delete set null,
  description text not null default '',
  cupos int not null default 30 check (cupos >= 0),
  precio numeric(10,2) not null default 0 check (precio >= 0),
  modalidad text,
  horario text,
  created_at timestamptz not null default now()
);

create table if not exists public.course_students (
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (course_id, student_id)
);

-- Ajustes generales (una sola fila)
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  plazo_dias int not null default 5,
  whatsapp_admin text not null default '903087821',
  cuentas jsonb not null default '[{"medio":"Transferencia / depósito","detalle":"Banco y N° de cuenta (por configurar)"},{"medio":"Yape","detalle":"N° de celular (por configurar)"},{"medio":"Plin","detalle":"N° de celular (por configurar)"}]'::jsonb
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Solicitudes de inscripción (las crea el público mediante create_request)
-- ---------------------------------------------------------------------
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('SOL-' || lpad(nextval('public.request_seq')::text, 4, '0')),
  name text not null,
  dni text not null,
  email text not null,
  phone text not null,
  dob date,
  address text,
  source text,
  disability text,
  comments text,
  program text not null,
  period text not null,
  plan text,
  pay_medio text,
  pay_op text,
  pay_date date,
  pay_amount numeric(10,2),
  voucher_path text,
  pay_obs text,
  status text not null default 'Nueva' check (status in ('Nueva','En evaluación','Admitida','Rechazada')),
  log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists requests_status_idx on public.requests (status);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('MAT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.enrollment_seq')::text, 4, '0')),
  request_id uuid references public.requests(id) on delete set null,
  student_id uuid references public.profiles(id) on delete set null,
  course_id uuid not null references public.courses(id),
  plan text not null default 'Contado',
  discount numeric(5,2) not null default 0,
  total numeric(10,2) not null default 0,
  status text not null default 'Pendiente de pago' check (status in ('Pendiente de pago','Pago en validación','Matriculado','Retirado','Reserva','Vencida')),
  log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists enrollments_course_idx on public.enrollments (course_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('OP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payment_seq')::text, 4, '0')),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  concept text not null,
  amount numeric(10,2) not null,
  due_date date not null,
  status text not null default 'Emitida' check (status in ('Emitida','Voucher recibido','Validada','Rechazada','Vencida')),
  medio text,
  op text,
  paid_date date,
  paid_amount numeric(10,2),
  voucher_path text,
  reason text,
  validated_by uuid references public.profiles(id),
  validated_at timestamptz,
  log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payments_enrollment_idx on public.payments (enrollment_id);

-- ---------------------------------------------------------------------
-- Seguridad por filas (RLS). El público NO lee tablas: usa las funciones de abajo.
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.periods         enable row level security;
alter table public.courses         enable row level security;
alter table public.course_students enable row level security;
alter table public.settings        enable row level security;
alter table public.requests        enable row level security;
alter table public.enrollments     enable row level security;
alter table public.payments        enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_admin on public.profiles;
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());
-- periods (lectura pública: el formulario de inscripción muestra los períodos abiertos)
drop policy if exists periods_select on public.periods;
create policy periods_select on public.periods for select using (true);
drop policy if exists periods_admin on public.periods;
create policy periods_admin on public.periods for all using (public.is_admin()) with check (public.is_admin());
-- courses
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses for select to authenticated using (true);
drop policy if exists courses_admin on public.courses;
create policy courses_admin on public.courses for all using (public.is_admin()) with check (public.is_admin());
-- course_students
drop policy if exists cs_select on public.course_students;
create policy cs_select on public.course_students for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists cs_admin on public.course_students;
create policy cs_admin on public.course_students for all using (public.is_admin()) with check (public.is_admin());
-- settings / requests: solo administrador
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists requests_admin on public.requests;
create policy requests_admin on public.requests for all using (public.is_admin()) with check (public.is_admin());
-- enrollments
drop policy if exists enr_select on public.enrollments;
create policy enr_select on public.enrollments for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists enr_admin on public.enrollments;
create policy enr_admin on public.enrollments for all using (public.is_admin()) with check (public.is_admin());
-- payments
drop policy if exists pay_select on public.payments;
create policy pay_select on public.payments for select using (
  public.is_admin() or exists (select 1 from public.enrollments e where e.id = enrollment_id and e.student_id = auth.uid())
);
drop policy if exists pay_admin on public.payments;
create policy pay_admin on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Funciones públicas (las usa el sitio web sin iniciar sesión)
-- ---------------------------------------------------------------------
create or replace function public.public_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('whatsapp_admin', whatsapp_admin, 'plazo_dias', plazo_dias, 'cuentas', cuentas)
  from public.settings where id = 1;
$$;

create or replace function public.sections_for(p_program text, p_period text)
returns table (id uuid, code text, modalidad text, horario text, precio numeric, cupos int, libres int)
language sql stable security definer set search_path = public as $$
  select c.id, c.code, c.modalidad, c.horario, c.precio, c.cupos,
         c.cupos - (select count(*)::int from public.enrollments e
                    where e.course_id = c.id and e.status in ('Matriculado','Pendiente de pago','Pago en validación'))
  from public.courses c
  where c.name = p_program and c.period_code = p_period
  order by c.code;
$$;

create or replace function public.create_request(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_dni text := upper(trim(coalesce(p->>'dni', '')));
  v_code text;
begin
  if trim(coalesce(p->>'name', '')) = ''
     or v_dni !~ '^([0-9]{8}|[A-Z0-9]{6,12})$'
     or coalesce(p->>'email', '') !~* '^\S+@\S+\.\S+$'
     or coalesce(p->>'phone', '') !~ '^[0-9]{9}$'
     or coalesce(p->>'program', '') = ''
     or coalesce(p->>'period', '') = '' then
    raise exception 'Datos inválidos';
  end if;
  if not exists (select 1 from public.periods where code = p->>'period' and open) then
    raise exception 'El período seleccionado no está abierto';
  end if;
  if coalesce(p->>'voucher_path', '') <> '' and (p->>'voucher_path') not like 'requests/%' then
    raise exception 'Comprobante inválido';
  end if;
  if exists (select 1 from public.requests
             where dni = v_dni and program = p->>'program' and period = p->>'period' and status <> 'Rechazada') then
    raise exception 'Ya existe una solicitud con ese documento para este programa y período';
  end if;
  insert into public.requests (name, dni, email, phone, dob, address, source, disability, comments, program, period, plan,
                               pay_medio, pay_op, pay_date, pay_amount, voucher_path, log)
  values (trim(p->>'name'), v_dni, lower(trim(p->>'email')), p->>'phone', nullif(p->>'dob', '')::date, p->>'address',
          p->>'source', p->>'disability', p->>'comments', p->>'program', p->>'period', p->>'plan',
          p->>'pay_medio', p->>'pay_op', nullif(p->>'pay_date', '')::date, nullif(p->>'pay_amount', '')::numeric,
          nullif(p->>'voucher_path', ''),
          jsonb_build_array(jsonb_build_object('d', now(), 't', 'Solicitud registrada')))
  returning code into v_code;
  return jsonb_build_object('code', v_code);
end $$;

create or replace function public.lookup_request(p_code text, p_dni text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code', r.code, 'status', r.status, 'program', r.program, 'period', r.period,
    'pay_obs', r.pay_obs, 'has_voucher', r.voucher_path is not null,
    'enrollment', (select jsonb_build_object('code', e.code, 'status', e.status)
                   from public.enrollments e where e.request_id = r.id limit 1))
  from public.requests r
  where r.code = upper(trim(p_code)) and r.dni = upper(trim(p_dni));
$$;

create or replace function public.resubmit_voucher(p_code text, p_dni text, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(p->>'voucher_path', '') not like 'requests/%' then return false; end if;
  update public.requests r
     set pay_medio = p->>'pay_medio', pay_op = p->>'pay_op', pay_date = nullif(p->>'pay_date', '')::date,
         pay_amount = nullif(p->>'pay_amount', '')::numeric, voucher_path = p->>'voucher_path',
         pay_obs = null, status = 'En evaluación',
         log = r.log || jsonb_build_array(jsonb_build_object('d', now(), 't', 'Nuevo comprobante enviado por el postulante'))
   where r.code = upper(trim(p_code)) and r.dni = upper(trim(p_dni))
     and r.status in ('Nueva', 'En evaluación')
     and not exists (select 1 from public.enrollments e where e.request_id = r.id)
  returning r.id into v_id;
  return v_id is not null;
end $$;

-- ---------------------------------------------------------------------
-- Funciones para el administrador
-- ---------------------------------------------------------------------
create or replace function public.request_event(p_id uuid, p_status text, p_obs text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  update public.requests
     set status = coalesce(p_status, status), pay_obs = p_obs,
         log = log || jsonb_build_array(jsonb_build_object('d', now(), 't', p_note))
   where id = p_id;
end $$;

create or replace function public.validate_payment(p_payment uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  update public.payments
     set status = 'Validada', validated_by = auth.uid(), validated_at = now(), reason = null,
         log = log || jsonb_build_array(jsonb_build_object('d', now(), 't', 'Pago validado'))
   where id = p_payment;
end $$;

create or replace function public.reject_payment(p_payment uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  update public.payments
     set status = 'Rechazada', reason = p_reason,
         log = log || jsonb_build_array(jsonb_build_object('d', now(), 't', 'Pago rechazado: ' || p_reason))
   where id = p_payment;
end $$;

-- ---------------------------------------------------------------------
-- Funciones del alumno con sesión iniciada
-- ---------------------------------------------------------------------
create or replace function public.mark_password_changed() returns void
language sql security definer set search_path = public as $$
  update public.profiles set must_change = false where id = auth.uid();
$$;

create or replace function public.attach_payment_voucher(p_payment uuid, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(p->>'voucher_path', '') not like ('payments/' || auth.uid()::text || '/%') then return false; end if;
  update public.payments y
     set medio = p->>'medio', op = p->>'op', paid_date = nullif(p->>'paid_date', '')::date,
         paid_amount = nullif(p->>'paid_amount', '')::numeric, voucher_path = p->>'voucher_path',
         reason = null, status = 'Voucher recibido',
         log = y.log || jsonb_build_array(jsonb_build_object('d', now(), 't', 'Voucher registrado por el alumno'))
   where y.id = p_payment and y.status in ('Emitida', 'Rechazada')
     and exists (select 1 from public.enrollments e where e.id = y.enrollment_id and e.student_id = auth.uid())
  returning y.id into v_id;
  return v_id is not null;
end $$;

-- ---------------------------------------------------------------------
-- Funciones SOLO para el servidor (Edge Functions con service_role)
-- ---------------------------------------------------------------------
create or replace function public.next_student_code() returns text
language sql security definer set search_path = public as $$
  select to_char(now(), 'YYYY') || '-' || lpad(nextval('public.student_seq')::text, 4, '0');
$$;

create or replace function public.accept_request(
  p_request uuid, p_course uuid, p_plan text, p_discount numeric,
  p_student uuid, p_student_code text, p_admin uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r public.requests; c public.courses; v_enr public.enrollments;
  v_total numeric; n int; i int; amt numeric; v_plazo int; v_code text;
begin
  select * into r from public.requests where id = p_request for update;
  if not found then raise exception 'Solicitud no encontrada'; end if;
  if exists (select 1 from public.enrollments where request_id = r.id) then
    raise exception 'La solicitud ya fue matriculada';
  end if;
  select * into c from public.courses where id = p_course;
  if not found then raise exception 'Sección no encontrada'; end if;
  if (select count(*) from public.enrollments e
      where e.course_id = c.id and e.status in ('Matriculado','Pendiente de pago','Pago en validación')) >= c.cupos then
    raise exception 'La sección no tiene cupos libres';
  end if;

  insert into public.profiles (id, name, email, role, dni, phone, student_code, must_change)
  values (p_student, r.name, lower(r.email), 'alumno', r.dni, r.phone, p_student_code, true)
  on conflict (id) do nothing;
  select student_code into v_code from public.profiles where id = p_student;

  insert into public.course_students (course_id, student_id) values (c.id, p_student) on conflict do nothing;

  v_total := round(coalesce(c.precio, 0) * (1 - coalesce(p_discount, 0) / 100.0));
  n := case when p_plan = 'Contado' then 1 else greatest(split_part(p_plan, ' ', 1)::int, 1) end;
  select coalesce(plazo_dias, 5) into v_plazo from public.settings where id = 1;
  v_plazo := coalesce(v_plazo, 5);

  insert into public.enrollments (request_id, student_id, course_id, plan, discount, total, status, log)
  values (r.id, p_student, c.id, p_plan, coalesce(p_discount, 0), v_total, 'Matriculado',
          jsonb_build_array(jsonb_build_object('d', now(), 't', 'Pago validado: cuenta creada y matrícula activa')))
  returning * into v_enr;

  for i in 1..n loop
    amt := case when i = n then v_total - round(v_total / n) * (n - 1) else round(v_total / n) end;
    insert into public.payments (enrollment_id, concept, amount, due_date, status, medio, op, paid_date, paid_amount,
                                 voucher_path, validated_by, validated_at, log)
    values (v_enr.id,
            case when n = 1 then 'Pago único' else 'Cuota ' || i end,
            amt, current_date + v_plazo + (i - 1) * 30,
            case when i = 1 then 'Validada' else 'Emitida' end,
            case when i = 1 then r.pay_medio end, case when i = 1 then r.pay_op end,
            case when i = 1 then r.pay_date end, case when i = 1 then r.pay_amount end,
            case when i = 1 then r.voucher_path end,
            case when i = 1 then p_admin end, case when i = 1 then now() end,
            '[]'::jsonb);
  end loop;

  update public.requests
     set status = 'Admitida',
         log = log || jsonb_build_array(jsonb_build_object('d', now(), 't', 'Aceptada y matriculada (' || v_enr.code || ')'))
   where id = r.id;

  return jsonb_build_object('enrollment_code', v_enr.code, 'course_name', c.name, 'course_code', c.code,
                            'student_code', v_code, 'name', r.name, 'phone', r.phone);
end $$;

revoke all on function public.next_student_code() from public, anon, authenticated;
revoke all on function public.accept_request(uuid, uuid, text, numeric, uuid, text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Almacenamiento de vouchers (bucket privado, máx. 5 MB, JPG/PNG/PDF)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vouchers', 'vouchers', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists vouchers_upload_requests on storage.objects;
create policy vouchers_upload_requests on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'vouchers' and (storage.foldername(name))[1] = 'requests');
drop policy if exists vouchers_upload_payments on storage.objects;
create policy vouchers_upload_payments on storage.objects for insert to authenticated
  with check (bucket_id = 'vouchers' and (storage.foldername(name))[1] = 'payments'
              and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists vouchers_read_admin on storage.objects;
create policy vouchers_read_admin on storage.objects for select to authenticated
  using (bucket_id = 'vouchers' and public.is_admin());
drop policy if exists vouchers_read_own on storage.objects;
create policy vouchers_read_own on storage.objects for select to authenticated
  using (bucket_id = 'vouchers' and (storage.foldername(name))[1] = 'payments'
         and (storage.foldername(name))[2] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- Datos iniciales opcionales: períodos de ejemplo
-- ---------------------------------------------------------------------
insert into public.periods (code, name, open, start_date) values
  ('202620', 'Período 2026-II', true, current_date + 14),
  ('202710', 'Período 2027-I', true, current_date + 120)
on conflict (code) do nothing;
