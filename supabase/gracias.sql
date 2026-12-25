-- Mensajes de fin de año: los clientes escriben, el equipo aprueba y salen en la TV.
-- Se puede correr más de una vez sin problema. No borra nada.
begin;

create table if not exists public.thanks_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 24),
  message text not null check (char_length(message) between 1 and 140),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists thanks_messages_status on public.thanks_messages (status, updated_at);

create table if not exists public.thanks_settings (
  id integer primary key default 1 check (id = 1),
  is_open boolean not null default false,
  on_tv boolean not null default false,
  video_url text
);
insert into public.thanks_settings (id) values (1) on conflict (id) do nothing;

create or replace function public.thanks_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists thanks_touch on public.thanks_messages;
create trigger thanks_touch before update on public.thanks_messages
  for each row execute function public.thanks_touch();

-- Solo el equipo lee y cambia las tablas. El público pasa por las tres funciones de abajo.
alter table public.thanks_messages enable row level security;
alter table public.thanks_settings enable row level security;
drop policy if exists "Equipo" on public.thanks_messages;
create policy "Equipo" on public.thanks_messages for all to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists "Equipo" on public.thanks_settings;
create policy "Equipo" on public.thanks_settings for all to authenticated using (public.is_staff()) with check (public.is_staff());
revoke all on public.thanks_messages, public.thanks_settings from anon, authenticated;
grant select, update, delete on public.thanks_messages to authenticated;
grant select, update on public.thanks_settings to authenticated;

-- Lo que necesita la página: si está abierta y cuál es el video.
create or replace function public.thanks_page() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('open', is_open, 'video', video_url) from public.thanks_settings where id = 1;
$$;

-- Guardar un mensaje. Siempre entra sin aprobar.
create or replace function public.send_thanks(p_name text, p_message text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  m text := btrim(regexp_replace(coalesce(p_message, ''), '\s+', ' ', 'g'));
begin
  if not (select is_open from public.thanks_settings where id = 1) then return 'closed'; end if;
  if char_length(n) not between 1 and 24 or char_length(m) not between 1 and 140 then return 'invalid'; end if;
  -- Doble toque: ya está guardado.
  if exists (select 1 from public.thanks_messages where name = n and message = m and created_at > now() - interval '1 hour') then return 'ok'; end if;
  -- Freno contra robots.
  if (select count(*) from public.thanks_messages where created_at > now() - interval '1 minute') >= 60
    or (select count(*) from public.thanks_messages where status = 'pending') >= 3000 then return 'busy'; end if;
  insert into public.thanks_messages (name, message) values (n, m);
  return 'ok';
end $$;

-- Lo que lee la TV: solo aprobados. Si nada cambió desde p_since, no los vuelve a mandar.
create or replace function public.tv_thanks(p_since text default '') returns jsonb
language sql stable security definer set search_path = '' as $$
  with ok as (
    select id, name, message, updated_at from public.thanks_messages
    where status = 'approved' order by updated_at desc limit 600
  ), v as (select count(*) || '-' || coalesce(extract(epoch from max(updated_at))::text, '') as version from ok)
  select jsonb_build_object(
    'on', (select on_tv from public.thanks_settings where id = 1),
    'version', v.version,
    'messages', case when v.version = p_since then null else
      coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'message', message) order by updated_at) from ok), '[]'::jsonb) end
  ) from v;
$$;

revoke all on function public.thanks_page(), public.send_thanks(text, text), public.tv_thanks(text) from public;
grant execute on function public.thanks_page(), public.send_thanks(text, text), public.tv_thanks(text) to anon, authenticated;

-- El control de la TV acepta la pantalla nueva.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.tv_control'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ '\mview\M' loop
    execute format('alter table public.tv_control drop constraint %I', c.conname);
  end loop;
  alter table public.tv_control add constraint tv_control_view_check
    check (view in ('auto', 'next', 'class', 'list', 'progress', 'rain', 'ad', 'thanks'));
end $$;

commit;
select public.thanks_page() as pagina, public.tv_thanks() as tv;
