-- CAAMP OS: clases duo, anuncios y accesos del equipo.
-- Se puede correr más de una vez sin problema.
begin;

-- 1. Clases duo
alter table public.schedule_items add column if not exists coach2_id uuid;

-- 2. Anuncios
alter table public.media
  add column if not exists starts_on date,
  add column if not exists ends_on date,
  add column if not exists seconds integer default 12;

insert into storage.buckets (id, name, public)
values ('media', 'media', true), ('coach-photos', 'coach-photos', true)
on conflict (id) do update set public = true;

-- 3. Equipo con acceso
create table if not exists public.staff (
  email text primary key check (email = lower(email)),
  name text,
  is_admin boolean not null default false
);

insert into public.staff (email, name, is_admin)
values ('luisgon14052@gmail.com', 'Luis', true)
on conflict (email) do update set is_admin = true;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where email = lower(auth.jwt() ->> 'email'));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where email = lower(auth.jwt() ->> 'email') and is_admin);
$$;

-- 4. Permisos: la TV solo lee; solo el equipo cambia.
do $$
declare t text; p record;
begin
  foreach t in array array['weekly_schedules','schedule_items','classes','coaches','media','staff'] loop
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    if t <> 'staff' then
      execute format('create policy "Lectura para la TV" on public.%I for select using (true)', t);
      execute format('create policy "Cambios del equipo" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
      execute format('grant select on public.%I to anon, authenticated', t);
      execute format('grant insert, update, delete on public.%I to authenticated', t);
    end if;
  end loop;

  -- Archivos: quita las reglas que dejaban a cualquiera subir, cambiar o borrar.
  -- Los archivos públicos se siguen viendo sin regla de lectura.
  for p in select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname in (
        'delete 1ps738_0', 'delete 1ps738_1', 'update 1ps738_0', 'update 1ps738_1',
        'insert 1ps738_0', 'select 1ps738_0', 'Allow public read 1dzgw0k_0', 'allow updates 1dzgw0k_0',
        'Archivos del equipo', 'Subir recuerdos')
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "El equipo ve la lista" on public.staff for select to authenticated using (public.is_staff());
create policy "Admin agrega" on public.staff for insert to authenticated with check (public.is_admin());
create policy "Admin quita" on public.staff for delete to authenticated
  using (public.is_admin() and email <> lower(auth.jwt() ->> 'email'));
grant select, insert, delete on public.staff to authenticated;

create policy "Archivos del equipo" on storage.objects for all to authenticated
  using (bucket_id in ('coach-photos', 'media', 'tv-media', 'coaches') and public.is_staff())
  with check (bucket_id in ('coach-photos', 'media', 'tv-media', 'coaches') and public.is_staff());

-- La página /memories sigue pudiendo subir fotos, pero no cambiarlas ni borrarlas.
create policy "Subir recuerdos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'memories');

commit;

-- Revisión: reglas que siguen activas en los archivos.
select policyname, cmd, roles, qual, with_check
from pg_policies where schemaname = 'storage' and tablename = 'objects';
