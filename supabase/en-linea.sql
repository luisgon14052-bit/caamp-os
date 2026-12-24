-- Clases en línea: clientes, suscripciones y videos.
-- Se puede correr más de una vez sin problema. No borra nada.
begin;

-- 1. Ahora también hay cuentas de clientes. Para contar como equipo, el correo tiene que estar confirmado.
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.staff s on s.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.staff s on s.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and s.is_admin
  );
$$;

-- 2. Clientes y su suscripción. Solo el servidor escribe, con lo que confirma Stripe.
create table if not exists public.online_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  stripe_customer text unique,
  live boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.online_subscriptions (
  id text primary key,
  user_id uuid not null references public.online_members (user_id) on delete cascade,
  status text not null,
  period_end timestamptz,
  ends_on_period boolean not null default false,
  live boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists online_subscriptions_user on public.online_subscriptions (user_id);

-- 3. Clases
create table if not exists public.online_classes (
  id uuid primary key default gen_random_uuid(),
  video_id text not null,
  title text not null,
  coach text not null default '',
  focus text not null default 'Full body',
  minutes integer not null default 45 check (minutes between 1 and 240),
  gear text not null default '',
  cover text,
  published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Permisos
alter table public.online_members enable row level security;
alter table public.online_subscriptions enable row level security;
alter table public.online_classes enable row level security;

drop policy if exists "Ver lo propio o el equipo" on public.online_members;
create policy "Ver lo propio o el equipo" on public.online_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "Ver lo propio o el equipo" on public.online_subscriptions;
create policy "Ver lo propio o el equipo" on public.online_subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "Clases publicadas" on public.online_classes;
create policy "Clases publicadas" on public.online_classes for select to anon, authenticated using (published);
drop policy if exists "El equipo ve todas" on public.online_classes;
create policy "El equipo ve todas" on public.online_classes for select to authenticated using ((select public.is_staff()));
drop policy if exists "El equipo cambia" on public.online_classes;
create policy "El equipo cambia" on public.online_classes for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

revoke all on public.online_members, public.online_subscriptions, public.online_classes from anon, authenticated;
grant select on public.online_members, public.online_subscriptions to authenticated;
-- video_id no se puede leer desde el navegador.
grant select (id, title, coach, focus, minutes, gear, cover, published, position, created_at) on public.online_classes to anon, authenticated;
grant update (title, coach, focus, minutes, gear, cover, published, position) on public.online_classes to authenticated;
grant all on public.online_members, public.online_subscriptions, public.online_classes to service_role;

commit;

-- Revisión: deben salir 3 tablas con rowsecurity en true.
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename like 'online_%';
