-- Plataforma Dolan · Módulo 1: Bitácoras
-- Ejecutar completo, una sola vez, en Supabase > SQL Editor.

begin;

-- ───────────── Listas configurables ─────────────
create table public.catalogo (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null check (tipo in (
            'zona','coordinador','servicio','tecnico','estacion','tipo_estacion',
            'tipo_trabajo','causa','unidad_movil','oym')),
  nombre  text not null check (btrim(nombre) <> ''),
  codigo  text,                       -- p. ej. ID del site (LI1279)
  activo  boolean not null default true
);
create unique index catalogo_tipo_nombre on public.catalogo (tipo, upper(btrim(nombre)));

-- Cada brigada guarda sus valores habituales para autocompletar la bitácora.
create table public.brigadas (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null check (btrim(nombre) <> ''),
  coordinador_id  uuid references public.catalogo,
  servicio_id     uuid references public.catalogo,
  tecnico1_id     uuid references public.catalogo,
  tecnico2_id     uuid references public.catalogo,
  unidad_movil_id uuid references public.catalogo,
  activo          boolean not null default true
);
create unique index brigadas_nombre on public.brigadas (upper(btrim(nombre)));

-- ───────────── Usuarios ─────────────
create table public.perfiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text,
  nombre     text not null default '',
  rol        text not null default 'tecnico' check (rol in ('admin','coordinador','tecnico')),
  activo     boolean not null default false,
  tecnico_id uuid references public.catalogo,   -- qué técnico de la lista es este usuario
  creado_en  timestamptz not null default now()
);

-- ───────────── Bitácoras ─────────────
create table public.bitacoras (
  id                  uuid primary key default gen_random_uuid(),
  item                bigint generated always as identity unique,
  mantenimiento       text not null check (mantenimiento in ('PREVENTIVO','CORRECTIVO')),
  inc                 text,
  crq                 text,
  zona_id             uuid not null references public.catalogo,
  coordinador_id      uuid not null references public.catalogo,
  servicio_id         uuid references public.catalogo,
  brigada_id          uuid not null references public.brigadas,
  tecnico1_id         uuid references public.catalogo,
  tecnico2_id         uuid references public.catalogo,
  unidad_movil_id     uuid references public.catalogo,
  estacion_id         uuid references public.catalogo,
  tipo_estacion_id    uuid references public.catalogo,
  tipo_trabajo_id     uuid references public.catalogo,
  trabajo             text not null check (btrim(trabajo) <> ''),
  hora_asignada       timestamptz not null,
  hora_desplazamiento timestamptz,
  hora_llegada        timestamptz,
  hora_fin            timestamptz,
  hora_base           timestamptz,
  base_no_aplica      boolean not null default false,
  causa_id            uuid references public.catalogo,
  observaciones       text,
  detalle             text,
  oym_id              uuid references public.catalogo,
  estado              text generated always as (
    case when hora_fin is not null            then 'FINALIZADO'
         when hora_llegada is not null        then 'EN SITIO'
         when hora_desplazamiento is not null then 'EN CAMINO'
         else 'ASIGNADO' end) stored,
  creado_por          uuid default auth.uid() references auth.users on delete set null,
  creado_en           timestamptz not null default now(),
  actualizado_por     uuid references auth.users on delete set null,
  actualizado_en      timestamptz not null default now(),
  constraint orden_desplazamiento check (hora_desplazamiento >= hora_asignada),
  constraint orden_llegada check (hora_llegada >= coalesce(hora_desplazamiento, hora_asignada)),
  constraint orden_fin check (hora_fin >= coalesce(hora_llegada, hora_desplazamiento, hora_asignada)),
  constraint orden_base check (hora_base >= coalesce(hora_fin, hora_llegada, hora_desplazamiento, hora_asignada)),
  constraint base_coherente check (not (base_no_aplica and hora_base is not null))
);
create index bitacoras_hora_asignada on public.bitacoras (hora_asignada desc);

-- ───────────── Funciones y triggers ─────────────
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.mi_rol() returns text
language sql stable security definer set search_path = '' as
$$ select rol from public.perfiles where id = auth.uid() and activo $$;

create function private.mi_tecnico() returns uuid
language sql stable security definer set search_path = '' as
$$ select tecnico_id from public.perfiles where id = auth.uid() and activo $$;

revoke all on function private.mi_rol(), private.mi_tecnico() from public;
grant execute on function private.mi_rol(), private.mi_tecnico() to authenticated;

-- El primer usuario registrado es administrador; los demás esperan activación.
create function private.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare primero boolean;
begin
  perform pg_advisory_xact_lock(727001);
  primero := not exists (select 1 from public.perfiles);
  insert into public.perfiles (id, email, nombre, rol, activo)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nombre', ''),
          case when primero then 'admin' else 'tecnico' end, primero);
  return new;
end $$;
revoke all on function private.nuevo_usuario() from public;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function private.nuevo_usuario();

create function private.auditar_bitacora() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.creado_por := old.creado_por;
  new.creado_en := old.creado_en;
  new.actualizado_por := auth.uid();
  new.actualizado_en := now();
  return new;
end $$;
create trigger auditar before update on public.bitacoras
  for each row execute function private.auditar_bitacora();

-- ───────────── Permisos (RLS) ─────────────
alter table public.catalogo  enable row level security;
alter table public.brigadas  enable row level security;
alter table public.perfiles  enable row level security;
alter table public.bitacoras enable row level security;

revoke all on public.catalogo, public.brigadas, public.perfiles, public.bitacoras from anon, authenticated;
grant select, insert, update on public.catalogo, public.brigadas to authenticated;
grant select, update on public.perfiles to authenticated;
grant select, insert, update, delete on public.bitacoras to authenticated;
grant all on public.catalogo, public.brigadas, public.perfiles, public.bitacoras to service_role;

create policy leer on public.catalogo for select to authenticated using ((select private.mi_rol()) is not null);
create policy crear on public.catalogo for insert to authenticated with check ((select private.mi_rol()) = 'admin');
create policy editar on public.catalogo for update to authenticated using ((select private.mi_rol()) = 'admin');

create policy leer on public.brigadas for select to authenticated using ((select private.mi_rol()) is not null);
create policy crear on public.brigadas for insert to authenticated with check ((select private.mi_rol()) = 'admin');
create policy editar on public.brigadas for update to authenticated using ((select private.mi_rol()) = 'admin');

create policy leer on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select private.mi_rol()) = 'admin');
create policy editar on public.perfiles for update to authenticated using ((select private.mi_rol()) = 'admin');

create policy leer on public.bitacoras for select to authenticated using ((select private.mi_rol()) is not null);
create policy crear on public.bitacoras for insert to authenticated
  with check ((select private.mi_rol()) is not null and creado_por = (select auth.uid()));
-- El técnico solo edita las que creó o tiene asignadas.
create policy editar on public.bitacoras for update to authenticated using (
  (select private.mi_rol()) in ('admin','coordinador')
  or ((select private.mi_rol()) = 'tecnico' and (
        creado_por = (select auth.uid())
        or (select private.mi_tecnico()) in (tecnico1_id, tecnico2_id))));
create policy borrar on public.bitacoras for delete to authenticated using ((select private.mi_rol()) = 'admin');

commit;
