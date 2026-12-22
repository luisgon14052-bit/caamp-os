-- Control de la TV desde el panel. Una sola fila con la última orden.
create table if not exists public.tv_control (
  id integer primary key default 1 check (id = 1),
  view text not null default 'auto' check (view in ('auto', 'next', 'class', 'list', 'progress', 'rain', 'ad')),
  media_id uuid,
  hold boolean not null default false,
  sent_at timestamptz not null default now()
);
alter table public.tv_control drop constraint if exists tv_control_view_check;
alter table public.tv_control add constraint tv_control_view_check
  check (view in ('auto', 'next', 'class', 'list', 'progress', 'rain', 'ad'));
alter table public.tv_control enable row level security;
insert into public.tv_control (id) values (1) on conflict (id) do nothing;

drop policy if exists "Lectura para la TV" on public.tv_control;
drop policy if exists "Cambios del equipo" on public.tv_control;
create policy "Lectura para la TV" on public.tv_control for select using (true);
create policy "Cambios del equipo" on public.tv_control for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
grant select on public.tv_control to anon, authenticated;
grant update on public.tv_control to authenticated;

select * from public.tv_control;
